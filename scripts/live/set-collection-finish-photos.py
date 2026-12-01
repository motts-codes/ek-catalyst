#!/usr/bin/env python3
"""Set a cabinet collection's photo per colour: finishes.by_finish[<colour name>].kitchen_image
(and door_image) on a tree-3 collection category.

The Euro Max / Euro Value lines keep colour as a product option, so the collection page holds one
colour for every card (docs/COLLECTION-FINISH.md). With a kitchen render per colour stored here,
the header gallery shows the picked colour's kitchen. Entries are merged into what is already
stored: pricing (Prism), harvested images and the other slot are untouched; an existing photo is
kept unless --force. Colour names must be in the collection's own colour list (spec.info →
attributes.colors on the Cabinets parent).

    python3 scripts/live/set-collection-finish-photos.py --category 821 \
        --kitchen "Black High Gloss=/images/cabinets/kitchens/euro-max-manhattan-hg/black-high-gloss.webp"
    python3 scripts/live/set-collection-finish-photos.py --category 821 \
        --kitchen-dir public/images/cabinets/kitchens/euro-max-manhattan-hg \
        --url-prefix /images/cabinets/kitchens/euro-max-manhattan-hg
    ... --apply                                           # dry run without it

--kitchen-dir matches each file in the folder to a colour by slug ("black-high-gloss.webp" →
"Black High Gloss"; the slug rule is cabinetFinishSlug in lib/cabinets/cabinet-collection.ts) and
stores --url-prefix/<file> as the URL; --door-dir / --door-url-prefix do the same for door-sample
photos. Files that match no colour are listed and skipped.
"""
from __future__ import annotations

import argparse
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


def slug(name: str) -> str:
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', name.lower()))


def metafields(g: Guard, cid: int) -> list[dict]:
    return g.get(f'/v3/catalog/categories/{cid}/metafields?limit=250')['data']


def one(mfs: list[dict], ns: str, key: str) -> dict | None:
    hits = [m for m in mfs if m['namespace'] == ns and m['key'] == key]
    if len(hits) > 1:
        sys.exit(f'more than one {ns}.{key} metafield: {[m["id"] for m in hits]}')
    return hits[0] if hits else None


def parse_pairs(items: list[str]) -> dict[str, str]:
    out = {}
    for item in items:
        if '=' not in item:
            sys.exit(f'expected NAME=URL, got {item!r}')
        name, url = item.split('=', 1)
        out[name.strip()] = url.strip()
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--category', type=int, required=True, help='tree-3 collection category id')
    ap.add_argument('--kitchen', action='append', default=[], metavar='NAME=URL')
    ap.add_argument('--door', action='append', default=[], metavar='NAME=URL')
    ap.add_argument('--kitchen-dir', help='folder of <colour-slug>.<ext> kitchen renders')
    ap.add_argument('--door-dir', help='folder of <colour-slug>.<ext> door-sample photos')
    ap.add_argument('--url-prefix', help='URL (or site path) the files in --kitchen-dir are served under')
    ap.add_argument('--door-url-prefix', help='the same for --door-dir')
    ap.add_argument('--force', action='store_true', help='replace a photo that is already set')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    g = Guard(apply=a.apply)
    cid = a.category

    # The collection's colours, by name, from spec.info → the master list.
    parent = metafields(g, cabinets_id())
    colors_mf = one(parent, 'attributes', 'colors')
    master = json.loads(colors_mf['value']) if colors_mf else []
    mfs = metafields(g, cid)
    spec_mf = one(mfs, 'spec', 'info')
    spec = json.loads(spec_mf['value']) if spec_mf else {}
    names = [c['name'] for i in spec.get('color_ids', []) for c in master if c['id'] == i]
    if not names:
        sys.exit(f'category {cid} has no colours in spec.info; pick them in cabinet-admin first')
    by_slug = {slug(n): n for n in names}
    print(f'category {cid}: {len(names)} colours: {", ".join(names)}')

    kitchens = parse_pairs(a.kitchen)
    doors = parse_pairs(a.door)
    def from_dir(folder: str, prefix: str | None, into: dict[str, str], flag: str):
        if not prefix:
            sys.exit(f'{flag} needs its --url-prefix')
        for f in sorted(os.listdir(folder)):
            stem, ext = os.path.splitext(f)
            if ext.lower() not in ('.webp', '.jpg', '.jpeg', '.png', '.avif'):
                continue
            name = by_slug.get(slug(stem))
            if name is None:
                print(f'  ?? {f}: matches no colour of this collection, skipped')
                continue
            into.setdefault(name, f'{prefix.rstrip("/")}/{f}')

    if a.kitchen_dir:
        from_dir(a.kitchen_dir, a.url_prefix, kitchens, '--kitchen-dir')
    if a.door_dir:
        from_dir(a.door_dir, a.door_url_prefix, doors, '--door-dir')

    unknown = sorted((set(kitchens) | set(doors)) - set(names))
    if unknown:
        sys.exit(f'not colours of this collection: {unknown}')
    if not kitchens and not doors:
        sys.exit('nothing to set')

    bf_mf = one(mfs, 'finishes', 'by_finish')
    by_finish = json.loads(bf_mf['value']) if bf_mf else {}
    changed = 0
    for key, wanted in (('kitchen_image', kitchens), ('door_image', doors)):
        for name, url in wanted.items():
            entry = by_finish.setdefault(name, {})
            old = entry.get(key) or ''
            if old == url:
                print(f'  = {name} {key}: already {url}')
            elif old and not a.force:
                print(f'  ! {name} {key}: has {old}, keeping (use --force for {url})')
            else:
                print(f'  + {name} {key}: {old or "(none)"} -> {url}')
                entry[key] = url
                changed += 1
    if not changed:
        print('nothing to write')
        return

    value = json.dumps(by_finish)
    if bf_mf:
        g.write('PUT', f'/v3/catalog/categories/{cid}/metafields/{bf_mf["id"]}', {'value': value})
    else:
        g.write('POST', f'/v3/catalog/categories/{cid}/metafields',
                {'namespace': 'finishes', 'key': 'by_finish', 'value': value,
                 'permission_set': 'write_and_sf_access', 'description': ''})
    print(f'{"APPLIED" if a.apply else "DRY-RUN"}: {changed} photo slot(s) on {len(by_finish)} colour entries')


if __name__ == '__main__':
    main()
