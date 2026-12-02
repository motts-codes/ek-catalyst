#!/usr/bin/env python3
"""Mirror a Stencil (tree 1) category's products into the matching Catalyst (tree 3) category.

For each tree-1 subcategory under --parent, finds the tree-3 subcategory with the same NAME
under the tree-3 parent, then for every product in the tree-1 subcategory:
  - adds the tree-3 category to the product's categories (additive; tree-1 categories stay)
  - assigns the product to the Catalyst channel 1908757
Both writes go through scripts/lib/bc_guard.py, which refuses category removals and any
category outside tree 3. Dry run by default; `--apply` writes. Idempotent.

  python3 scripts/live/assign-tree1-products.py --parent Appliances --sub "Air Conditioning"
  python3 scripts/live/assign-tree1-products.py --parent Appliances --visible-only --apply
  python3 scripts/live/assign-tree1-products.py --parent Appliances --product 28495 --apply
  python3 scripts/live/assign-tree1-products.py --parent Appliances --also-parent --apply

Parent names may differ between trees (--parent "Kitchen Countertops" --parent3 Countertops);
nested subcategories (Prefabricated > Granite/Quartz) are matched recursively and, with
--also-parent, get every tree-3 ancestor up to the parent.

--also-parent: the Catalyst parent listing (/appliances/) shows only products assigned directly
to the parent category; BigCommerce search ignores searchSubCategories for the roll-up. The
fridges Arun added already carried 801 + 835, so every appliance gets parent + subcategory.

First pilot (29 Nov 2026): product 28495 FFTA123WA1, Air Conditioning 146 -> 873.
"""
from __future__ import annotations

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import CHANNEL_ID, TREE_ID, Guard  # noqa: E402

PROGRESS = os.path.join(os.path.dirname(__file__), 'assign-products-progress.jsonl')


# Tree-3 categories a product must NEVER be given, even though its live (tree-1) filing says so:
# the live store misfiles these, and the mirror would copy the mistake. Removed from the product
# with scripts/live/unassign-product-category.py; listed here so a re-run leaves them out.
#   75032 Rev-A-Shelf pull-out waste container: live has it in Bath > Tops & Sinks (366) as well as
#         Cabinets > Accessories (27); on Catalyst it is cabinet hardware only (2 Dec 2026).
EXCLUDE: dict[int, set[int]] = {75032: {857, 802}}


def walk(nodes, depth=0):
    for n in nodes:
        yield n, depth
        yield from walk(n.get('children', []), depth + 1)


def norm(name: str) -> str:
    # "Granite (Pre Fabricated)" == "Granite (Prefabricated)" == "PreFabricated" style differences
    return ''.join(ch for ch in name.lower() if ch.isalnum())


def find_named(nodes, name):
    if str(name).isdigit():
        for n, _ in walk(nodes):
            if n['id'] == int(name):
                return n
        return None
    for n, _ in walk(nodes):
        if norm(n['name']) == norm(name):
            return n
    return None


ALIASES: dict[str, str] = {}


def trail_to(nodes, target_id, trail=()):
    """Ids from a tree root down to (and including) target_id, or None."""
    for n in nodes:
        here = trail + (n['id'],)
        if n['id'] == target_id:
            return list(here)
        found = trail_to(n.get('children', []), target_id, here)
        if found:
            return found
    return None


def match_pairs(src_nodes, dst_nodes, dst_ancestors, wanted, pairs, missing):
    """Recursively pair tree-1 nodes with same-named tree-3 nodes (or --alias). Each pair carries
    the tree-3 ancestor ids (up to the parent) so nested leaves get PreFabricated + Countertops too."""
    for c in src_nodes:
        if wanted and norm(c['name']) not in wanted:
            continue
        target = ALIASES.get(norm(c['name']), norm(c['name']))
        m = next((d for d in dst_nodes if norm(d['name']) == target), None)
        if not m:
            missing.append(c)
            continue
        if c.get('children'):
            match_pairs(c['children'], m.get('children', []), dst_ancestors + [m['id']], set(), pairs, missing)
        pairs.append((c, m, dst_ancestors))


CAT_BATCH = 10      # products per batch category PUT (API max)
CHAN_BATCH = 50     # channel assignments per PUT


def flush(g, pending_cats, pending_chans, apply):
    for i in range(0, len(pending_cats), CAT_BATCH):
        g.write('PUT', '/v3/catalog/products', pending_cats[i:i + CAT_BATCH])
    for i in range(0, len(pending_chans), CHAN_BATCH):
        g.write('PUT', '/v3/catalog/products/channel-assignments', pending_chans[i:i + CHAN_BATCH])
    pending_cats.clear()
    pending_chans.clear()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--parent', required=True, help='tree-1 parent category name or id, e.g. Appliances')
    ap.add_argument('--parent3', help='tree-3 parent name or id when it differs (e.g. --parent "Kitchen Countertops" --parent3 Countertops)')
    ap.add_argument('--sub', action='append', default=[], help='only these subcategory names (repeatable)')
    ap.add_argument('--product', type=int, action='append', default=[], help='only these product ids (repeatable)')
    ap.add_argument('--visible-only', action='store_true', help='skip products with is_visible=false')
    ap.add_argument('--also-parent', action='store_true',
                    help='also add the tree-3 PARENT category (the storefront parent listing only shows '
                         'products assigned directly to it; searchSubCategories does not roll up)')
    ap.add_argument('--limit', type=int, default=0, help='stop after N products (0 = all)')
    ap.add_argument('--alias', action='append', default=[], metavar='TREE1=TREE3',
                    help='tree-1 subcategory name that matches a differently named tree-3 one, e.g. Knob=Knobs')
    ap.add_argument('--self', action='store_true', dest='self_pair',
                    help='also pair the parent itself: products directly in the tree-1 parent go into the tree-3 parent '
                         '(a flat live category like Cabinets > Accessories 27 -> Cabinet Hardware > Accessories 863)')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--verbose', action='store_true', help='print one line per product')
    a = ap.parse_args()

    for pair in a.alias:
        src, dst = pair.split('=', 1)
        ALIASES[norm(src)] = norm(dst)
    g = Guard(apply=a.apply)
    t1 = g.get('/v3/catalog/trees/1/categories')['data']
    t3 = g.get(f'/v3/catalog/trees/{TREE_ID}/categories')['data']
    p1, p3 = find_named(t1, a.parent), find_named(t3, a.parent3 or a.parent)
    if not p1 or not p3:
        sys.exit(f'parent {a.parent!r} not found in both trees (tree1={bool(p1)}, tree3={bool(p3)})')
    print(f'{a.parent}: tree-1 {p1["id"]} {p1.get("url")}  ->  tree-{TREE_ID} {p3["id"]} {p3.get("url")}')

    wanted = {norm(s) for s in a.sub}
    pairs, missing = [], []
    # With --also-parent a product gets every tree-3 ancestor (Cabinet Hardware > Handles & Knobs
    # > Knobs), because each parent listing shows only products assigned directly to it.
    ancestors = trail_to(t3, p3['id']) or [p3['id']]
    match_pairs(p1.get('children', []), p3.get('children', []), ancestors, wanted, pairs, missing)
    if a.self_pair:
        # The parent pair itself; with --also-parent its own ancestors (e.g. Cabinet Hardware 803).
        pairs.append((p1, p3, ancestors[:-1] if ancestors[-1] == p3['id'] else ancestors))
    for c in missing:
        print(f'  !! no tree-{TREE_ID} match for {c["id"]} {c["name"]!r} — skipped')
    if not pairs:
        sys.exit('nothing to do')

    # products already on the Catalyst channel
    on_channel = set()
    page = 1
    while True:
        d = g.get(f'/v3/catalog/products/channel-assignments?channel_id:in={CHANNEL_ID}&limit=250&page={page}')
        on_channel |= {x['product_id'] for x in d['data']}
        if page >= d['meta']['pagination'].get('total_pages', 1):
            break
        page += 1

    counts = {'products': 0, 'cat_added': 0, 'cat_same': 0, 'chan_added': 0, 'chan_same': 0, 'hidden_skipped': 0}
    done = 0
    pending_cats, pending_chans = [], []
    for src, dst, ancestors in pairs:
        # Flush before reading the next subcategory: a product in two tree-1 subcategories (a
        # knob that is also listed as a pull) must be re-read with the first pass's categories,
        # or the second pass would send a list without them and the guard would refuse it.
        flush(g, pending_cats, pending_chans, a.apply)
        prods = g.get_all(f'/v3/catalog/products?categories:in={src["id"]}'
                          f'&include_fields=name,sku,categories,is_visible')
        print(f'\n== {src["name"]}: tree-1 {src["id"]} -> tree-{TREE_ID} {dst["id"]}'
              f'{" + parents " + str(ancestors) if a.also_parent else ""}  ({len(prods)} products,'
              f' {sum(1 for p in prods if p["is_visible"])} visible)')
        for p in prods:
            if a.product and p['id'] not in a.product:
                continue
            if a.visible_only and not p['is_visible']:
                counts['hidden_skipped'] += 1
                continue
            if a.limit and done >= a.limit:
                break
            done += 1
            counts['products'] += 1
            tag = f'  {p["id"]} {p["sku"]} {"" if p["is_visible"] else "[hidden] "}{p["name"][:50]}'
            want = ({dst['id']} | (set(ancestors) if a.also_parent else set())) - EXCLUDE.get(p['id'], set())
            add = want - set(p['categories'])
            if not want:
                if a.verbose:
                    print(f'{tag}: excluded here (EXCLUDE)')
                continue
            if not add:
                counts['cat_same'] += 1
                if a.verbose:
                    print(f'{tag}: category ok')
            else:
                counts['cat_added'] += 1
                if a.verbose:
                    print(f'{tag}: + category {sorted(add)}')
                pending_cats.append({'id': p['id'], 'categories': sorted(set(p['categories']) | want)})
            if p['id'] in on_channel:
                counts['chan_same'] += 1
            else:
                counts['chan_added'] += 1
                pending_chans.append({'product_id': p['id'], 'channel_id': CHANNEL_ID})
            if len(pending_cats) >= CAT_BATCH * 5 or len(pending_chans) >= CHAN_BATCH:
                flush(g, pending_cats, pending_chans, a.apply)
                print(f'  ... {counts["products"]} products so far', file=sys.stderr)
            if a.apply:
                with open(PROGRESS, 'a') as f:
                    f.write(json.dumps({'product_id': p['id'], 'sku': p['sku'], 'from': src['id'],
                                        'to': dst['id'], 'channel': CHANNEL_ID}) + '\n')

    flush(g, pending_cats, pending_chans, a.apply)
    print('\n' + ('APPLIED' if a.apply else 'DRY RUN'), json.dumps(counts))


if __name__ == '__main__':
    main()
