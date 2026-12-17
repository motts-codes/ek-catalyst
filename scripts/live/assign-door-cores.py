#!/usr/bin/env python3
"""Interior doors: file the 12 KBP door products by core under Slab Doors 901 / Pre-Hung Doors 900
(tree 3), and make Fire-Rated 902 the Slab child (docs/INTERIOR-DOORS.md, 17 Dec 2026).

Dry-run by default; --apply writes. Every write goes through the Guard (tree 3 only, additive on
products except the one tree-3 removal below, logged to scripts/live/write-log.jsonl).

Steps:
  1. Category 902 "Fire-Rated Doors" moves under 901 as "Fire-Rated" at
     /doors/interior-doors/slab-doors/fire-rated/ (its old URL gets a redirect on the Catalyst site).
  2. Products gain their core categories (a product with both cores sits in both):
       Slab     Hollow Core 903: 74949 74951 74953 74959   Solid Core 904: 74949 74953 74955 74959
       Pre-Hung Hollow Core 905: 74950 74952 74954 74960   Solid Core 906: 74950 74954 74956 74960
       Pre-Hung Fire-Rated 907: 74962
  3. The pre-hung fire-rated door 74962 leaves 902 (now the slab fire-rated category).
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'lib'))
from bc_guard import CATALYST_SITE_ID, Guard  # noqa: E402

FIRE_RATED_SLAB = 902
ADD = {
    903: [74949, 74951, 74953, 74959],
    904: [74949, 74953, 74955, 74959],
    905: [74950, 74952, 74954, 74960],
    906: [74950, 74954, 74956, 74960],
    907: [74962],
}
REMOVE = {74962: {FIRE_RATED_SLAB}}
OLD_FIRE_RATED_PATH = '/doors/interior-doors/fire-rated-doors/'
NEW_FIRE_RATED_PATH = '/doors/interior-doors/slab-doors/fire-rated/'


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    g = Guard(apply=args.apply, allow_redirects=True)

    # 1. Move Fire-Rated under Slab Doors.
    cat = g.get(f'/v3/catalog/trees/categories?category_id:in={FIRE_RATED_SLAB}')['data'][0]
    print(f"902 now: parent {cat['parent_id']} {cat['url']['path']}")
    if cat['parent_id'] != 901 or cat['url']['path'] != NEW_FIRE_RATED_PATH:
        g.write('PUT', '/v3/catalog/trees/categories', [{
            'category_id': FIRE_RATED_SLAB, 'parent_id': 901, 'name': 'Fire-Rated', 'sort_order': 3,
            'url': {'path': NEW_FIRE_RATED_PATH, 'is_customized': True},
            'page_title': '20-Minute Fire-Rated Interior Door Slabs, $219',
            'meta_description': 'Primed 6-panel door slabs with a 20-minute fire rating for the '
                                'house-to-garage opening. 32 in. and 36 in., left- or right-hand, $219.',
        }])
        g.write('PUT', '/v3/storefront/redirects', [{
            'site_id': CATALYST_SITE_ID, 'from_path': OLD_FIRE_RATED_PATH,
            'to': {'type': 'url', 'url': NEW_FIRE_RATED_PATH.rstrip('/')},
        }])

    # 2 + 3. Product categories: current state, then one additive PUT per product.
    ids = sorted({p for ps in ADD.values() for p in ps} | set(REMOVE))
    cur = {p['id']: set(p['categories']) for p in
           g.get(f"/v3/catalog/products?id:in={','.join(map(str, ids))}&include_fields=categories&limit=50")['data']}
    batch = []
    for pid in ids:
        want = set(cur[pid])
        want |= {cid for cid, ps in ADD.items() if pid in ps}
        want -= REMOVE.get(pid, set())
        if want != cur[pid]:
            print(f"  {pid}: {sorted(cur[pid])} -> {sorted(want)}")
            batch.append({'id': pid, 'categories': sorted(want)})
        else:
            print(f"  {pid}: unchanged {sorted(want)}")
    for i in range(0, len(batch), 10):
        g.write('PUT', '/v3/catalog/products', batch[i:i + 10])
    print('APPLIED' if args.apply else 'DRY RUN', f'{len(batch)} products to update')


if __name__ == '__main__':
    main()
