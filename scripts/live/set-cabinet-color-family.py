#!/usr/bin/env python3
"""Set `family` (woodgrain | solid) on colours in the cabinet colour master list
(attributes.colors on the Cabinets parent, CABINETS_CATEGORY_ID; 804 on the live store).

    set-cabinet-color-family.py --csv scripts/live/colour-lists/tribeca-shaker-families.csv [--apply]

CSV columns: name, family (extra columns ignored). The storefront's finish grid groups a
collection's swatches into "Woodgrains" and "Solid colors" by this field; Egger decors need no
field (their code letter says it). Only `family` changes. Dry run by default; --apply writes.

Written 1 Dec 2026 for Tribeca Shaker's 52 colours, classified by the texture in their grain
swatches (high-frequency detail >= 0.5 → woodgrain), then eyeballed.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FAMILIES = {'woodgrain', 'solid'}


def cabinets_id() -> int:
    env = open(os.path.join(ROOT, '.env.local')).read()
    m = re.search(r'^CABINETS_CATEGORY_ID=(\d+)', env, re.M)
    return int(m.group(1)) if m else 804


def key(s: str) -> str:
    return re.sub(r'[^a-z0-9]', '', s.lower())


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--csv', required=True)
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    wanted = {}
    for row in csv.DictReader(open(a.csv)):
        fam = row['family'].strip().lower()
        if fam not in FAMILIES:
            print('bad family for', row['name'], repr(fam))
            return 1
        wanted[key(row['name'])] = (row['name'], fam)

    g = Guard(apply=a.apply)
    parent = cabinets_id()
    mfs = g.get(f'/v3/catalog/categories/{parent}/metafields?limit=250')['data']
    mf = next(m for m in mfs if m['namespace'] == 'attributes' and m['key'] == 'colors')
    colors = json.loads(mf['value'])
    changed = 0
    seen = set()
    for c in colors:
        hit = wanted.get(key(c['name']))
        if hit is None:
            continue
        seen.add(key(c['name']))
        if c.get('family') == hit[1]:
            continue
        print(f'  + {c["name"]}: {c.get("family") or "(none)"} -> {hit[1]}')
        c['family'] = hit[1]
        changed += 1
    missing = [v[0] for k, v in wanted.items() if k not in seen]
    if missing:
        print('not in the master list:', missing)
        return 1
    if changed:
        g.write('PUT', f'/v3/catalog/categories/{parent}/metafields/{mf["id"]}', {'value': json.dumps(colors)})
    print(f'{"APPLIED" if a.apply else "DRY-RUN"}: {changed} colour(s) changed')
    return 0


if __name__ == '__main__':
    sys.exit(main())
