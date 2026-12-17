#!/usr/bin/env python3
"""Interior doors, one level: Slab Doors 901 and Pre-Hung Doors 900 move directly under Doors 896
(renamed "Interior Doors", URL /doors/ unchanged); the core children keep their ids and take the
shorter paths; the empty Interior Doors 899 is deleted; every interim /doors/interior-doors/… URL
redirects on the Catalyst site. Arun, 17 Dec 2026 (docs/INTERIOR-DOORS.md). Dry-run by default.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'lib'))
from bc_guard import CATALYST_SITE_ID, Guard  # noqa: E402

OLD = '/doors/interior-doors'
MOVES = [  # category_id, parent_id, new path
    (901, 896, '/doors/slab-doors/'),
    (900, 896, '/doors/pre-hung-doors/'),
    (903, 901, '/doors/slab-doors/hollow-core/'),
    (904, 901, '/doors/slab-doors/solid-core/'),
    (902, 901, '/doors/slab-doors/fire-rated/'),
    (905, 900, '/doors/pre-hung-doors/hollow-core/'),
    (906, 900, '/doors/pre-hung-doors/solid-core/'),
    (907, 900, '/doors/pre-hung-doors/fire-rated/'),
]
REDIRECTS = [(f'{OLD}/', '/doors')] + [
    (f"{OLD}{path[len('/doors'):]}", path.rstrip('/')) for _, _, path in MOVES
] + [(f'{OLD}/fire-rated-doors/', '/doors/slab-doors/fire-rated')]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    g = Guard(apply=args.apply, allow_redirects=True)

    cur = {c['category_id']: c for c in g.get('/v3/catalog/trees/categories?tree_id:in=3&category_id:in=896,899,900,901,902,903,904,905,906,907')['data']}
    for cid, c in sorted(cur.items()):
        print(f"  now {cid} parent {c['parent_id']} {c['url']['path']} {c['name']!r}")

    g.write('PUT', '/v3/catalog/trees/categories', [{
        'category_id': 896, 'name': 'Interior Doors',
        'page_title': 'Interior Doors: Hollow Core, Solid Core and Fire-Rated',
        'meta_description': 'Primed molded composite interior doors as a slab or pre-hung, in hollow core, solid core and 20-minute fire-rated builds. Every size left- or right-hand, from $59.',
    }])
    g.write('PUT', '/v3/catalog/trees/categories', [
        {'category_id': cid, 'parent_id': pid, 'url': {'path': path, 'is_customized': True}}
        for cid, pid, path in MOVES
    ])
    # Old redirects onto the interim paths are replaced by the new ones (same from_path upserts).
    g.write('PUT', '/v3/storefront/redirects', [
        {'site_id': CATALYST_SITE_ID, 'from_path': frm, 'to': {'type': 'url', 'url': to}}
        for frm, to in REDIRECTS
    ])
    if 899 in cur:
        g.write('DELETE', '/v3/catalog/trees/categories?category_id:in=899')
    print('APPLIED' if args.apply else 'DRY RUN')


if __name__ == '__main__':
    main()
