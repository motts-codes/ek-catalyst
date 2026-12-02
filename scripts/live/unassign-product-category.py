#!/usr/bin/env python3
"""Take a product OUT of one or more Catalyst (tree-3) categories on the live store.

For the rare product the live store misfiles (a cabinet pull-out waste container listed under
Bath > Tops & Sinks) that the mirror then copied into the wrong tree-3 category. Only tree-3
categories can be removed: the Guard refuses any change to a product's tree-1 filing. Add the
product to EXCLUDE in assign-tree1-products.py as well, or the next mirror run puts it back.

  python3 scripts/live/unassign-product-category.py --product 75032 --category 857 --category 802
  python3 scripts/live/unassign-product-category.py --product 75032 --category 857 --category 802 --apply
"""
from __future__ import annotations

import argparse
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import TREE_ID, Guard  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--product', type=int, required=True, help='product id')
    ap.add_argument('--category', type=int, action='append', required=True, help=f'tree-{TREE_ID} category id to remove (repeatable)')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    g = Guard(apply=a.apply)
    p = g.get(f'/v3/catalog/products/{a.product}?include_fields=name,sku,categories')['data']
    cur = set(p['categories'])
    remove = set(a.category)
    outside = remove - g.tree_ids
    if outside:
        sys.exit(f'refusing: {sorted(outside)} are not tree-{TREE_ID} categories')
    absent = remove - cur
    if absent:
        print(f'note: product is not in {sorted(absent)} (nothing to remove there)')
    new = sorted(cur - remove)
    print(f'{p["id"]} {p["sku"]} {p["name"][:60]}\n  categories {sorted(cur)} -> {new}')
    if new == sorted(cur):
        print('nothing to do')
        return
    g.write('PUT', f'/v3/catalog/products/{a.product}', {'categories': new})
    if not a.apply:
        print('dry run; add --apply to write')


if __name__ == '__main__':
    main()
