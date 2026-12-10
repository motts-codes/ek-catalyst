#!/usr/bin/env python3
"""Reorder the gallery images on the custom door product (75051, Catalyst channel only).

Arun, 10 Dec 2026: oak slab door first (and thumbnail), hinge-boring shot second, the rest in
their old order. Dry-run by default; --apply writes (PUT .../images/{id} with sort_order /
is_thumbnail, logged by the guard).
"""
import argparse, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'lib'))
from bc_guard import Guard

PRODUCT_ID = 75051
# Image ids in the wanted order (first = thumbnail).
ORDER = [231351, 231353, 231349, 231350, 231352, 231354, 231355]

ap = argparse.ArgumentParser()
ap.add_argument('--apply', action='store_true')
args = ap.parse_args()
g = Guard(apply=args.apply, allow_new_product=True, owned_products={PRODUCT_ID})
current = {im['id']: im for im in g.get(f'/v3/catalog/products/{PRODUCT_ID}/images')['data']}
assert set(current) == set(ORDER), f'image ids changed: {sorted(current)}'
for pos, iid in enumerate(ORDER):
    im = current[iid]
    body = {'sort_order': pos, 'is_thumbnail': pos == 0}
    changed = im['sort_order'] != pos or bool(im['is_thumbnail']) != (pos == 0)
    print(f"{'PUT ' if changed else 'keep'} {iid} {im['image_file'].split('/')[-1]:45} -> sort {pos}{' thumbnail' if pos == 0 else ''}")
    if changed:
        g.write('PUT', f'/v3/catalog/products/{PRODUCT_ID}/images/{iid}', body)
print('applied' if args.apply else 'dry run only (add --apply)')
