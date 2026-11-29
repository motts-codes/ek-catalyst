#!/usr/bin/env python3
"""Add EK's Egger laminate decors (Euro Tribeca A/B/C) to the cabinet colour master list, each
with a swatch cut from Egger's own board scan and a measured hex.

Reads scripts/live/egger-decors.txt (one "H1210 ST12 Grey-Beige Tossini Elm" per line, the
client's list, 29 Nov 2026). For each decor:
  1. fetches https://www.egger.com/en/furniture-interior-design/decors/<CODE>_<TEX>?country=US
     (the texture number without "ST"), whose first PIM image is the decor's board scan;
  2. downloads that image's 4:3 rendition at 768px, crops the centre square, saves it as
     public/images/cabinets/finishes/egger/<code>-st<tex>.webp (480²);
  3. measures the median colour of the swatch as the hex;
  4. upserts the row in attributes.colors on the Cabinets parent (CABINETS_CATEGORY_ID):
     a new row gets a fresh uuid; an existing row (same name, case/punctuation-insensitive)
     keeps its id and gets image + hex filled (hex only if empty, unless --force).
Dry run by default; --apply writes the metafield. Images are written either way (into the repo,
to be committed). --only CODE limits to one decor while checking.

The swatch images are Egger's product imagery, used to show EK's Euro doors in Egger's decors
(Arun's request, 29 Nov 2026).
"""
from __future__ import annotations

import argparse
import io
import json
import os
import re
import sys
import urllib.request
import uuid

from PIL import Image, ImageStat

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIST = os.path.join(os.path.dirname(__file__), 'egger-decors.txt')
OUT_DIR = os.path.join(ROOT, 'public', 'images', 'cabinets', 'finishes', 'egger')
WEB_DIR = '/images/cabinets/finishes/egger'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36'
SIZE = 480


def key(s: str) -> str:
    return re.sub(r'[^a-z0-9]', '', s.lower())


def cabinets_id() -> int:
    env = open(os.path.join(ROOT, '.env.local')).read()
    m = re.search(r'^CABINETS_CATEGORY_ID=(\d+)', env, re.M)
    return int(m.group(1)) if m else 863


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def decor_page_image(code: str, tex: str) -> tuple[str, str]:
    """(page title, first PIM image base url) for a decor."""
    slug = f'{code}_{tex[2:]}'
    html = fetch(f'https://www.egger.com/en/furniture-interior-design/decors/{slug}?country=US').decode('utf-8', 'replace')
    title = re.search(r'<title>([^<]*)', html)
    pim = re.search(r'https://cdn\.egger\.com/img/pim/\d+/\d+/', html)
    if not pim:
        raise RuntimeError(f'{slug}: no PIM image on the decor page')
    return (title.group(1).strip() if title else ''), pim.group(0)


def make_swatch(pim_base: str, path: str) -> str:
    raw = fetch(f'{pim_base}AR_4_3.webp?width=768&srcext=png')
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    w, h = im.size
    side = min(w, h)
    im = im.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))
    im = im.resize((SIZE, SIZE), Image.LANCZOS)
    im.save(path, 'WEBP', quality=82, method=6)
    st = ImageStat.Stat(im.crop((SIZE // 4, SIZE // 4, SIZE * 3 // 4, SIZE * 3 // 4)))
    return '#%02x%02x%02x' % tuple(int(v) for v in st.median)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--only', help='one decor code (e.g. H1210) to process')
    ap.add_argument('--force', action='store_true', help='overwrite an existing hex/image')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    decors = []
    for line in open(LIST):
        line = line.strip()
        if not line:
            continue
        m = re.match(r'^([A-Z]\d{3,4}) (ST\d+) (.+)$', line)
        if not m:
            sys.exit(f'bad line in {LIST}: {line!r}')
        if a.only and m.group(1) != a.only:
            continue
        if line not in [d[0] for d in decors]:
            decors.append((line, m.group(1), m.group(2)))
    os.makedirs(OUT_DIR, exist_ok=True)

    cid = cabinets_id()
    g = Guard(apply=a.apply)
    mfs = [m for m in g.get(f'/v3/catalog/categories/{cid}/metafields?limit=250')['data']
           if m['namespace'] == 'attributes' and m['key'] == 'colors']
    if len(mfs) != 1:
        sys.exit(f'expected one attributes.colors metafield on {cid}, found {len(mfs)}')
    mf = mfs[0]
    rows = json.loads(mf['value'])
    by_key = {key(r['name']): r for r in rows}
    print(f'category {cid}, metafield {mf["id"]}: {len(rows)} colours; {len(decors)} decors to place')

    added = updated = same = 0
    for name, code, tex in decors:
        title, pim = decor_page_image(code, tex)
        if not title.upper().startswith(f'{code} {tex}'):
            print(f'  !! {name}: page title is {title!r}, skipped')
            continue
        file = f'{code.lower()}-{tex.lower()}.webp'
        hex_ = make_swatch(pim, os.path.join(OUT_DIR, file))
        image = f'{WEB_DIR}/{file}'
        row = by_key.get(key(name))
        if row is None:
            rows.append({'id': str(uuid.uuid4()), 'name': name, 'hex': hex_, 'image': image})
            by_key[key(name)] = rows[-1]
            added += 1
            print(f'  + {name}: new, {hex_}, {image}')
            continue
        before = (row.get('hex'), row.get('image'))
        if not row.get('image') or a.force:
            row['image'] = image
        if not row.get('hex') or a.force:
            row['hex'] = hex_
        if (row.get('hex'), row.get('image')) == before:
            same += 1
            print(f'  = {name}: already set')
        else:
            updated += 1
            print(f'  ~ {name}: {before} -> ({row["hex"]}, {row["image"]})')

    print(f'\n{added} added, {updated} updated, {same} unchanged; list now {len(rows)} colours')
    if added or updated:
        g.write('PUT', f'/v3/catalog/categories/{cid}/metafields/{mf["id"]}', {'value': json.dumps(rows)})
    print('APPLIED' if a.apply else 'DRY RUN')


if __name__ == '__main__':
    main()
