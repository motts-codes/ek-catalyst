#!/usr/bin/env python3
"""Per-finish door samples for the Prism collections: sample:by_finish on each tree-3 collection.

On the live store every Prism colour is its own category with its own 13x13 door sample
("DS - PRISM-AVON FOREST"). The Catalyst collection folds the colours into one page, and its
sample:order_sample names ONE of those products, so "Order sample" in Forest went to the Stratus
sample (2 Dec 2026). This writes sample:by_finish = { "<finish name>": {product_id, sku, url,
price} } per collection, matched by SKU "DS - PRISM-<COLLECTION> <COLOUR>" ("Painted Stratus" ->
STRATUS, "Painted White" -> WHITE). The storefront prefers the finish's entry over order_sample.

  python3 scripts/live/set-prism-finish-samples.py            # dry run
  python3 scripts/live/set-prism-finish-samples.py --apply
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import CHANNEL_ID, TREE_ID, Guard  # noqa: E402

CABINETS = 804
ALIAS = {'painted stratus': 'stratus', 'painted white': 'white'}


def norm(s: str) -> str:
    return re.sub(r'[^a-z0-9]', '', s.lower())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()
    g = Guard(apply=a.apply)

    master = {c['id']: c['name'] for c in json.loads(next(
        m['value'] for m in g.get(f'/v3/catalog/categories/{CABINETS}/metafields?limit=250')['data']
        if m['namespace'] == 'attributes' and m['key'] == 'colors'))}
    tree = g.get(f'/v3/catalog/trees/{TREE_ID}/categories')['data']
    prism = [c for c in next(c for c in tree if c['id'] == CABINETS)['children'] if c['name'].startswith('Prism ')]

    # Every DS Prism sample on the store, by normalised SKU ("dsprismavonforest").
    samples = {}
    page = 1
    while True:
        r = g.get(f'/v3/catalog/products?sku:like=DS%20-%20PRISM&limit=250&page={page}&include_fields=name,sku,is_visible,custom_url,price')
        for p in r['data']:
            if p['sku'].upper().startswith('DS -'):
                samples[norm(p['sku'])] = p
        if page >= r['meta']['pagination']['total_pages']:
            break
        page += 1
    on_channel = {c['product_id'] for c in g.get_all(f'/v3/catalog/products/channel-assignments?channel_id:in={CHANNEL_ID}&product_id:in=' + ','.join(str(p['id']) for p in samples.values()))} if samples else set()
    print(f'{len(samples)} DS Prism samples on the store, {len(on_channel)} on channel {CHANNEL_ID}')

    for c in prism:
        coll = c['name'][len('Prism '):]
        spec = json.loads((g.get(f"/v3/catalog/categories/{c['id']}/metafields?namespace=spec&key=info")['data'] or [{'value': '{}'}])[0]['value'])
        names = [master[i] for i in spec.get('color_ids', []) if i in master]
        by_finish, missing = {}, []
        for n in names:
            colour = ALIAS.get(n.lower(), n)
            p = samples.get(norm(f'DS - PRISM-{coll} {colour}'))
            if not p or not p['is_visible'] or p['id'] not in on_channel:
                missing.append(n)
                continue
            by_finish[n] = {'product_id': p['id'], 'sku': p['sku'],
                            'url': p['custom_url']['url'].rstrip('/'), 'price': f"{p['price']:.2f}"}
        print(f"\n{c['id']} {c['name']}: {len(by_finish)}/{len(names)} finishes have their own sample"
              + (f"; none for {missing}" if missing else ''))
        for n, v in by_finish.items():
            print(f"   {n:18} {v['product_id']} {v['sku']:34} ${v['price']}")
        if not by_finish:
            continue
        existing = g.get(f"/v3/catalog/categories/{c['id']}/metafields?namespace=sample&key=by_finish")['data']
        body = {'namespace': 'sample', 'key': 'by_finish', 'value': json.dumps(by_finish),
                'permission_set': 'write_and_sf_access'}
        if existing:
            if json.loads(existing[0]['value']) == by_finish:
                print('   unchanged')
                continue
            g.write('PUT', f"/v3/catalog/categories/{c['id']}/metafields/{existing[0]['id']}", body)
        else:
            g.write('POST', f"/v3/catalog/categories/{c['id']}/metafields", body)
    if not a.apply:
        print('\ndry run; add --apply to write')


if __name__ == '__main__':
    main()
