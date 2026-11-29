#!/usr/bin/env python3
"""Fill the hex of named colours in the cabinet colour master list (attributes.colors on the
Cabinets parent, CABINETS_CATEGORY_ID in .env.local, 804 on the live store).

Arun sends swatch screenshots for colours that have no swatch image; this writes the measured
colour as `hex` so the storefront chips and the admin Attributes tab show it. Only the named
rows change and only their `hex`; ids, names and images are untouched. Names must match the
master list exactly (case-insensitive).

    python3 scripts/live/set-cabinet-color-hex.py --set "Black Perfect Matte=#000000" ...
    python3 scripts/live/set-cabinet-color-hex.py --image "Sunflower Perfect Matte=path/to/shot.png"
    python3 scripts/live/set-cabinet-color-hex.py --csv colours.csv        # name,hex per line
    ... --apply                                                             # dry run without it

--image samples the median of a 60x60 patch at (60,50) of the screenshot: the flat swatch square
in the live store's colour picker sits top-left in Arun's crops. Pass --patch x,y,w,h to move it.
--force overwrites a hex that is already set.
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

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')


def cabinets_id() -> int:
    env = open(os.path.join(ROOT, '.env.local')).read()
    m = re.search(r'^CABINETS_CATEGORY_ID=(\d+)', env, re.M)
    return int(m.group(1)) if m else 863


def sample(path: str, patch: tuple[int, int, int, int]) -> str:
    from PIL import Image, ImageStat
    x, y, w, h = patch
    st = ImageStat.Stat(Image.open(path).convert('RGB').crop((x, y, x + w, y + h)))
    if max(st.stddev) > 6:
        sys.exit(f'{path}: patch is not flat (stddev {[round(s, 1) for s in st.stddev]}); move it with --patch')
    return '#%02x%02x%02x' % tuple(int(v) for v in st.median)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--set', action='append', default=[], metavar='NAME=#HEX')
    ap.add_argument('--image', action='append', default=[], metavar='NAME=PATH')
    ap.add_argument('--csv', help='name,hex rows (header optional)')
    ap.add_argument('--patch', default='60,50,60,60', help='x,y,w,h sampled from each --image')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    wanted: dict[str, str] = {}
    for item in a.set:
        name, hx = item.split('=', 1)
        wanted[name.strip().lower()] = hx.strip().lower()
    patch = tuple(int(v) for v in a.patch.split(','))
    for item in a.image:
        name, path = item.split('=', 1)
        wanted[name.strip().lower()] = sample(path.strip(), patch)
    if a.csv:
        with open(a.csv, newline='') as f:
            for row in csv.reader(f):
                if len(row) >= 2 and re.fullmatch(r'#[0-9a-fA-F]{6}', row[1].strip()):
                    wanted[row[0].strip().lower()] = row[1].strip().lower()
    bad = [n for n, h in wanted.items() if not re.fullmatch(r'#[0-9a-f]{6}', h)]
    if bad:
        sys.exit(f'not a #rrggbb hex: {bad}')
    if not wanted:
        sys.exit('nothing to set')

    cid = cabinets_id()
    g = Guard(apply=a.apply)
    mfs = [m for m in g.get(f'/v3/catalog/categories/{cid}/metafields?limit=250')['data']
           if m['namespace'] == 'attributes' and m['key'] == 'colors']
    if len(mfs) != 1:
        sys.exit(f'expected one attributes.colors metafield on {cid}, found {len(mfs)}')
    mf = mfs[0]
    rows = json.loads(mf['value'])
    print(f'category {cid}, metafield {mf["id"]}: {len(rows)} colours')

    seen, changed = set(), 0
    for row in rows:
        key = row['name'].strip().lower()
        if key not in wanted:
            continue
        seen.add(key)
        old = (row.get('hex') or '').lower()
        new = wanted[key]
        if old == new:
            print(f'  = {row["name"]}: already {new}')
        elif old and not a.force:
            print(f'  ! {row["name"]}: has {old}, keeping (use --force for {new})')
        else:
            print(f'  + {row["name"]}: {old or "(none)"} -> {new}')
            row['hex'] = new
            changed += 1
    missing = sorted(set(wanted) - seen)
    if missing:
        print(f'  ?? not in the master list (no change): {missing}')
    if not changed:
        print('nothing to write')
        return
    g.write('PUT', f'/v3/catalog/categories/{cid}/metafields/{mf["id"]}',
            {'value': json.dumps(rows)})
    print(('APPLIED' if a.apply else 'DRY RUN') + f': {changed} colour(s) updated')


if __name__ == '__main__':
    main()
