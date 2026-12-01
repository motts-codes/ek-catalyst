#!/usr/bin/env python3
"""Attach swatch images to colours in the cabinet colour master list (attributes.colors on the
Cabinets parent, CABINETS_CATEGORY_ID; 804 on the live store).

    set-cabinet-color-images.py --dir public/images/cabinets/finishes/shaker --url-prefix /images/cabinets/finishes/shaker [--force] [--apply]

Matches each file <colour-slug>.<ext> in --dir to the master-list colour whose name slugs the same
way (lower-case, non-alphanumerics to '-'), and sets that row's `image` to <url-prefix>/<file>.
Rows that already have an image are left alone unless --force. Only `image` changes; names, ids
and hex stay. Dry run by default; --apply writes.

Written 1 Dec 2026 for Euro Max Tribeca Shaker: its 52 colours had hex only, so the collection
page showed flat dots; the grain squares came from the Shaker door-sample product's variant
images, cropped to the material (scripts in the session scratchpad) and committed under
public/images/cabinets/finishes/shaker/.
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


def slug(name: str) -> str:
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', name.lower()))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', required=True)
    ap.add_argument('--url-prefix', required=True)
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    files = {os.path.splitext(f)[0]: f for f in os.listdir(a.dir) if not f.startswith('.')}
    g = Guard(apply=a.apply)
    parent = cabinets_id()
    mfs = g.get(f'/v3/catalog/categories/{parent}/metafields?limit=250')['data']
    mf = next(m for m in mfs if m['namespace'] == 'attributes' and m['key'] == 'colors')
    colors = json.loads(mf['value'])

    changed = 0
    matched = set()
    for c in colors:
        f = files.get(slug(c['name']))
        if f is None:
            continue
        matched.add(slug(c['name']))
        url = f'{a.url_prefix.rstrip("/")}/{f}'
        if c.get('image') and not a.force:
            print(f'  = {c["name"]}: keeps {c["image"]}')
            continue
        print(f'  + {c["name"]}: {c.get("image") or "(none)"} -> {url}')
        c['image'] = url
        changed += 1
    unmatched = sorted(set(files) - matched)
    if unmatched:
        print('files with no master-list colour:', unmatched)
    if changed:
        g.write('PUT', f'/v3/catalog/categories/{parent}/metafields/{mf["id"]}', {'value': json.dumps(colors)})
    print(f'{"APPLIED" if a.apply else "DRY-RUN"}: {changed} colour(s) given an image')
    return 0


if __name__ == '__main__':
    sys.exit(main())
