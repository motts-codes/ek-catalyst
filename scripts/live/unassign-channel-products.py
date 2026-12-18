#!/usr/bin/env python3
"""Take every product of a tree-3 category OFF the Catalyst channel (and nothing else).

Used 19 Dec 2026 for Barcelona (tree-3 810, hidden collection): the line is discontinued, but its
742 products were still on channel 1908757 and showed up in site search. Removing the channel
assignment hides them from the Catalyst storefront (search, PDP, sitemap); the products, their
Stencil categories and tree-3 filing are untouched. Rollback: re-run
scripts/live/assign-tree1-products.py for the parent, or re-PUT the saved assignments.

    python3 scripts/live/unassign-channel-products.py --category 810            # dry run
    python3 scripts/live/unassign-channel-products.py --category 810 --apply
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import CHANNEL_ID, Guard, GuardRefused  # noqa: E402

BACKUP_DIR = os.path.join(os.path.dirname(__file__), 'backups')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--category', type=int, action='append', required=True, help='tree-3 category id (repeatable)')
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()

    g = Guard(apply=args.apply, allow_channel_unassign_in=set(args.category))
    products = {}
    for cid in args.category:
        for p in g.get_all(f'/v3/catalog/products?categories:in={cid}&limit=250&include_fields=name,sku,is_visible'):
            products[int(p['id'])] = p
    ids = sorted(products)
    assigned = []
    for i in range(0, len(ids), 50):
        chunk = ids[i:i + 50]
        assigned += [int(a['product_id']) for a in g.get(
            f'/v3/catalog/products/channel-assignments?product_id:in={",".join(map(str, chunk))}'
            f'&channel_id:in={CHANNEL_ID}&limit=250')['data']]
    print(f'{len(ids)} products in categories {args.category}; {len(assigned)} assigned to channel {CHANNEL_ID}')
    if not assigned:
        return
    os.makedirs(BACKUP_DIR, exist_ok=True)
    stamp = dt.datetime.now().strftime('%Y%m%d-%H%M%S')
    backup = os.path.join(BACKUP_DIR, f'channel-unassign-{"-".join(map(str, args.category))}-{stamp}.json')
    with open(backup, 'w') as f:
        json.dump([{'product_id': i, 'channel_id': CHANNEL_ID, 'sku': products[i]['sku']} for i in assigned], f, indent=1)
    print(f'assignments saved for rollback: {backup}')
    for i in range(0, len(assigned), 50):
        chunk = assigned[i:i + 50]
        g.write('DELETE', f'/v3/catalog/products/channel-assignments?product_id:in={",".join(map(str, chunk))}&channel_id:in={CHANNEL_ID}')
    if args.apply:
        left = 0
        for i in range(0, len(ids), 50):
            chunk = ids[i:i + 50]
            left += len(g.get(f'/v3/catalog/products/channel-assignments?product_id:in={",".join(map(str, chunk))}&channel_id:in={CHANNEL_ID}&limit=250')['data'])
        print(f'done: {left} of {len(ids)} still on channel {CHANNEL_ID}')


if __name__ == '__main__':
    try:
        main()
    except GuardRefused as e:
        print(f'REFUSED: {e}', file=sys.stderr)
        sys.exit(2)
