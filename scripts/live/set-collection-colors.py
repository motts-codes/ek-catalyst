#!/usr/bin/env python3
"""Point a cabinet collection (tree-3 category) at a list of colours from the master list.

    set-collection-colors.py --category 823 --category 831 --names scripts/live/colour-lists/tribeca-a.txt [--default NAME] [--apply]

Reads one colour name per line from --names (blank lines and '#' comments skipped, a leading
'★' ignored), resolves each against attributes.colors on the Cabinets parent
(CABINETS_CATEGORY_ID in .env.local, 804 on the live store) and rewrites the collection's
spec.info.color_ids to that list, in that order. default_color_id becomes --default when given,
else stays if still in the list, else the first colour. product_line_id / construction_id are
kept. Unknown names stop the run before any write. Dry run by default; --apply writes.

Written 1 Dec 2026 for EK's final Tribeca A/B/C decor lists (Egger, replacing the old
Euro colour names). Note the storefront matches these names against each product's "Color"
option values: until the products carry the same names, cards show "Choose color" instead of
"Add to Cart" for the page's colour.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def cabinets_id() -> int:
    env = open(os.path.join(ROOT, '.env.local')).read()
    m = re.search(r'^CABINETS_CATEGORY_ID=(\d+)', env, re.M)
    return int(m.group(1)) if m else 804


def key(s: str) -> str:
    return re.sub(r'[^a-z0-9]', '', s.lower())


def read_names(path: str) -> list[str]:
    names = []
    for raw in open(path):
        line = raw.replace('★', '').strip()
        if line and not line.startswith('#'):
            names.append(line)
    return names


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--category', type=int, action='append', required=True)
    ap.add_argument('--names', required=True)
    ap.add_argument('--default')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    g = Guard(apply=a.apply)
    parent = cabinets_id()
    mfs = g.get(f'/v3/catalog/categories/{parent}/metafields?limit=250')['data']
    colors = next(json.loads(m['value']) for m in mfs if m['namespace'] == 'attributes' and m['key'] == 'colors')
    by_key = {key(c['name']): c for c in colors}
    by_id = {c['id']: c for c in colors}

    names = read_names(a.names)
    unknown = [n for n in names if key(n) not in by_key]
    if unknown:
        print('not in the master list:', unknown)
        return 1
    ids = []
    for n in names:
        cid = by_key[key(n)]['id']
        if cid not in ids:
            ids.append(cid)
    default_id = by_key[key(a.default)]['id'] if a.default else None
    if a.default and default_id not in ids:
        print('--default is not in the list')
        return 1

    for cat in a.category:
        cmfs = g.get(f'/v3/catalog/categories/{cat}/metafields?limit=250')['data']
        spec_mf = next((m for m in cmfs if m['namespace'] == 'spec' and m['key'] == 'info'), None)
        spec = json.loads(spec_mf['value']) if spec_mf else {}
        cname = g.get(f'/v3/catalog/categories/{cat}')['data']['name']
        old = [by_id.get(i, {}).get('name', i) for i in spec.get('color_ids', [])]
        new_default = default_id or (spec.get('default_color_id') if spec.get('default_color_id') in ids else ids[0])
        print(f'\n{cat} {cname}: {len(old)} -> {len(ids)} colours')
        print('  old:', old)
        print('  new:', [by_id[i]['name'] for i in ids])
        print('  default:', by_id.get(spec.get('default_color_id'), {}).get('name'), '->', by_id[new_default]['name'])
        body = {**spec, 'color_ids': ids, 'default_color_id': new_default}
        if spec_mf:
            g.write('PUT', f'/v3/catalog/categories/{cat}/metafields/{spec_mf["id"]}', {'value': json.dumps(body)})
        else:
            g.write('POST', f'/v3/catalog/categories/{cat}/metafields', {
                'namespace': 'spec', 'key': 'info', 'value': json.dumps(body), 'permission_set': 'write_and_sf_access'})
    print('\nAPPLIED' if a.apply else '\nDRY-RUN (add --apply to write)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
