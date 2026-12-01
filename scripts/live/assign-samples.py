#!/usr/bin/env python3
"""Put every door-sample product into the Samples category (tree 3) and its kind subcategory.

    assign-samples.py [--apply]

Finds the sample products inside the live cabinet collections (docs/LIVE-CATEGORY-IDS.md ids under
Cabinets 804) by SKU prefix — QDS = quarter door, DS = door, DFS = door and drawer front — and adds
Samples (891) plus the matching child (892 / 893 / 894) to each product's categories. Additive
only: existing categories and everything else on the product stay. Dry run by default.

Built 1 Dec 2026 for the /samples shopping page (Arun). Hidden samples are assigned too (they stay
hidden); products whose SKU has none of the three prefixes are skipped and listed.
"""
from __future__ import annotations

import argparse
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SAMPLES = 891
KIND = {'QDS': 892, 'DS': 893, 'DFS': 894}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()
    g = Guard(apply=a.apply)

    doc = open(os.path.join(ROOT, 'docs', 'LIVE-CATEGORY-IDS.md')).read()
    ids = sorted({int(m) for m in re.findall(r'^\| \*\*(\d+)\*\*', doc, re.M)})
    cabinet_cats = [i for i in ids if g.get(f'/v3/catalog/categories/{i}')['data']['parent_id'] == 804]

    seen = {}
    page = 1
    while True:
        d = g.get(f"/v3/catalog/products?categories:in={','.join(map(str, cabinet_cats))}&keyword=sample&limit=250&page={page}&include_fields=id,name,sku,categories,is_visible")
        for p in d['data']:
            seen[p['id']] = p
        if page >= d['meta']['pagination']['total_pages']:
            break
        page += 1

    todo, skipped, already = [], [], 0
    for p in seen.values():
        m = re.match(r'^(QDS|DFS|DS)\b', p['sku'] or '')
        if not m:
            skipped.append((p['id'], p['sku'], p['name'][:50]))
            continue
        want = {SAMPLES, KIND[m.group(1)]}
        if want <= set(p['categories']):
            already += 1
            continue
        todo.append((p, sorted(set(p['categories']) | want), m.group(1)))

    print(f'{len(seen)} keyword hits; {len(todo)} to assign, {already} already done, {len(skipped)} skipped')
    for s in skipped:
        print('  skipped (no sample SKU prefix):', s)
    kinds = {}
    for _, _, k in todo:
        kinds[k] = kinds.get(k, 0) + 1
    print('  by kind:', kinds)
    for p, cats, k in todo:
        g.write('PUT', f"/v3/catalog/products/{p['id']}", {'categories': cats})
    print('APPLIED' if a.apply else 'DRY-RUN (add --apply to write)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
