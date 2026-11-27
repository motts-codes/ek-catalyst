#!/usr/bin/env python3
"""Update product meta title / meta description on the LIVE store from the SEO team's sheet.

Source: Google Sheet "Final version - Meta tags" (SKU, category, child category, final URL,
Updated Meta Title, Updated Meta Description, New Meta Title, New Meta Description, current ...),
exported to CSV with the header row intact.

Matching: a row is applied only when BOTH the SKU and the URL path agree on one product
(cabinet SKUs such as B12 repeat across collections, so SKU alone is ambiguous; URL alone can
drift). Rows that match by one key only are reported and skipped.

Product SEO fields are store-wide: the change shows on expresskitchens.com (Stencil) and the
Catalyst channel alike. Dry-run by default; --apply performs the PUTs through lib/bc_guard.

  python3 scripts/live/update-product-meta.py rows.csv            # dry-run, all rows
  python3 scripts/live/update-product-meta.py rows.csv --sku 2SSFILHOSE
  python3 scripts/live/update-product-meta.py rows.csv --limit 1 --columns new
  python3 scripts/live/update-product-meta.py rows.csv --apply
"""
from __future__ import annotations

import argparse
import csv
import os
import sys
import urllib.parse

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

COLS = {
    'updated': ('Updated Meta Title', 'Updated Meta Description'),
    'new': ('New Meta Title', 'New Meta Description'),
}
FIELDS = 'id,name,sku,page_title,meta_description,custom_url,is_visible'


def path_of(url: str) -> str:
    p = urllib.parse.urlparse(url.strip()).path or '/'
    return p if p.endswith('/') else p + '/'


def load_rows(csv_path: str, title_col: str, desc_col: str):
    with open(csv_path, newline='', encoding='utf-8') as f:
        for i, r in enumerate(csv.DictReader(f), start=2):
            sku = (r.get('SKU') or '').strip()
            url = (r.get('final URL') or '').strip()
            title = (r.get(title_col) or '').strip()
            desc = (r.get(desc_col) or '').strip()
            if not sku and not url:
                continue
            yield {'row': i, 'sku': sku, 'url': url, 'path': path_of(url) if url else '',
                   'title': title, 'desc': desc}


def find_product(g: Guard, row: dict):
    """Return (product, how) where how in {'sku+url', 'sku', 'url', 'none', 'ambiguous'}."""
    by_sku = g.get(f'/v3/catalog/products?sku={urllib.parse.quote(row["sku"])}&include_fields={FIELDS}')['data'] if row['sku'] else []
    by_sku = [p for p in by_sku if p['sku'] == row['sku']]
    url_hits = [p for p in by_sku if path_of(p['custom_url']['url']) == row['path']]
    if url_hits:
        return url_hits[0], 'sku+url'
    if len(by_sku) == 1:
        return by_sku[0], 'sku'
    if len(by_sku) > 1:
        return None, 'ambiguous'
    # No SKU hit: last resort, search by URL keyword (slug words) and compare paths.
    if row['path']:
        slug = row['path'].strip('/').split('/')[-1]
        kw = urllib.parse.quote(' '.join(slug.split('-')[:4]))
        for p in g.get(f'/v3/catalog/products?keyword={kw}&include_fields={FIELDS}&limit=50')['data']:
            if path_of(p['custom_url']['url']) == row['path']:
                return p, 'url'
    return None, 'none'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('csv')
    ap.add_argument('--columns', choices=COLS, default='updated', help='which sheet pair to use')
    ap.add_argument('--sku', help='only this SKU')
    ap.add_argument('--limit', type=int, help='only the first N data rows')
    ap.add_argument('--apply', action='store_true', help='perform the PUTs (default: dry-run)')
    a = ap.parse_args()

    title_col, desc_col = COLS[a.columns]
    g = Guard(apply=a.apply, allow_product_seo=True)
    print(f'store {g.hash}  mode={"APPLY" if a.apply else "DRY-RUN"}  columns={a.columns}\n')

    rows = list(load_rows(a.csv, title_col, desc_col))
    if a.sku:
        rows = [r for r in rows if r['sku'] == a.sku]
    if a.limit:
        rows = rows[:a.limit]

    counts = {'changed': 0, 'unchanged': 0, 'skipped': 0}
    for r in rows:
        prod, how = find_product(g, r)
        head = f'row {r["row"]}  sku={r["sku"]!r}  {r["path"]}'
        if prod is None:
            print(f'SKIP  {head}\n      match={how}')
            counts['skipped'] += 1
            continue
        if not r['title'] or not r['desc']:
            print(f'SKIP  {head}\n      sheet row has an empty title or description')
            counts['skipped'] += 1
            continue
        if len(r['title']) > 60 or len(r['desc']) > 175:
            print(f'WARN  {head}: title {len(r["title"])} chars / description {len(r["desc"])} chars')
        body = {}
        if prod['page_title'] != r['title']:
            body['page_title'] = r['title']
        if prod['meta_description'] != r['desc']:
            body['meta_description'] = r['desc']
        print(f'{"EDIT" if body else "SAME"}  {head}')
        print(f'      product #{prod["id"]}  {prod["name"]}  (match={how}, visible={prod["is_visible"]})')
        print(f'      bc url    {prod["custom_url"]["url"]}')
        print(f'      title     {prod["page_title"]!r}')
        if 'page_title' in body:
            print(f'            → {r["title"]!r}  ({len(r["title"])} chars)')
        print(f'      desc      {prod["meta_description"]!r}')
        if 'meta_description' in body:
            print(f'            → {r["desc"]!r}  ({len(r["desc"])} chars)')
        if body:
            g.write('PUT', f'/v3/catalog/products/{prod["id"]}', body)
            counts['changed'] += 1
        else:
            counts['unchanged'] += 1
        print()
    print(counts)


if __name__ == '__main__':
    main()
