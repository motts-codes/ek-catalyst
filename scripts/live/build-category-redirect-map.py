#!/usr/bin/env python3
"""Before/after URL map for every LIVE (Stencil, tree 1) category -> its Catalyst (tree 3) page.

Product and brand URLs are store-wide (custom_url on the product/brand), so they do not change
when the storefront switches to Catalyst. Category URLs DO change: the Catalyst tree was built with
a new structure (/cabinets/<collection>?program=, /sinks-faucets/..., /cabinet-hardware/...), so
every old category URL needs a 301 before the real domain is attached. This script writes that map.

Read-only against the store (Guard with apply=False performs no writes).

  python3 scripts/live/build-category-redirect-map.py            # writes docs/redirects/*.csv
  python3 scripts/live/build-category-redirect-map.py --counts   # also refresh product counts (223 calls)

Outputs
  docs/redirects/category-redirects.csv      the review sheet (one row per live category)
  docs/redirects/category-redirects-bc.csv   BigCommerce "Import redirects" format, only rows
                                             that actually redirect (status=redirect/review)

How a destination is chosen, in order:
  1. EXPLICIT — hand decisions below (restructured areas: bath, sinks/faucets, doors, misc)
  2. CABINETS — collection categories resolve to /cabinets/assembled-cabinets/<slug> | /cabinets/rta-cabinets/<slug>
     (the Catalyst shopping URL; the program is read from the live parent: Assembled vs RTA).
     Before the mirror rule so the program path survives once the products are mirrored.
  3. MIRRORED — the tree-3 category the live products were mirrored into
     (scripts/live/assign-products-progress.jsonl); where a hand decision or collection match
     exists the mirror only confirms it (a disagreement prints CONFLICT and lands in the note)
  4. NAME — same-named child under the mapped parent (norm() ignores case/punctuation)
  5. PARENT — otherwise the mapped parent, flagged `review` so someone decides
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import TREE_ID, Guard  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT_DIR = os.path.join(ROOT, 'docs', 'redirects')
PROGRESS = os.path.join(HERE, 'assign-products-progress.jsonl')
COUNTS = os.path.join(HERE, 'tree1-product-counts.json')
LIVE_HOST = 'https://www.expresskitchens.com'

# Live tree-1 parent -> Catalyst tree-3 parent (where the names differ or the parent moved).
PARENTS: dict[int, int] = {
    21: 804,    # Cabinets
    42: 806,    # Kitchen Countertops -> Countertops
    99: 802,    # Bath
    20: 838,    # Sinks -> Sinks & Faucets > Kitchen Sinks
    19: 859,    # Faucets -> Sinks & Faucets > Kitchen Faucets
    138: 801,   # Appliances (/kitchen-appliances/ -> /appliances/)
    673: 805,   # Closet -> Closets
    266: 808,   # Windows
    22: 837,    # Cabinets > Handles -> Cabinet Hardware > Handles & Knobs
    614: 861,   # Cabinets > Tiles -> Cabinet Hardware > Tiles
    27: 863,    # Cabinets > Accessories -> Cabinet Hardware > Accessories
}

# Hand decisions: live id -> (destination: tree-3 id or a path, note). A note starting with
# "DECIDE" marks the row `review` in the sheet.
EXPLICIT: dict[int, tuple[int | str, str]] = {
    # Cabinets programme pages (code routes, not categories)
    429: ('/cabinets/assembled-cabinets', 'Assembled listing is a code page'),
    25: ('/cabinets/assembled-cabinets', 'Assembled listing is a code page'),
    30: ('/cabinets/rta-cabinets', 'RTA listing is a code page'),
    392: ('/cabinets/rta-cabinets', 'RTA listing is a code page'),
    523: (837, 'Backplates/screws sit directly in Handles & Knobs (no Hardware sub)'),
    526: ('/clearance-sale', 'Clearance is a code page'),
    322: ('/clearance-sale', 'Clearance is a code page'),
    # Bath (live has 14 subs, Catalyst 5)
    366: (857, 'Tops & Sinks -> Vanity Tops'),
    368: (858, 'Wall Hung Sinks -> Bathroom Sinks'),
    360: (858, 'Basins & Bowls -> Bathroom Sinks'),
    377: (864, 'Bathroom Faucet -> Bathroom Faucets'),
    484: (864, 'Lavatory Faucet -> Bathroom Faucets'),
    # Drains & Accessories 868 is hidden (all 54 products hidden on live, 2 Dec 2026), so both
    # go to the Bath hub until EK unhides it (then put 868 back here).
    369: ('/bath', 'Bath Accessories -> Bath (Drains & Accessories 868 hidden)'),
    379: ('/bath', 'Lavatory Drain -> Bath (Drains & Accessories 868 hidden)'),
    365: (867, 'Side Splash -> Side Splashes'),
    378: (802, 'DECIDE: Shower & Tub has no Catalyst category (hidden, 49 products) -> Bath'),
    367: (802, 'DECIDE: Vanity Cabinets has no Catalyst category (hidden, 76 products) -> Bath'),
    361: (802, 'DECIDE: Medicine Cabinets (hidden) -> Bath'),
    362: (802, 'DECIDE: Mirrors (hidden) -> Bath'),
    363: (802, 'DECIDE: Pedestals (hidden) -> Bath'),
    364: (802, 'DECIDE: Side Cabinets (hidden) -> Bath'),
    # Sinks (live top-level /kitchen-sinks/ -> Sinks & Faucets > Kitchen Sinks)
    381: (886, 'Sink accessories -> Kitchen Sinks > Accessories'),
    383: (886, 'Bottom Grids -> Kitchen Sinks > Accessories'),
    388: (886, 'Cutting Boards -> Kitchen Sinks > Accessories'),
    382: (886, 'Sink Hardware -> Kitchen Sinks > Accessories'),
    384: (886, 'Strainers & Flanges -> Kitchen Sinks > Accessories'),
    389: (886, 'Trim Rings -> Kitchen Sinks > Accessories'),
    387: (838, 'Triple Bowls (hidden, 2 products) -> Kitchen Sinks'),
    # Faucets (live top-level /kitchen-faucets/ -> Sinks & Faucets > Kitchen Faucets)
    483: (859, 'Single Handle -> Kitchen Faucets (handle count becomes a filter)'),
    486: (859, 'Double Handle -> Kitchen Faucets (handle count becomes a filter)'),
    610: (864, 'Bathroom Faucet (under Faucets) -> Bath > Bathroom Faucets'),
    487: (862, 'Soap Dispenser -> Sinks & Faucets > Accessories'),
    528: (862, 'Deck Plate -> Sinks & Faucets > Accessories'),
    527: (862, 'Faucet Accessories -> Sinks & Faucets > Accessories'),
    489: (859, 'Shower & Tub (hidden) -> Kitchen Faucets'),
    # Closets: subcategories created 10 Dec 2026 (Couture RTA 897, Viva RTA 898)
    675: (897, ''),
    674: (898, ''),
    # Doors: a code page, no categories in the Catalyst tree
    665: ('/doors', 'Doors is a code page (no category tree)'),
    666: ('/doors', 'Interior Doors (hidden) -> Doors page'),
    669: ('/doors', 'Fire-Rated Doors (hidden) -> Doors page'),
    667: ('/doors', 'Pre-Hung Doors (hidden) -> Doors page'),
    668: ('/doors', 'DECIDE: Slab Doors is visible on live (1 product) -> Doors page'),
    671: ('/doors', 'Door Hardware (hidden) -> Doors page'),
    670: ('/doors', 'Door Frames & Jambs (hidden) -> Doors page'),
    672: ('/doors', 'Trim & Moulding (hidden) -> Doors page'),
    # Windows
    375: (877, 'Hoppers -> Hopper Windows'),
    373: (843, 'New Construction > Double Hung (hidden) -> New Construction'),
    # Misc hidden live categories
    137: ('/mykitchen/free-design-consult', 'DECIDE: Services (hidden) -> free design consult'),
    139: ('/', 'Shop All (hidden) -> home'),
    325: ('/showrooms', 'Visit Us (hidden) -> Showrooms'),
}

# Cabinet collection name fixes before matching live names to tree-3 collection names.
CABINET_PREFIXES = [
    (re.compile(r'^EMC\s+', re.I), 'Euro Max '),
    (re.compile(r'^EM\s+', re.I), 'Euro Max '),
    (re.compile(r'^EV\s+', re.I), 'Euro Value '),
    (re.compile(r'^PRISM-', re.I), 'Prism '),
    (re.compile(r'^Quick Ship\s+', re.I), ''),
    (re.compile(r'\s+RTA$', re.I), ''),
]
CABINET_PROGRAM = {429: 'assembled', 25: 'assembled', 30: 'rta', 392: 'rta'}
# Live collection names that share no prefix with the Catalyst collection name.
CABINET_ALIASES = {'avonwhite': 'Avon Painted White'}


def norm(name: str) -> str:
    return ''.join(ch for ch in name.lower() if ch.isalnum())


def walk(nodes, parents=()):
    for n in nodes:
        yield n, parents
        yield from walk(n.get('children', []), parents + (n,))


def strip_slash(path: str) -> str:
    return path if path == '/' else path.rstrip('/')


def match_collection(live_name: str, collections: list[dict]) -> dict | None:
    """Longest prefix match either way: 'PRISM-DERRY WHITE' -> Prism Derry, 'Derry' -> Derry Stratus,
    'AVON WHITE RTA' -> Avon Painted White. Ambiguous or no overlap -> None."""
    name = live_name
    for rx, rep in CABINET_PREFIXES:
        name = rx.sub(rep, name)
    key = norm(name)
    key = norm(CABINET_ALIASES.get(key, key))
    if not key:
        return None
    best, best_len = None, 0
    for c in collections:
        ck = norm(c['name'])
        if key.startswith(ck):
            score = len(ck)
        elif ck.startswith(key):
            score = len(key)
        else:
            continue
        if score > best_len:
            best, best_len = c, score
        elif score == best_len and best is not c:
            # Two collections tie (e.g. 'Eden' vs Euro Max Eden / Euro Value Eden)
            return None
    return best


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--counts', action='store_true', help='refresh per-category product counts (223 API reads)')
    a = ap.parse_args()

    g = Guard(apply=False)
    t1 = g.get('/v3/catalog/trees/1/categories')['data']
    t3 = g.get(f'/v3/catalog/trees/{TREE_ID}/categories')['data']
    by3 = {n['id']: n for n, _ in walk(t3)}
    by1 = {n['id']: n for n, _ in walk(t1)}
    collections = by3[804]['children']

    counts = json.load(open(COUNTS)) if os.path.exists(COUNTS) else {}
    if a.counts:
        for cid in by1:
            tot = g.get(f'/v3/catalog/products?categories:in={cid}&limit=1&include_fields=id')['meta']['pagination']['total']
            vis = g.get(f'/v3/catalog/products?categories:in={cid}&is_visible=true&limit=1&include_fields=id')['meta']['pagination']['total']
            counts[str(cid)] = {'total': tot, 'visible': vis}
        json.dump(counts, open(COUNTS, 'w'), indent=0)

    mirrored: dict[int, int] = {}
    if os.path.exists(PROGRESS):
        for line in open(PROGRESS):
            d = json.loads(line)
            mirrored.setdefault(d['from'], d['to'])

    rows = []
    resolved: dict[int, int] = {}  # live id -> tree-3 id, filled in pre-order so parents come first
    for n, parents in walk(t1):
        old = n['url']
        dest_id: int | None = None
        dest_path: str | None = None
        how, note = '', ''
        program = next((CABINET_PROGRAM[p['id']] for p in parents if p['id'] in CABINET_PROGRAM), None)

        if n['id'] in EXPLICIT:
            dest, note = EXPLICIT[n['id']]
            how = 'explicit'
            if isinstance(dest, int):
                dest_id = dest
                # Once the live products have been mirrored, the mirror is the ground truth: a
                # hand decision that disagrees with where the products actually went is a bug.
                if n['id'] in mirrored:
                    if mirrored[n['id']] == dest:
                        how = 'explicit, confirmed by mirrored products'
                    else:
                        print(f"  CONFLICT {n['id']} {n['name']}: explicit -> {dest}, products mirrored -> {mirrored[n['id']]}", file=sys.stderr)
                        note = f'CONFLICT: products were mirrored into {by3[mirrored[n["id"]]]["name"]} ({mirrored[n["id"]]}), not {by3[dest]["name"]}. {note}'
            else:
                dest_path = dest
        elif n['id'] in PARENTS:
            dest_id, how = PARENTS[n['id']], 'parent-map'
        elif program and parents and parents[-1]['id'] in CABINET_PROGRAM:
            c = match_collection(n['name'], collections)
            if c:
                dest_id, how = c['id'], 'cabinet collection'
                # Program routes since 3 Dec 2026 (lib/cabinets/collection-url.ts):
                # /cabinets/assembled-cabinets/<slug> and /cabinets/rta-cabinets/<slug>.
                slug = strip_slash(c['url']).rsplit('/', 1)[-1]
                dest_path = f"/cabinets/{program}-cabinets/{slug}"
                if re.match(r'^(EMC|Quick Ship)', n['name'], re.I):
                    note = f'DECIDE: live "{n["name"]}" folded into {c["name"]} ({program})'
            else:
                dest_id, how = 804, 'parent'
                note = f'DECIDE: no single Catalyst collection matches "{n["name"]}" (Euro Max or Euro Value?) -> Cabinets'
            # The collection's products were mirrored (Nov 2026): the mirror must agree with the
            # name match, and it says so in the sheet. The program path stays either way.
            if n['id'] in mirrored and dest_id is not None:
                if mirrored[n['id']] == dest_id:
                    how = 'cabinet collection, confirmed by mirrored products'
                elif c:
                    print(f"  CONFLICT {n['id']} {n['name']}: collection -> {dest_id}, products mirrored -> {mirrored[n['id']]}", file=sys.stderr)
                    note = f'CONFLICT: products were mirrored into {by3[mirrored[n["id"]]]["name"]} ({mirrored[n["id"]]}). {note}'
        elif n['id'] in mirrored:
            dest_id, how = mirrored[n['id']], 'mirrored products'
        else:
            # Same-named child under the mapped parent, else the parent itself.
            parent3 = next((by3[resolved[p['id']]] for p in reversed(parents) if p['id'] in resolved), None)
            if parent3:
                m = next((c for c in parent3.get('children', []) if norm(c['name']) == norm(n['name'])), None)
                if m:
                    dest_id, how = m['id'], 'same name'
                else:
                    dest_id, how = parent3['id'], 'parent'
                    note = f'DECIDE: no Catalyst match for "{n["name"]}" -> {parent3["name"]}'
            else:
                how, note = 'none', 'DECIDE: no Catalyst destination'

        if dest_id is not None:
            resolved[n['id']] = dest_id
        if dest_path is None and dest_id is not None:
            dest_path = strip_slash(by3[dest_id]['url'])
        new = dest_path or ''
        if not new:
            status = 'review'
        elif strip_slash(old) == new:
            status = 'unchanged'
        elif note.startswith('DECIDE'):
            status = 'review'
        else:
            status = 'redirect'
        c = counts.get(str(n['id']), {})
        rows.append({
            'old_url': old,
            'new_url': new,
            'status': status,
            'live_id': n['id'],
            'live_category': ' > '.join([p['name'] for p in parents] + [n['name']]),
            'live_visible': 'yes' if n['is_visible'] else 'no',
            'products_total': c.get('total', ''),
            'products_visible': c.get('visible', ''),
            'catalyst_id': dest_id or '',
            'catalyst_category': by3[dest_id]['name'] if dest_id else '',
            'matched_by': how,
            'note': note,
        })

    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(OUT_DIR, 'category-redirects.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)

    # BigCommerce import file: Settings > Website > 301 Redirects > Import. Manual targets so the
    # ?program= query strings survive; the Catalyst site_id is picked in the control panel.
    with open(os.path.join(OUT_DIR, 'category-redirects-bc.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['Domain', 'Old Path', 'Manual URL/Path', 'Dynamic Target Type', 'Dynamic Target ID'])
        for r in rows:
            if r['status'] in ('redirect', 'review') and r['new_url']:
                w.writerow([LIVE_HOST.replace('https://', ''), r['old_url'], r['new_url'], '', ''])

    summary = {s: sum(1 for r in rows if r['status'] == s) for s in ('unchanged', 'redirect', 'review')}
    print(json.dumps(summary), '->', OUT_DIR)
    for r in rows:
        if r['status'] == 'review':
            print(f"  REVIEW {r['live_id']:>4} {r['old_url']} -> {r['new_url']}  | {r['note']}")


if __name__ == '__main__':
    main()
