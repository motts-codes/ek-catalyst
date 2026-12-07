#!/usr/bin/env python3
"""Check the live 10x10 sums against EK's workbook table.

For every set in lib/estimator/ten-by-ten-bom.json, reads the 13 products' prices from the
management API (read-only: GET /v3/catalog/products?id:in=...), sums them the way the site does
(regular = qty x price, current = qty x (sale_price or price)) and compares with the workbook row
in lib/estimator/ten-by-ten-prices.ts. Prints one line per set and a summary, so EK can see where
the catalog and the workbook disagree before the live figures go on the site.

    python3 scripts/verify-ten-by-ten-live.py              # every set
    python3 scripts/verify-ten-by-ten-live.py --variants   # also the Euro colour price spread
    python3 scripts/verify-ten-by-ten-live.py --program "Framed Star RTA"

Needs .env.local pointing at the live store (scripts/lib/bc_guard.py checks that).
"""
from __future__ import annotations

import json
import os
import re
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from lib.bc_guard import Guard  # noqa: E402

BOM_JSON = os.path.join(ROOT, "lib", "estimator", "ten-by-ten-bom.json")
PRICES_TS = os.path.join(ROOT, "lib", "estimator", "ten-by-ten-prices.ts")
ROW_RE = re.compile(
    r"program: '([^']*)',\s*door: '([^']*)',\s*color: '([^']*)',\s*tier: '([^']*)',\s*code: [^,]*,\s*price: ([0-9.]+)"
)


def workbook_rows():
    with open(PRICES_TS) as f:
        s = f.read()
    out = {}
    for program, door, colour, _tier, price in ROW_RE.findall(s):
        out[(program, door, colour)] = float(price)
    return out


def workbook_price(rows, program, door, colour):
    """Exact (program, door, colour) first; else any colour of that door (Euro / single finish)."""
    if (program, door, colour) in rows:
        return rows[(program, door, colour)]
    for (p, d, _c), price in rows.items():
        if p == program and d == door:
            return price
    return None


def fetch_products(g: Guard, ids: list[int], with_variants: bool) -> dict:
    out = {}
    fields = "sku,price,sale_price,is_visible"
    extra = "&include=variants" if with_variants else ""
    for i in range(0, len(ids), 100):
        chunk = ids[i : i + 100]
        data = g.get(f"/v3/catalog/products?id:in={','.join(map(str, chunk))}&include_fields={fields}{extra}&limit=100")
        for p in data.get("data", []):
            out[p["id"]] = p
    return out


def main():
    args = sys.argv[1:]
    with_variants = "--variants" in args
    only = args[args.index("--program") + 1] if "--program" in args else None

    with open(BOM_JSON) as f:
        bom = json.load(f)
    sets = [s for s in bom["sets"] if not only or s["program"] == only]
    rows = workbook_rows()
    g = Guard(apply=False)

    ids = sorted({i["productId"] for s in sets for i in s["items"]})
    print(f"{len(sets)} sets, {len(ids)} distinct products; fetching prices...")
    products = fetch_products(g, ids, with_variants)
    missing_ids = [i for i in ids if i not in products]
    if missing_ids:
        print(f"  ! {len(missing_ids)} product ids not returned by the API: {missing_ids[:10]}")

    summary = defaultdict(lambda: {"n": 0, "ok": 0, "off": 0, "nowb": 0, "incomplete": 0, "sale": 0})
    worst = []
    for s in sets:
        prog = s["program"]
        tally = summary[prog]
        tally["n"] += 1
        if s["missing"]:
            tally["incomplete"] += 1
            print(f"  INCOMPLETE  {prog} | {s['door']} | {s['color']}: missing {s['missing']}")
            continue
        regular = current = 0.0
        unpriced = []
        for item in s["items"]:
            p = products.get(item["productId"])
            if not p or p.get("price") in (None, 0):
                unpriced.append(item["code"])
                continue
            price = float(p["price"])
            sale = float(p.get("sale_price") or 0)
            regular += item["qty"] * price
            current += item["qty"] * (sale if sale > 0 else price)
        if unpriced:
            tally["incomplete"] += 1
            print(f"  UNPRICED    {prog} | {s['door']} | {s['color']}: no price for {unpriced}")
            continue
        wb = workbook_price(rows, prog, s["door"], s["color"])
        on_sale = current < regular - 0.005
        if on_sale:
            tally["sale"] += 1
        if wb is None:
            tally["nowb"] += 1
            flag = "NEW       "
            delta_txt = "no workbook row"
        else:
            delta = regular - wb
            if abs(delta) < 0.01:
                tally["ok"] += 1
                flag = "ok        "
            else:
                tally["off"] += 1
                flag = "DIFFERS   "
                worst.append((abs(delta), prog, s["door"], s["color"], wb, regular))
            delta_txt = f"workbook {wb:>9.2f}  delta {delta:+9.2f}"
        sale_txt = f"  sale now {current:>9.2f}" if on_sale else ""
        print(f"  {flag}{prog:26} | {s['door']:15} | {s['color']:32} regular {regular:>9.2f}  {delta_txt}{sale_txt}")

        if with_variants and prog.startswith("Frameless"):
            spread = colour_spread(s, products)
            if spread:
                lo, hi, n = spread
                print(f"             colours: {n}, 10x10 from {lo:.2f} to {hi:.2f} (spread {hi - lo:.2f})")

    print("\nSummary (regular sum vs workbook):")
    for prog, t in summary.items():
        print(f"  {prog:26} sets {t['n']:3}  match {t['ok']:3}  differ {t['off']:3}  not in workbook {t['nowb']:2}  incomplete {t['incomplete']:2}  on sale {t['sale']:2}")
    if worst:
        print("\nLargest differences:")
        for d, prog, door, colour, wb, live in sorted(worst, reverse=True)[:15]:
            print(f"  {prog} | {door} | {colour}: workbook {wb:.2f} -> live {live:.2f} ({live - wb:+.2f})")


def colour_spread(s, products):
    """Euro: sum per colour using variant prices (a variant price of null inherits the product's)."""
    per_colour = defaultdict(float)
    for item in s["items"]:
        p = products.get(item["productId"])
        if not p:
            return None
        base = float(p["price"])
        variants = p.get("variants") or []
        labels = {}
        for v in variants:
            label = next((o.get("label") for o in v.get("option_values", []) if o.get("option_display_name", "").lower() == "color"), None)
            if label is None:
                continue
            price = float(v["price"]) if v.get("price") not in (None, 0) else base
            labels[label] = price
        if not labels:
            per_colour["__single__"] += item["qty"] * base
            continue
        for label, price in labels.items():
            per_colour[label] += item["qty"] * price
    vals = list(per_colour.values())
    if not vals:
        return None
    return min(vals), max(vals), len(vals)


if __name__ == "__main__":
    main()
