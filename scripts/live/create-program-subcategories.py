#!/usr/bin/env python3
"""Hidden per-program children under the tree-3 cabinet collections, for customer-group pricing.

On the Stencil tree (1) Assembled and RTA are separate categories (/cabinets/assembled/avon/ 430,
/cabinets/rta-cabinets/avon-white-rta/ 290); on the Catalyst tree (3) one collection (Avon 809)
holds both programs. Customer groups whose discount rules name only the Assembled categories
(ESP MF1/MF2/MF2CAR, the Appliance level groups) therefore cannot be mirrored onto the merged
collection without also discounting RTA. This script gives each such tree-1 category an exact
tree-3 twin: a HIDDEN child of the collection ("Assembled" or "RTA") holding the same products.
mirror-group-discounts.py --program-children then points the rules at the children.

    python3 scripts/live/create-program-subcategories.py                 # dry run, every tree-1 category with a rule
    python3 scripts/live/create-program-subcategories.py --tree1 430     # one tree-1 category (the trial)
    python3 scripts/live/create-program-subcategories.py --tree1 430 --apply

Sources: the customer groups' rules (read token), docs/redirects/category-redirects.csv for the
tree-1 -> collection map. Output map: scripts/live/program-subcategories.json
{tree1_id: {child, parent, program, name}}. Idempotent: an existing child (same parent + name)
is reused; products already in the child are skipped. Children are created is_visible=false with
a URL under the collection (…/assembled-pricing/); the storefront treats them as pricing-only.
"""
from __future__ import annotations

import csv
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from lib.bc_guard import TREE_ID, Guard, _load_env  # noqa: E402

REDIRECTS = os.path.join(ROOT, "docs", "redirects", "category-redirects.csv")
MAP_FILE = os.path.join(ROOT, "scripts", "live", "program-subcategories.json")
GROUPS = [27, 28, 29, 35, 36, 37, 38, 39]
PROGRAM_PREFIX = {"/cabinets/assembled/": "Assembled", "/cabinets/rta-cabinets/": "RTA"}
CAT_BATCH = 10


def read_group(env, gid):
    req = urllib.request.Request(
        f"https://api.bigcommerce.com/stores/{env['BIGCOMMERCE_STORE_HASH']}/v2/customer_groups/{gid}",
        headers={"X-Auth-Token": env["BIGCOMMERCE_CUSTOMERS_READ_TOKEN"], "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


def main():
    args = sys.argv[1:]
    apply = "--apply" in args
    only = {int(x) for x in args[args.index("--tree1") + 1].split(",")} if "--tree1" in args else None
    env = _load_env(os.path.join(ROOT, ".env.local"))
    g = Guard(apply=apply)
    cats = {c["category_id"]: c for c in g.get_all("/v3/catalog/trees/categories?tree_id:in=1,3")}
    redirects = {}
    with open(REDIRECTS) as f:
        for row in csv.DictReader(f):
            if row["live_id"] and row["catalyst_id"]:
                redirects[int(row["live_id"])] = int(row["catalyst_id"])

    # Every tree-1 Assembled / RTA category that any of the groups discounts.
    wanted: dict[int, str] = {}
    for gid in GROUPS:
        for r in read_group(env, gid)["discount_rules"]:
            if r["type"] != "category":
                continue
            cid = int(r["category_id"])
            path = cats.get(cid, {}).get("url", {}).get("path", "")
            for prefix, program in PROGRAM_PREFIX.items():
                if path.startswith(prefix):
                    wanted[cid] = program
    if only is not None:
        wanted = {k: v for k, v in wanted.items() if k in only}

    mapping = json.load(open(MAP_FILE)) if os.path.exists(MAP_FILE) else {}
    existing_children = {(c["parent_id"], c["name"]): c for c in cats.values() if c["tree_id"] == TREE_ID}
    total_assign = 0
    for cid, program in sorted(wanted.items(), key=lambda kv: (kv[1], cats[kv[0]]["name"])):
        parent = redirects.get(cid)
        src = cats[cid]
        if not parent or parent not in cats or cats[parent]["tree_id"] != TREE_ID:
            print(f"!! {src['name']} ({cid}): no tree-3 collection in the redirect map, skipped")
            continue
        pcat = cats[parent]
        child = existing_children.get((parent, program))
        # Products first: a collection with none of the tree-1 products (Brunswick, Rochelle were
        # never mirrored) gets no child.
        prods = g.get_all(f"/v3/catalog/products?categories:in={cid}&include_fields=sku,categories&limit=250")
        in_coll = [p for p in prods if parent in p["categories"]]
        if not in_coll and child is None:
            print(f"-- skip   {pcat['name']} ({parent}) > {program}: none of the {len(prods)} tree-1 products are in the collection")
            continue
        if child is None:
            body = [{
                "name": program, "parent_id": parent, "tree_id": TREE_ID, "is_visible": False,
                "url": {"path": f"{pcat['url']['path']}{program.lower()}-pricing/", "is_customized": True},
                "description": f"<p>Pricing-only category: the {program} products of {pcat['name']} (mirrors Stencil category {cid}). Hidden.</p>",
            }]
            print(f"+ create {pcat['name']} ({parent}) > {program}  [{body[0]['url']['path']}]  <- {src['name']} ({cid})")
            if apply:
                created = g.write("POST", "/v3/catalog/trees/categories", body)["data"][0]
                child = {"category_id": created["category_id"], "name": program, "parent_id": parent}
                cats[child["category_id"]] = {**created, "tree_id": TREE_ID}
                existing_children[(parent, program)] = child
                g.refresh_tree_ids()
        else:
            print(f"= have   {pcat['name']} ({parent}) > {program} ({child['category_id']})  <- {src['name']} ({cid})")

        # Products: everything in the tree-1 category that is already in the collection.
        child_id = child["category_id"] if child else None
        todo = [p for p in in_coll if child_id is None or child_id not in p["categories"]]
        print(f"     {len(prods)} products on tree-1 {cid}, {len(in_coll)} in collection {parent}, {len(todo)} to add")
        total_assign += len(todo)
        if apply and child_id:
            for i in range(0, len(todo), CAT_BATCH):
                batch = [{"id": p["id"], "categories": sorted(set(p["categories"]) | {child_id})} for p in todo[i:i + CAT_BATCH]]
                g.write("PUT", "/v3/catalog/products", batch)
            mapping[str(cid)] = {"child": child_id, "parent": parent, "program": program, "name": f"{pcat['name']} > {program}"}
    print(f"\n{len(wanted)} tree-1 categories, {total_assign} product assignments {'done' if apply else 'planned'}")
    if apply:
        json.dump(mapping, open(MAP_FILE, "w"), indent=1, sort_keys=True)
        print(f"map written: {os.path.relpath(MAP_FILE, ROOT)}")


if __name__ == "__main__":
    main()
