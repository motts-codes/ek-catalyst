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
  python3 scripts/live/update-product-meta.py rows.csv --start 27 --limit 25 --apply   # batch 2

Bulk mode (--bulk): fetches the whole catalog once (cached in product-catalog-cache.json, refresh
with --refresh-catalog), matches rows locally and writes 10 products per PUT. Skipped rows are
appended to product-meta-skips.jsonl with the reason so they can be reported back to the SEO team.

  python3 scripts/live/update-product-meta.py rows.csv --bulk --start 152                 # dry-run all
  python3 scripts/live/update-product-meta.py rows.csv --bulk --start 152 --limit 3000 --apply

Batches: --start is the SHEET row number (header = row 1, first product = row 2) to begin at;
--limit caps how many data rows are processed from there. Each run appends a line to
scripts/live/product-meta-progress.jsonl (rows covered, counts, mode) so the next batch can
pick up where the last one stopped.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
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
PROGRESS = os.path.join(os.path.dirname(__file__), 'product-meta-progress.jsonl')
SKIPS = os.path.join(os.path.dirname(__file__), 'product-meta-skips.jsonl')
CATALOG_CACHE = os.path.join(os.path.dirname(__file__), 'product-catalog-cache.json')
BATCH = 10  # products per PUT /v3/catalog/products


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


def load_catalog(g: Guard, cache: str, refresh: bool) -> list:
    if not refresh and os.path.exists(cache):
        with open(cache, encoding='utf-8') as f:
            d = json.load(f)
        print(f'catalog cache: {len(d["products"])} products fetched {d["at"]}')
        return d['products']
    print('fetching the full product catalog (~190 pages) ...', flush=True)
    products = g.get_all(f'/v3/catalog/products?include_fields={FIELDS}')
    with open(cache, 'w', encoding='utf-8') as f:
        json.dump({'at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
                   'products': products}, f)
    print(f'catalog: {len(products)} products')
    return products


def build_index(products: list):
    by_sku: dict[str, list] = {}
    by_path: dict[str, list] = {}
    for p in products:
        by_sku.setdefault(p.get('sku') or '', []).append(p)
        by_path.setdefault(path_of(p['custom_url']['url']), []).append(p)
    return by_sku, by_path


def find_product_local(index, row: dict):
    """Same rules as find_product, against the cached catalog."""
    by_sku, by_path = index
    sku_hits = by_sku.get(row['sku'], []) if row['sku'] else []
    url_hits = [p for p in sku_hits if path_of(p['custom_url']['url']) == row['path']]
    if url_hits:
        return url_hits[0], 'sku+url'
    # URL before a bare-SKU fallback: the store keeps variants of one SKU as separate products
    # with a suffix ('CTO10 (Installed)', 'TCD18 (BOX)', 'KSPOP-01 Overflow'), so a sheet row
    # whose URL points at such a product must not land on the plain-SKU sibling (27 Dec 2026).
    if row['path']:
        path_hits = by_path.get(row['path'], [])
        if len(path_hits) == 1 and (not row['sku'] or (path_hits[0].get('sku') or '').upper().startswith(row['sku'].upper())):
            return path_hits[0], 'url'
    if len(sku_hits) == 1:
        return sku_hits[0], 'sku'
    if len(sku_hits) > 1:
        return None, 'ambiguous'
    return None, 'none'


def record_skip(row: dict, reason: str, mode: str):
    with open(SKIPS, 'a', encoding='utf-8') as f:
        f.write(json.dumps({'at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
                            'mode': mode, 'row': row['row'], 'sku': row['sku'], 'url': row['url'],
                            'reason': reason}) + '\n')


def flush(g: Guard, pending: list, counts: dict, errors: list):
    """PUT up to BATCH items; on a batch failure retry one by one so a bad item cannot block the rest."""
    if not pending:
        return
    items = [b for b, _ in pending]
    try:
        g.write('PUT', '/v3/catalog/products', items)
        for item, prod in pending:
            prod.update({k: v for k, v in item.items() if k != 'id'})
        counts['changed'] += len(items)
    except RuntimeError as e:
        print(f'  batch failed ({str(e)[:160]}); retrying items singly', file=sys.stderr)
        for item, prod in pending:
            body = {k: v for k, v in item.items() if k != 'id'}
            try:
                g.write('PUT', f'/v3/catalog/products/{item["id"]}', body)
                prod.update(body)
                counts['changed'] += 1
            except RuntimeError as e2:
                counts['errors'] += 1
                errors.append({'id': item['id'], 'error': str(e2)[:300]})
                print(f'  ERR product #{item["id"]}: {str(e2)[:200]}', file=sys.stderr)
    pending.clear()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('csv')
    ap.add_argument('--columns', choices=COLS, default='updated', help='which sheet pair to use')
    ap.add_argument('--sku', help='only this SKU')
    ap.add_argument('--start', type=int, default=2, help='sheet row number to start at (default 2)')
    ap.add_argument('--limit', type=int, help='only N data rows (from --start)')
    ap.add_argument('--apply', action='store_true', help='perform the PUTs (default: dry-run)')
    ap.add_argument('--bulk', action='store_true', help='match against a cached catalog and PUT 10 per request')
    ap.add_argument('--catalog-cache', default=CATALOG_CACHE)
    ap.add_argument('--refresh-catalog', action='store_true', help='re-fetch the catalog cache')
    ap.add_argument('--verbose', action='store_true', help='bulk: print every row, not just skips/warnings')
    a = ap.parse_args()
    if a.bulk:
        return main_bulk(a)

    title_col, desc_col = COLS[a.columns]
    g = Guard(apply=a.apply, allow_product_seo=True)
    print(f'store {g.hash}  mode={"APPLY" if a.apply else "DRY-RUN"}  columns={a.columns}\n')

    rows = list(load_rows(a.csv, title_col, desc_col))
    if a.sku:
        rows = [r for r in rows if r['sku'] == a.sku]
    rows = [r for r in rows if r['row'] >= a.start]
    if a.limit:
        rows = rows[:a.limit]
    if not rows:
        sys.exit('no rows selected')
    print(f'rows {rows[0]["row"]}-{rows[-1]["row"]} ({len(rows)} data rows)\n')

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
    with open(PROGRESS, 'a', encoding='utf-8') as f:
        f.write(json.dumps({'at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
                            'mode': 'apply' if a.apply else 'dry-run', 'columns': a.columns,
                            'csv': os.path.basename(a.csv), 'first_row': rows[0]['row'],
                            'last_row': rows[-1]['row'], 'next_start': rows[-1]['row'] + 1,
                            **counts}) + '\n')
    print(f'next batch: --start {rows[-1]["row"] + 1}')


def main_bulk(a):
    title_col, desc_col = COLS[a.columns]
    mode = 'apply' if a.apply else 'dry-run'
    g = Guard(apply=a.apply, allow_product_seo=True)
    print(f'store {g.hash}  mode={mode.upper()}  columns={a.columns}  BULK\n')
    products = load_catalog(g, a.catalog_cache, a.refresh_catalog)
    index = build_index(products)

    rows = list(load_rows(a.csv, title_col, desc_col))
    if a.sku:
        rows = [r for r in rows if r['sku'] == a.sku]
    rows = [r for r in rows if r['row'] >= a.start]
    if a.limit:
        rows = rows[:a.limit]
    if not rows:
        sys.exit('no rows selected')
    print(f'rows {rows[0]["row"]}-{rows[-1]["row"]} ({len(rows)} data rows)\n', flush=True)

    counts = {'changed': 0, 'unchanged': 0, 'skipped': 0, 'errors': 0, 'hidden': 0, 'long': 0}
    skip_reasons: dict[str, int] = {}
    pending: list = []
    errors: list = []
    for n, r in enumerate(rows, 1):
        prod, how = find_product_local(index, r)
        head = f'row {r["row"]}  sku={r["sku"]!r}  {r["path"]}'
        reason = None
        if prod is None:
            reason = f'match={how}'
        elif not r['title'] or not r['desc']:
            reason = 'empty title or description in sheet'
        if reason:
            print(f'SKIP  {head}  ({reason})')
            counts['skipped'] += 1
            skip_reasons[reason] = skip_reasons.get(reason, 0) + 1
            record_skip(r, reason, mode)
            continue
        if len(r['title']) > 60 or len(r['desc']) > 175:
            counts['long'] += 1
            if a.verbose:
                print(f'WARN  {head}: title {len(r["title"])} / description {len(r["desc"])} chars')
        if not prod['is_visible']:
            counts['hidden'] += 1
        item = {'id': prod['id']}
        if prod['page_title'] != r['title']:
            item['page_title'] = r['title']
        if prod['meta_description'] != r['desc']:
            item['meta_description'] = r['desc']
        if len(item) == 1:
            counts['unchanged'] += 1
            if a.verbose:
                print(f'SAME  {head}  #{prod["id"]}')
            continue
        if a.verbose:
            print(f'EDIT  {head}  #{prod["id"]} (match={how}, visible={prod["is_visible"]})')
        if a.apply:
            pending.append((item, prod))
            if len(pending) >= BATCH:
                flush(g, pending, counts, errors)
        else:
            counts['changed'] += 1
        if n % 500 == 0:
            print(f'  ... {n}/{len(rows)} rows  {counts}', flush=True)
    flush(g, pending, counts, errors)

    if a.apply:
        # keep the cache in step with what was written so a re-run reports SAME
        with open(a.catalog_cache, 'w', encoding='utf-8') as f:
            json.dump({'at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
                       'products': products}, f)
    print()
    print(counts)
    if skip_reasons:
        print('skip reasons:', skip_reasons)
    if errors:
        print('errors:', errors[:20])
    with open(PROGRESS, 'a', encoding='utf-8') as f:
        f.write(json.dumps({'at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
                            'mode': mode, 'columns': a.columns, 'bulk': True,
                            'csv': os.path.basename(a.csv), 'first_row': rows[0]['row'],
                            'last_row': rows[-1]['row'], 'next_start': rows[-1]['row'] + 1,
                            **counts, 'skip_reasons': skip_reasons}) + '\n')
    print(f'next batch: --start {rows[-1]["row"] + 1}')


if __name__ == '__main__':
    main()
