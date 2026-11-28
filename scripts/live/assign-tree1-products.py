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


def walk(nodes, depth=0):
    for n in nodes:
        yield n, depth
        yield from walk(n.get('children', []), depth + 1)


def find_named(nodes, name):
    name = name.strip().lower()
    for n, _ in walk(nodes):
        if n['name'].strip().lower() == name:
            return n
    return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--parent', required=True, help='parent category name, e.g. Appliances (same in both trees)')
    ap.add_argument('--sub', action='append', default=[], help='only these subcategory names (repeatable)')
    ap.add_argument('--product', type=int, action='append', default=[], help='only these product ids (repeatable)')
    ap.add_argument('--visible-only', action='store_true', help='skip products with is_visible=false')
    ap.add_argument('--limit', type=int, default=0, help='stop after N products (0 = all)')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    g = Guard(apply=a.apply)
    t1 = g.get('/v3/catalog/trees/1/categories')['data']
    t3 = g.get(f'/v3/catalog/trees/{TREE_ID}/categories')['data']
    p1, p3 = find_named(t1, a.parent), find_named(t3, a.parent)
    if not p1 or not p3:
        sys.exit(f'parent {a.parent!r} not found in both trees (tree1={bool(p1)}, tree3={bool(p3)})')
    print(f'{a.parent}: tree-1 {p1["id"]} {p1.get("url")}  ->  tree-{TREE_ID} {p3["id"]} {p3.get("url")}')

    wanted = {s.strip().lower() for s in a.sub}
    pairs, missing = [], []
    for c in p1.get('children', []):
        if wanted and c['name'].strip().lower() not in wanted:
            continue
        m = find_named(p3.get('children', []), c['name'])
        if m:
            pairs.append((c, m))
        else:
            missing.append(c)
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
    for src, dst in pairs:
        prods = g.get_all(f'/v3/catalog/products?categories:in={src["id"]}'
                          f'&include_fields=name,sku,categories,is_visible')
        print(f'\n== {src["name"]}: tree-1 {src["id"]} -> tree-{TREE_ID} {dst["id"]}  ({len(prods)} products,'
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
            if dst['id'] in p['categories']:
                counts['cat_same'] += 1
                print(f'{tag}: category ok')
            else:
                counts['cat_added'] += 1
                print(f'{tag}: + category {dst["id"]}')
                g.write('PUT', f'/v3/catalog/products/{p["id"]}',
                        {'categories': sorted(set(p['categories']) | {dst['id']})})
            if p['id'] in on_channel:
                counts['chan_same'] += 1
            else:
                counts['chan_added'] += 1
                g.write('PUT', '/v3/catalog/products/channel-assignments',
                        [{'product_id': p['id'], 'channel_id': CHANNEL_ID}])
            if a.apply:
                with open(PROGRESS, 'a') as f:
                    f.write(json.dumps({'product_id': p['id'], 'sku': p['sku'], 'from': src['id'],
                                        'to': dst['id'], 'channel': CHANNEL_ID}) + '\n')

    print('\n' + ('APPLIED' if a.apply else 'DRY RUN'), json.dumps(counts))


if __name__ == '__main__':
    main()
