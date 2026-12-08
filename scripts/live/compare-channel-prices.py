#!/usr/bin/env python3
"""Compare guest prices between the Stencil channel (1) and the Catalyst channel (1908757).

After the customer-group mirror (mirror-group-discounts.py) a shopper should pay the same on both
storefronts. Tree-1 category rules cascade down the Stencil tree, so a rule on a parent ("Faucets")
reaches every child; the mirror only copies rules category by category, and a tree-3 child that
sits under a different parent can be left out. This script asks the Pricing API for every product
assigned to the Catalyst channel, once per channel, and lists the products whose calculated guest
price differs, grouped by tree-3 category.

    python3 scripts/live/compare-channel-prices.py              # Guest (41), 5 visible products per tree-3 category
    python3 scripts/live/compare-channel-prices.py --per 10     # a bigger sample per category
    python3 scripts/live/compare-channel-prices.py --all        # every product on the channel (50k: ~35 min)
    python3 scripts/live/compare-channel-prices.py --group 7    # Retail Customer

The per-category sample is the normal run: a category rule is all-or-nothing, so a few products from
each category show whether the category is covered, in under a minute.

Read-only. Uses CATALYST_ACCESS_TOKEN (products + pricing read). Writes the full result to
scripts/live/backups/channel-price-diff-<stamp>.json.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import sys
import urllib.request
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from lib.bc_guard import Guard, _load_env  # noqa: E402

STENCIL_CHANNEL, CATALYST_CHANNEL = 1, 1908757
BATCH = 50


def pricing(env: dict, channel: int, group: int, ids: list[int]) -> dict[int, dict]:
    body = {
        "channel_id": channel,
        "currency_code": "USD",
        "customer_group_id": group,
        "items": [{"product_id": i} for i in ids],
    }
    req = urllib.request.Request(
        f"https://api.bigcommerce.com/stores/{env['BIGCOMMERCE_STORE_HASH']}/v3/pricing/products",
        data=json.dumps(body).encode(),
        method="POST",
        headers={"X-Auth-Token": env["CATALYST_ACCESS_TOKEN"], "Accept": "application/json", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.load(r)["data"]
    return {d["product_id"]: {"list": d["price"]["as_entered"], "guest": d["calculated_price"]["as_entered"]} for d in data}


def main():
    args = sys.argv[1:]
    group = int(args[args.index("--group") + 1]) if "--group" in args else 41
    per = int(args[args.index("--per") + 1]) if "--per" in args else 5
    everything = "--all" in args
    env = _load_env(os.path.join(ROOT, ".env.local"))
    g = Guard(apply=False)

    cats = {c["category_id"]: c for c in g.get_all("/v3/catalog/trees/categories?tree_id:in=3")}
    products = {}
    if everything:
        assigned = g.get_all(f"/v3/catalog/products/channel-assignments?channel_id:in={CATALYST_CHANNEL}")
        ids = sorted({a["product_id"] for a in assigned})
        print(f"{len(ids)} products on channel {CATALYST_CHANNEL}; pricing both channels for group {group} ...")
        for i in range(0, len(ids), 250):
            chunk = ",".join(str(x) for x in ids[i : i + 250])
            for p in g.get_all(f"/v3/catalog/products?id:in={chunk}&include_fields=name,sku,is_visible,categories&limit=250"):
                products[p["id"]] = p
    else:
        # A few visible products from every tree-3 category (products on the channel sit in tree 3).
        for cid in sorted(cats):
            rows = g.get_all(f"/v3/catalog/products?categories:in={cid}&is_visible=true&limit={per}&include_fields=name,sku,is_visible,categories&sort=total_sold&direction=desc")
            for p in rows[:per]:
                products[p["id"]] = p
        ids = sorted(products)
        print(f"{len(ids)} products sampled from {len(cats)} tree-3 categories ({per} per category); pricing both channels for group {group} ...")

    diffs, same = [], 0
    for i in range(0, len(ids), BATCH):
        batch = ids[i : i + BATCH]
        a = pricing(env, STENCIL_CHANNEL, group, batch)
        b = pricing(env, CATALYST_CHANNEL, group, batch)
        for pid in batch:
            pa, pb = a.get(pid), b.get(pid)
            if not pa or not pb:
                continue
            if abs(pa["guest"] - pb["guest"]) < 0.005:
                same += 1
                continue
            p = products.get(pid, {})
            t3 = [c for c in p.get("categories", []) if c in cats]
            diffs.append({
                "id": pid, "sku": p.get("sku"), "name": (p.get("name") or "")[:70], "visible": p.get("is_visible"),
                "list": pa["list"], "stencil": pa["guest"], "catalyst": pb["guest"],
                "tree3": [{"id": c, "name": cats[c]["name"], "parent": cats.get(cats[c]["parent_id"], {}).get("name", "-")} for c in t3],
            })
        if everything and (i // BATCH) % 20 == 0:
            print(f"  {i + len(batch)}/{len(ids)} priced, {len(diffs)} differ", flush=True)

    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    out = os.path.join(ROOT, "scripts", "live", "backups", f"channel-price-diff-{stamp}.json")
    with open(out, "w") as f:
        json.dump({"group": group, "same": same, "diffs": diffs}, f, indent=1)

    print(f"\n{same} products price the same on both channels; {len(diffs)} differ. Detail: {os.path.relpath(out, ROOT)}")
    by_cat = defaultdict(list)
    for d in diffs:
        key = " / ".join(f"{c['parent']} > {c['name']} ({c['id']})" for c in d["tree3"]) or "(no tree-3 category)"
        by_cat[key].append(d)
    for key, rows in sorted(by_cat.items(), key=lambda kv: -len(kv[1])):
        vis = sum(1 for r in rows if r["visible"])
        pct = sorted({round((1 - r["stencil"] / r["list"]) * 100, 2) for r in rows if r["list"]})
        print(f"\n  {len(rows):4} products ({vis} visible)  {key}   stencil discount {pct}")
        for r in rows[:3]:
            print(f"        {r['sku'][:28]:28} list {r['list']:>9}  stencil {r['stencil']:>9}  catalyst {r['catalyst']:>9}")


if __name__ == "__main__":
    main()
