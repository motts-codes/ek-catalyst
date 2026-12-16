#!/usr/bin/env python3
"""Build the 10x10 estimator's bill of materials from the live catalog.

The estimator prices a standard 10x10 kitchen: 13 cabinets (12 codes, W2130 twice) that every
cabinet collection sells under the same codes. Live SKUs read `<CODE> - <SUFFIX>`, and the suffix
says which program / door / colour the cabinet belongs to:

    B18 - AVON                  Star, assembled (door in capitals)
    B18 - AVON WHITE RTA        Star, RTA (door + finish + RTA)
    B12 - PRISM-AVON STRATUS    Prism (one product per colour)
    B12 - EM EDEN               Euro Max            B12 - EM EDEN RTA   Euro Max RTA
    B12 - EV Eden               Euro Value

This script resolves every (program, door, colour) set to its 13 product ids and writes
lib/estimator/ten-by-ten-bom.ts (+ .json for the Python verifier). Prices are NOT here: the site
sums them live from the catalog (lib/estimator/live-prices.ts), so a price change in BigCommerce
shows up without a redeploy. Re-run this only when EK adds or renames cabinet products.

    python3 scripts/build-ten-by-ten-bom.py              # from scripts/live/product-catalog-cache.json
    python3 scripts/build-ten-by-ten-bom.py --refresh    # re-pull the catalog first (read-only REST)

Rules (from EK's workbook notes and the catalog):
  * RTA sets have no BF3 product: the plain assembled BF3 of the same door is used ("BF3 stays plain").
  * Star doors that are split across two suffixes (BARCELONA + BARCELONA WHITE, BRUNSWICK +
    BRUNSWICK WALNUT) are merged into the door.
  * `…-FS - <SUFFIX>` SKUs (face-frame samples) and `QUICK SHIP <DOOR>` sets are not cabinets we price.
  * Prism colours Charcoal / Hurricane / Midnight are the premium tier (workbook program
    "Framed Prism Premium"); STRATUS / WHITE are the workbook's "Painted Stratus" / "Painted White".
  * Euro Max Custom has no cabinet products; the site keeps the workbook price for it.
"""
from __future__ import annotations

import json
import os
import re
import sys
from collections import OrderedDict, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "scripts", "live", "product-catalog-cache.json")
CATEGORY_MAP = os.path.join(ROOT, "scripts", "live", "category-id-map.json")
OUT_TS = os.path.join(ROOT, "lib", "estimator", "ten-by-ten-bom.ts")
OUT_JSON = os.path.join(ROOT, "lib", "estimator", "ten-by-ten-bom.json")

# The 10x10 bill of materials: code -> quantity (workbook Source tab, row 7).
BOM = OrderedDict(
    [
        ("B12", 1), ("B15", 1), ("B18", 1), ("SB36B", 1), ("BLB42/45-L", 1), ("BF3", 1),
        ("W1230", 1), ("W2130", 2), ("W3630B", 1), ("WDC2430", 1), ("W3012B", 1), ("W3315B", 1),
    ]
)
SINGLE_FINISH = "Standard finish (single color)"

# Door names as the workbook / collections spell them. Order matters where one is a prefix of
# another (none today, but keep the longest first anyway).
STAR_DOORS = [
    "Avon", "Barcelona", "Beacon Hill", "Birmingham", "Brunswick", "Cambridge", "Derry", "Dover",
    "Dublin", "Edinburgh", "LaSalle", "Lexington", "Mero", "Northampton", "Rochelle",
]
PRISM_DOORS = ["Avon", "Beacon Hill", "Cambridge", "Derry", "Edinburgh", "Lexington", "Mero"]
EURO_DOORS = [
    "Tribeca Shaker", "Tribeca A", "Tribeca B", "Tribeca C", "Manhattan HG", "Manhattan PM",
    "Eden", "Madison",
]
PRISM_PREMIUM = {"Charcoal", "Hurricane", "Midnight"}
PRISM_COLOR_ALIAS = {"STRATUS": "Painted Stratus", "WHITE": "Painted White"}

PROGRAM = {
    "star": "Framed Star Assembled",
    "star-rta": "Framed Star RTA",
    "prism": "Framed Prism",
    "prism-premium": "Framed Prism Premium",
    "em": "Frameless Euro Max",
    "em-rta": "Frameless Euro Max RTA",
    "ev": "Frameless Euro Value",
}

CODE_RE = re.compile(
    r"^\s*(" + "|".join(re.escape(c) for c in sorted(BOM, key=len, reverse=True)) + r")\s*-\s*(.+?)\s*$",
    re.I,
)


def letters(s: str) -> str:
    return re.sub(r"[^a-z]", "", s.lower())


def title(s: str) -> str:
    return " ".join(w.capitalize() for w in s.split())


def door_in(suffix_upper: str, doors: list[str]) -> str | None:
    """The door whose name starts the suffix ("BEACON HILL WHITE RTA" -> "Beacon Hill")."""
    for d in sorted(doors, key=len, reverse=True):
        du = d.upper()
        if suffix_upper == du or suffix_upper.startswith(du + " "):
            return d
    return None


def classify(suffix: str):
    """-> (kind, door, colour, finish) or None for SKUs we do not price."""
    u = suffix.upper()
    if u.startswith("FS") or u.startswith("QUICK SHIP"):
        return None
    if u.startswith("PRISM-"):
        rest = u[len("PRISM-"):]
        door = door_in(rest, PRISM_DOORS)
        if not door:
            return None
        colour_raw = rest[len(door):].strip()
        colour = PRISM_COLOR_ALIAS.get(colour_raw, title(colour_raw))
        kind = "prism-premium" if colour in PRISM_PREMIUM else "prism"
        return kind, door, colour, None
    for prefix, kind in (("EM ", "em"), ("EV ", "ev")):
        if u.startswith(prefix):
            rest = u[len(prefix):]
            rta = rest.endswith(" RTA")
            if rta:
                rest = rest[: -len(" RTA")]
            door = door_in(rest, EURO_DOORS)
            if not door or rest != door.upper():
                return None
            return ("em-rta" if rta else kind), door, "", None
    door = door_in(u, STAR_DOORS)
    if not door:
        return None
    rest = u[len(door):].strip()
    if rest.endswith("RTA"):
        finish = rest[: -len("RTA")].strip()
        return "star-rta", door, SINGLE_FINISH, title(finish)
    # "BARCELONA WHITE" / "BRUNSWICK WALNUT": the same assembled door under a finish-suffixed SKU.
    return "star", door, SINGLE_FINISH, (title(rest) or None)


def load_catalog(refresh: bool) -> list[dict]:
    if refresh:
        sys.path.insert(0, os.path.join(ROOT, "scripts"))
        from lib.bc_guard import Guard  # read-only use

        g = Guard(apply=False)
        products = g.get_all("/v3/catalog/products?include_fields=sku,name,is_visible,custom_url")
        with open(CATALOG, "w") as f:
            json.dump({"at": __import__("datetime").date.today().isoformat(), "products": products}, f)
        print(f"refreshed catalog: {len(products)} products")
    with open(CATALOG) as f:
        data = json.load(f)
    return data["products"], data.get("at")


def load_collections() -> list[dict]:
    """Cabinet collection categories: [{live_id, name, slug}] from the live tree map."""
    with open(CATEGORY_MAP) as f:
        m = json.load(f)["map"]
    out = []
    for entry in m.values():
        url = entry.get("url") or ""
        if url.startswith("/cabinets/") and url != "/cabinets/":
            out.append({"id": entry["live_id"], "name": entry["name"], "slug": url.strip("/").split("/")[-1]})
    return out


def collection_for(collections, kind, door):
    want = letters(door)
    names = {letters(c["name"]): c for c in collections}
    if kind in ("prism", "prism-premium"):
        return names.get(f"prism{want}")
    if kind in ("em", "em-rta"):
        return names.get(f"euromax{want}")
    if kind == "ev":
        return names.get(f"eurovalue{want}")
    # Star: the collection name starts with the door ("Avon Painted White", "Derry Stratus"), and is
    # not a Prism / Euro collection.
    for key, c in names.items():
        if key.startswith(want) and not key.startswith(("prism", "euro")):
            return c
    return None


def main():
    refresh = "--refresh" in sys.argv
    products, taken_at = load_catalog(refresh)
    collections = load_collections()

    # (kind, door, colour) -> code -> [product]
    sets: dict = defaultdict(lambda: defaultdict(list))
    suffixes: dict = defaultdict(set)
    for p in products:
        m = CODE_RE.match(p.get("sku") or "")
        if not m:
            continue
        code, suffix = m.group(1).upper(), m.group(2).strip()
        parsed = classify(suffix)
        if not parsed:
            continue
        kind, door, colour, _finish = parsed
        key = (kind, door, colour)
        sets[key][code].append(p)
        suffixes[key].add(suffix.upper())

    def pick(cands: list[dict]) -> dict:
        # Prefer a visible product when a code is duplicated.
        return sorted(cands, key=lambda p: (not p["is_visible"], p["id"]))[0]

    entries = []
    for key in sorted(sets, key=lambda k: (list(PROGRAM).index(k[0]), k[1], k[2])):
        kind, door, colour = key
        found = sets[key]
        items, missing = [], []
        for code, qty in BOM.items():
            borrowed = None
            if code == "BF3" and code not in found and kind.endswith("-rta"):
                # The RTA sets have no BF3 of their own: the plain assembled one stands in. Any
                # other missing code leaves the set incomplete (an assembled sink base is not an
                # RTA sink base).
                base = sets.get((kind[: -len("-rta")], door, colour), {})
                if code in base:
                    borrowed = pick(base[code])
            if code in found or borrowed:
                p = borrowed or pick(found[code])
                item = OrderedDict(code=code, productId=p["id"], qty=qty, hidden=not p["is_visible"])
                if borrowed:
                    item["borrowedFrom"] = "assembled"
                items.append(item)
            else:
                missing.append(code)
        coll = collection_for(collections, kind, door)
        entries.append(
            OrderedDict(
                program=PROGRAM[kind],
                door=door,
                color=colour,
                tier="premium" if kind == "prism-premium" else "standard",
                suffix=" | ".join(sorted(suffixes[key])),
                collectionSlug=coll["slug"] if coll else None,
                collectionId=coll["id"] if coll else None,
                items=items,
                missing=missing,
            )
        )

    complete = [e for e in entries if not e["missing"]]
    print(f"{len(entries)} sets ({len(complete)} complete) from catalog of {taken_at}")
    by_program = defaultdict(list)
    for e in entries:
        by_program[e["program"]].append(e)
    for prog, es in by_program.items():
        bad = [f"{e['door']}{' ' + e['color'] if e['color'] and e['color'] != SINGLE_FINISH else ''}: missing {e['missing']}" for e in es if e["missing"]]
        hidden = sum(1 for e in es for i in e["items"] if i["hidden"])
        nocoll = [e["door"] for e in es if not e["collectionSlug"]]
        print(f"  {prog}: {len(es)} sets, {hidden} hidden products" + (f", no collection: {nocoll}" if nocoll else ""))
        for b in bad:
            print(f"     ! {b}")

    header = f"""// GENERATED by scripts/build-ten-by-ten-bom.py from the live catalog ({taken_at}).
// Do not edit by hand; re-run the script when EK adds or renames cabinet products.
//
// The 10x10 estimator's bill of materials: for every program x door style x colour the live
// store sells, the 13 cabinet products (12 codes, W2130 twice) whose prices make up the 10x10
// price. Prices themselves are read live (lib/estimator/live-prices.ts). `missing` lists codes
// with no product; such a set cannot be priced live. `hidden` products are not visible on the
// storefront, so their price comes from the management API instead of the Storefront API.
"""
    ts = header + f"""
export const TEN_BY_TEN_BOM_BUILT_AT = {json.dumps(taken_at)};

/** The bill of materials: code -> quantity. */
export const TEN_BY_TEN_BOM_CODES: Record<string, number> = {json.dumps(dict(BOM))};

export interface BomItem {{
  code: string;
  productId: number;
  qty: number;
  hidden: boolean;
  /** RTA sets have no BF3 of their own: the assembled door's BF3 stands in (workbook rule). */
  borrowedFrom?: 'assembled';
}}

export interface BomSet {{
  /** Workbook program name ("Framed Star Assembled", "Frameless Euro Max RTA"...). */
  program: string;
  door: string;
  /** Prism: the colour; Star: the single standard finish; Euro: '' (colour comes from variants). */
  color: string;
  tier: 'standard' | 'premium';
  /** The SKU suffix(es) the set was read from, for the admin status page. */
  suffix: string;
  collectionSlug: string | null;
  collectionId: number | null;
  items: BomItem[];
  missing: string[];
}}

export const TEN_BY_TEN_BOM: BomSet[] = {json.dumps(entries, indent=2, ensure_ascii=False)};
"""
    with open(OUT_TS, "w") as f:
        f.write(ts)
    with open(OUT_JSON, "w") as f:
        json.dump({"builtAt": taken_at, "codes": dict(BOM), "sets": entries}, f, indent=1, ensure_ascii=False)
    print(f"wrote {os.path.relpath(OUT_TS, ROOT)} and {os.path.relpath(OUT_JSON, ROOT)}")


if __name__ == "__main__":
    main()
