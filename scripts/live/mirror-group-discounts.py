#!/usr/bin/env python3
"""Mirror a customer group's category discounts from the Stencil tree (1) onto the Catalyst tree (3).

Guest Customer (41) and Retail Customer (7) carry ~130 "percent off category" rules, all written
against tree-1 category ids, so the Catalyst storefront (tree 3) prices without them. The control
panel cannot hold rules for both trees at once (saving the tree-3 selection drops the tree-1 rules),
but the API can: a group's discount_rules is one list, so we PUT the existing rules unchanged plus a
copy of each category rule pointed at the matching tree-3 category.

Mapping: tree-1 category -> tree-3 category by the go-live redirect map
(docs/redirects/category-redirects.csv, live_id -> catalyst_id), then by identical URL path, then by
identical name under the same parent. Product rules are shared across trees and are left alone.
category_access is widened to include every tree-3 category the group can already see in tree 1.

    python3 scripts/live/mirror-group-discounts.py                 # dry run, both groups
    python3 scripts/live/mirror-group-discounts.py --group 41      # one group
    python3 scripts/live/mirror-group-discounts.py --group 27,28,29 # other groups (names looked up)
    python3 scripts/live/mirror-group-discounts.py --apply         # PUT (needs a Customers-modify token)
    python3 scripts/live/mirror-group-discounts.py --only 837 --apply   # one tree-3 category (a trial run)
    python3 scripts/live/mirror-group-discounts.py --extra 862=14.35    # a tree-3 category with no tree-1 twin
    python3 scripts/live/mirror-group-discounts.py --group 28 --program-children [--only 909] [--apply]

--program-children (for the ESP / Appliance level groups 27, 28, 29, 35-39): on tree 1 these groups
discount the Assembled collection categories but not the RTA ones, and the merged tree-3 collection
would give both. scripts/live/create-program-subcategories.py builds a hidden "Assembled" / "RTA"
child under each collection with exactly the tree-1 category's products and writes
scripts/live/program-subcategories.json; with this flag a tree-1 Assembled/RTA category maps to
that child instead of the collection (access gets parent + child). Refused for Guest/Retail, whose
rules already sit on the collections.

--extra covers the cascade gap: a tree-1 rule on a parent ("Faucets" 19) reaches every child, but
a tree-3 child filed under a different parent (Sinks & Faucets > Accessories 862, holding the old
Deck Plate / Soap Dispenser products) has no tree-1 rule to mirror. Verify with
scripts/live/compare-channel-prices.py before and after.

Tokens (.env.local): reads use BIGCOMMERCE_CUSTOMERS_READ_TOKEN; --apply needs
BIGCOMMERCE_CUSTOMERS_WRITE_TOKEN (Customers: modify). Catalog reads use CATALYST_ACCESS_TOKEN via
lib/bc_guard. Before any PUT the current group JSON is saved under scripts/live/backups/ and the
script refuses to continue if a single existing rule would be lost.
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import os
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from lib.bc_guard import Guard, _load_env  # noqa: E402

REDIRECTS = os.path.join(ROOT, "docs", "redirects", "category-redirects.csv")
BACKUPS = os.path.join(ROOT, "scripts", "live", "backups")
GROUPS = {41: "Guest Customer", 7: "Retail Customer"}
PROGRAM_MAP = os.path.join(ROOT, "scripts", "live", "program-subcategories.json")
STENCIL_TREE, CATALYST_TREE = 1, 3


def api(env: dict, token_key: str, method: str, path: str, body=None):
    token = env.get(token_key)
    if not token:
        sys.exit(f"{token_key} is not set in .env.local")
    req = urllib.request.Request(
        f"https://api.bigcommerce.com/stores/{env['BIGCOMMERCE_STORE_HASH']}{path}",
        data=json.dumps(body).encode() if body is not None else None,
        method=method,
        headers={"X-Auth-Token": token, "Accept": "application/json", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {path} -> HTTP {e.code}: {e.read()[:400].decode()}") from None


def load_categories(g: Guard) -> dict[int, dict]:
    cats = g.get_all(f"/v3/catalog/trees/categories?tree_id:in={STENCIL_TREE},{CATALYST_TREE}")
    return {
        c["category_id"]: {
            "id": c["category_id"],
            "tree": c["tree_id"],
            "parent": c["parent_id"],
            "name": c["name"],
            "url": (c.get("url") or {}).get("path", ""),
        }
        for c in cats
    }


def load_redirect_map() -> dict[int, int]:
    out = {}
    with open(REDIRECTS, newline="") as f:
        for row in csv.DictReader(f):
            try:
                live, cat = int(row.get("live_id") or 0), int(row.get("catalyst_id") or 0)
            except ValueError:
                continue
            if live and cat:
                out[live] = cat
    return out


def build_mapper(cats: dict[int, dict], redirects: dict[int, int]):
    by_url = {c["url"]: c["id"] for c in cats.values() if c["tree"] == CATALYST_TREE and c["url"]}
    by_parent_name = {}
    for c in cats.values():
        if c["tree"] == CATALYST_TREE:
            parent_name = cats.get(c["parent"], {}).get("name", "")
            by_parent_name[(parent_name.lower(), c["name"].lower())] = c["id"]

    def to_catalyst(cat_id: int):
        c = cats.get(cat_id)
        if not c:
            return None, "unknown category"
        if c["tree"] == CATALYST_TREE:
            return cat_id, "already tree 3"
        if cat_id in redirects and redirects[cat_id] in cats:
            return redirects[cat_id], "redirect map"
        if c["url"] in by_url:
            return by_url[c["url"]], "same url"
        parent_name = cats.get(c["parent"], {}).get("name", "")
        key = (parent_name.lower(), c["name"].lower())
        if key in by_parent_name:
            return by_parent_name[key], "same name"
        return None, "no tree-3 match"

    return to_catalyst


def with_program_children(to_catalyst, cats: dict[int, dict]):
    # Tree-1 Assembled / RTA category -> its hidden program child on tree 3 (exact product twin).
    if not os.path.exists(PROGRAM_MAP):
        sys.exit(f"{os.path.relpath(PROGRAM_MAP, ROOT)} missing: run create-program-subcategories.py first")
    children = {int(k): v for k, v in json.load(open(PROGRAM_MAP)).items()}

    def mapper(cat_id: int):
        hit = children.get(cat_id)
        if hit and hit["child"] in cats:
            return hit["child"], "program child"
        path = cats.get(cat_id, {}).get("url", "")
        if path.startswith(("/cabinets/assembled/", "/cabinets/rta-cabinets/")):
            # Never fall back to the merged collection for a program category.
            return None, "no program child yet (create-program-subcategories.py)"
        return to_catalyst(cat_id)

    mapper.children = children  # type: ignore[attr-defined]
    return mapper


def plan_group(group: dict, cats: dict[int, dict], to_catalyst, only: set[int] | None = None, extra: dict[int, str] | None = None) -> dict:
    rules = group["discount_rules"]
    existing = {(r["type"], r.get("category_id"), r.get("product_id")) for r in rules}
    additions, skipped, conflicts = [], [], []
    planned: dict[int, dict] = {}  # tree-3 id -> addition (many tree-1 categories fold into one)
    for r in rules:
        if r["type"] != "category":
            continue
        cid = int(r["category_id"])
        target, how = to_catalyst(cid)
        src = cats.get(cid, {})
        label = f"{src.get('name', '?')} ({cid})"
        if target is None:
            skipped.append((label, how))
            continue
        if how == "already tree 3":
            continue
        # Quick Ship is not on the Catalyst tree; its redirect points at the plain collection,
        # whose own rule (often a different percentage) is the one to mirror.
        if src.get("name", "").lower().startswith("quick ship"):
            skipped.append((label, "Quick Ship: not a tree-3 category"))
            continue
        if ("category", str(target), None) in existing:
            skipped.append((label, f"tree-3 {target} already has a rule"))
            continue
        held = planned.get(target)
        if held:
            if held["amount"] != r["amount"] or held["method"] != r["method"]:
                conflicts.append((label, r["amount"], held["_from"], held["amount"], held["_to"]))
            else:
                held["_from"] += f", {label}"
            continue
        planned[target] = {"type": "category", "method": r["method"], "amount": r["amount"], "category_id": str(target), "_from": label, "_how": how, "_to": f"{cats[target]['name']} ({target})"}
    additions = list(planned.values())
    # --only: mirror just these tree-3 categories (a trial before the full run).
    if only is not None:
        additions = [a for a in additions if int(a["category_id"]) in only]
    # --extra: tree-3 categories that inherit a parent's rule on tree 1 but have no twin to mirror.
    for cid, amount in (extra or {}).items():
        if cid not in cats or cats[cid]["tree"] != CATALYST_TREE:
            skipped.append((f"extra {cid}", "not a tree-3 category"))
        elif ("category", str(cid), None) in existing or cid in planned:
            skipped.append((f"extra {cid}", "already has a rule"))
        else:
            additions.append({"type": "category", "method": "percent", "amount": amount, "category_id": str(cid), "_from": "--extra", "_how": "manual", "_to": f"{cats[cid]['name']} ({cid})"})

    access = group.get("category_access") or {}
    access_ids = set(int(x) for x in access.get("categories", [])) if access.get("type") == "specific" else None
    access_add = []
    if access_ids is not None:
        for cid in sorted(access_ids):
            target, how = to_catalyst(cid)
            if target and target not in access_ids and how != "already tree 3":
                if only is None or target in only:
                    access_add.append(target)
                    # A program child is hidden; the group still needs its collection visible.
                    if how == "program child":
                        access_add.append(cats[target]["parent"])
        access_add += [cid for cid in (extra or {}) if cid in cats and cid not in access_ids]
        access_add = sorted(set(access_add))

    merged_rules = rules + [{k: v for k, v in a.items() if not k.startswith("_")} for a in additions]
    new_access = None
    if access_ids is not None and access_add:
        new_access = {"type": "specific", "categories": sorted(access_ids | set(access_add))}
    return {"additions": additions, "skipped": skipped, "conflicts": conflicts, "merged_rules": merged_rules, "access_add": access_add, "new_access": new_access}


def main():
    args = sys.argv[1:]
    apply = "--apply" in args
    group_ids = (
        [int(x) for x in args[args.index("--group") + 1].split(",")] if "--group" in args else list(GROUPS)
    )
    only_cats = (
        {int(x) for x in args[args.index("--only") + 1].split(",")} if "--only" in args else None
    )
    extra = {}
    if "--extra" in args:
        for part in args[args.index("--extra") + 1].split(","):
            cid, amount = part.split("=")
            extra[int(cid)] = f"{float(amount):.4f}"
    program_children = "--program-children" in args
    if program_children and ("--group" not in args or any(gid in GROUPS for gid in group_ids)):
        sys.exit("--program-children needs --group with ids other than Guest (41) / Retail (7)")
    env = _load_env(os.path.join(ROOT, ".env.local"))
    g = Guard(apply=False)  # catalog reads only
    cats = load_categories(g)
    to_catalyst = build_mapper(cats, load_redirect_map())
    if program_children:
        to_catalyst = with_program_children(to_catalyst, cats)
    os.makedirs(BACKUPS, exist_ok=True)

    for gid in group_ids:
        group = api(env, "BIGCOMMERCE_CUSTOMERS_READ_TOKEN", "GET", f"/v2/customer_groups/{gid}")
        gname = GROUPS.get(gid) or group.get("name", "?")
        plan = plan_group(group, cats, to_catalyst, only_cats, extra)
        n_rules = len(group["discount_rules"])
        print(f"\n== {gname} ({gid}): {n_rules} rules now -> {len(plan['merged_rules'])} after; +{len(plan['additions'])} tree-3 rules, access +{len(plan['access_add'])} categories")
        for a in plan["additions"]:
            print(f"   + {a['amount']:>8}% {a['_from']:42} -> {a['_to']:42} [{a['_how']}]")
        for label, why in plan["skipped"]:
            print(f"   - skip {label:42} {why}")
        for label, amount, other, other_amount, target in plan["conflicts"]:
            print(f"   ! CONFLICT {label} wants {amount}% but {other} already gives {target} {other_amount}% (kept the first)")

        if not apply:
            continue
        if plan["conflicts"]:
            sys.exit("refusing to apply while conflicts remain; resolve them with EK first")
        # Safety: every existing rule must survive unchanged, in order.
        if plan["merged_rules"][:n_rules] != group["discount_rules"]:
            sys.exit("refusing to apply: existing rules would change")
        if not plan["additions"] and not plan["access_add"]:
            print("   nothing to apply")
            continue
        stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
        backup = os.path.join(BACKUPS, f"customer-group-{gid}-{stamp}.json")
        with open(backup, "w") as f:
            json.dump(group, f, indent=1)
        body = {"discount_rules": plan["merged_rules"]}
        if plan["new_access"]:
            body["category_access"] = plan["new_access"]
        print(f"   backup {os.path.relpath(backup, ROOT)}; PUT /v2/customer_groups/{gid} ...")
        result = api(env, "BIGCOMMERCE_CUSTOMERS_WRITE_TOKEN", "PUT", f"/v2/customer_groups/{gid}", body)
        print(f"   done: {len(result.get('discount_rules', []))} rules on the group now")


if __name__ == "__main__":
    main()
