#!/usr/bin/env python3
"""Create one subcategory in the Catalyst tree (tree 3) on the live store.

Dry-run by default (prints the payload the guard validated); --apply writes. Only tree 3, only one
category per run, logged to scripts/live/write-log.jsonl by the guard like every other live write.

  python3 scripts/live/create-subcategory.py --parent 861 --name "Backsplash Tile" \
      --path /cabinet-hardware/tiles/backsplash-tile/ \
      --page-title "30+ Kitchen Backsplash Tiles | Shop by Patterns and Colors" \
      --meta-description "Explore kitchen backsplash tiles in ..." --apply
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'lib'))
from bc_guard import Guard  # noqa: E402

TREE_ID = 3


def main() -> None:
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--parent', type=int, required=True, help='tree-3 parent category id')
    a.add_argument('--name', required=True)
    a.add_argument('--path', required=True, help='storefront URL path, with leading and trailing slash')
    a.add_argument('--sort-order', type=int, default=1)
    a.add_argument('--page-title', default=None)
    a.add_argument('--meta-description', default=None)
    a.add_argument('--hidden', action='store_true', help='create as not visible')
    a.add_argument('--apply', action='store_true')
    args = a.parse_args()

    g = Guard(apply=args.apply)
    if args.parent == 0:
        # A new top-level category in tree 3 (e.g. Samples, 1 Dec 2026); the guard still checks tree_id.
        print('parent 0: top level of tree', TREE_ID)
    else:
        parent = g.get(f'/v3/catalog/categories/{args.parent}')['data']
        if parent.get('tree_id', TREE_ID) != TREE_ID:
            sys.exit(f'parent {args.parent} is not in tree {TREE_ID}')
        print(f"parent {parent['id']} {parent['name']} {parent['custom_url']['url']}")

    body = {
        'name': args.name,
        'tree_id': TREE_ID,
        'parent_id': args.parent,
        'url': {'path': args.path, 'is_customized': True},
        'is_visible': not args.hidden,
        'sort_order': args.sort_order,
    }
    if args.page_title:
        body['page_title'] = args.page_title
    if args.meta_description:
        body['meta_description'] = args.meta_description

    result = g.write('POST', '/v3/catalog/trees/categories', [body])
    if args.apply:
        for c in result['data']:
            # The trees endpoint answers with category_id (not id) and no parent_id.
            print(f"CREATED {c.get('category_id', c.get('id'))} {c['name']} {c['url']['path']}")
        print('Next: tick it in Category Access for Retail Customer (7) and Guest Customer (41),')
        print('then add the row to docs/LIVE-CATEGORY-IDS.md.')
    else:
        print('dry run only; re-run with --apply to create')


if __name__ == '__main__':
    main()
