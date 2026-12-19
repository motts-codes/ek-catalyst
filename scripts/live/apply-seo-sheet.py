#!/usr/bin/env python3
"""
Apply the SEO team's "Change required" rows (Meta Title + Meta Description tabs of the audit
sheet, 19 Dec 2026) to the live store's Catalyst channel.

Inputs are the two tabs exported as Sheets-API JSON ({"values": [[...], ...]}): header row, then
rows with the Catalyst URL in col H, Action in col N (titles) / col M (descriptions) and the new
copy in col O (titles) / col N (descriptions).

Where each URL's meta lives:
  * BC category (tree 3)           -> page_title / meta_description on the category
  * collection program URL         -> seo.title_<program> / seo.description_<program> metafields
    /cabinets/(assembled|rta)-cabinets/<slug>  on the tree-3 collection category
  * BC brand (/<brand-slug>)       -> page_title / meta_description on the brand (STORE-WIDE:
    shared with the Stencil channel; needs --brands to opt in)
  * code pages                     -> printed as TODO for a code edit (lib/seo/page-meta.ts or the
    page's codePageMeta); the script never edits code.

Titles are written verbatim: since 19 Dec 2026 the storefront uses an authored page title as-is
(no " - Express Kitchens" template), so the sheet's title is the final <title>. Two sheet typos are
corrected in TYPO_FIXES. Dry run by default; --apply writes.
  python3 scripts/live/apply-seo-sheet.py --titles t.json --descs d.json
  python3 scripts/live/apply-seo-sheet.py --titles t.json --descs d.json --apply [--brands]
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

CABINETS_PARENT = 804
PAGE_META_CODE = {'/brands', '/building-materials'}  # lib/seo/page-meta.ts, title verbatim
CODE_PAGE_META = {  # codePageMeta(...) in the page file, template suffix applies
    '/countertops/get-a-quote', '/siding', '/offers-countertop-pricing', '/offers-free-appliance',
    '/cabinets', '/cabinets/assembled-cabinets', '/cabinets/rta-cabinets',
}
PROGRAM_RE = re.compile(r'^/cabinets/(assembled|rta)-cabinets/([a-z0-9-]+)$')


# Sheet typos corrected on write (agreed 19 Dec 2026).
TYPO_FIXES = {
    'Shot Single Bowl Kitchen Sinks | Express Kitchens': 'Shop Single Bowl Kitchen Sinks | Express Kitchens',
    'Affordable Prefab Kitchen Countertops | Great Prices Deals': 'Affordable Prefab Kitchen Countertops | Great Prices & Deals',
}


def strip_suffix(title: str) -> str:
    # Kept as the single hook for title normalisation: verbatim, typo-fixed.
    return TYPO_FIXES.get(title.strip(), title.strip())


def rows(path: str, action_col: int, value_col: int, kind: str):
    values = json.load(open(path))['values'][1:]
    out = {}
    for r in values:
        if len(r) <= value_col:
            continue
        if r[action_col].strip() != 'Change required':
            continue
        url = r[7].strip().rstrip('/') or '/'
        text = r[value_col].strip()
        if not text:
            print(f'  !! {kind}: empty new value for {url}, skipped')
            continue
        out[url] = (r[1].strip(), text)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--titles', required=True)
    ap.add_argument('--descs', required=True)
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--brands', action='store_true', help='also write brand page_title/meta_description (store-wide)')
    ap.add_argument('--markdown', help='write the review table here')
    a = ap.parse_args()

    titles = rows(a.titles, 13, 14, 'title')
    descs = rows(a.descs, 12, 13, 'description')
    urls = sorted(set(titles) | set(descs))
    print(f'{len(titles)} title rows, {len(descs)} description rows, {len(urls)} URLs')

    g = Guard(apply=a.apply, allow_brand_seo=a.brands)
    cats = g.get_all('/v3/catalog/trees/categories?tree_id:in=3&include_fields=name,url,page_title,meta_description,parent_id')
    cat_by_url = {c['url']['path'].rstrip('/'): c for c in cats}
    collections = {c['url']['path'].rstrip('/').rsplit('/', 1)[-1]: c for c in cats if c['parent_id'] == CABINETS_PARENT}
    brands = g.get_all('/v3/catalog/brands?include_fields=name,custom_url,page_title,meta_description')
    brand_by_url = {b['custom_url']['url'].rstrip('/'): b for b in brands}

    table = []  # (url, kind, field, current, new, status)
    code_todo = []
    cat_writes = {}  # id -> body
    mf_writes = []  # (category_id, key, value, current)
    brand_writes = {}
    unresolved = []

    for url in urls:
        page_type, new_title = titles.get(url, ('', None))
        page_type2, new_desc = descs.get(url, ('', None))
        page_type = page_type or page_type2

        if url in PAGE_META_CODE or url in CODE_PAGE_META:
            verbatim = url in PAGE_META_CODE
            t = strip_suffix(new_title) if new_title else None
            code_todo.append((url, 'page-meta.ts' if verbatim else 'codePageMeta', t, new_desc))
            if t:
                table.append((url, 'code', 'title', '', t, 'TODO code'))
            if new_desc:
                table.append((url, 'code', 'description', '', new_desc, 'TODO code'))
            continue

        m = PROGRAM_RE.match(url)
        if m:
            program, slug = m.groups()
            c = collections.get(slug)
            if not c:
                unresolved.append((url, 'no tree-3 collection with that slug'))
                continue
            mfs = g.get(f"/v3/catalog/categories/{c['category_id']}/metafields?namespace=seo&limit=250")['data']
            cur = {x['key']: x for x in mfs}
            if new_title:
                t = strip_suffix(new_title)
                k = f'title_{program}'
                mf_writes.append((c['category_id'], k, t, cur.get(k)))
                table.append((url, 'collection', k, (cur.get(k) or {}).get('value', ''), t, 'metafield'))
            if new_desc:
                k = f'description_{program}'
                mf_writes.append((c['category_id'], k, new_desc, cur.get(k)))
                table.append((url, 'collection', k, (cur.get(k) or {}).get('value', ''), new_desc, 'metafield'))
            continue

        c = cat_by_url.get(url)
        if c:
            body = cat_writes.setdefault(c['category_id'], {})
            if new_title:
                body['page_title'] = strip_suffix(new_title)
                table.append((url, 'category', 'page_title', c['page_title'], body['page_title'], 'category'))
            if new_desc:
                body['meta_description'] = new_desc
                table.append((url, 'category', 'meta_description', c['meta_description'], new_desc, 'category'))
            continue

        b = brand_by_url.get(url)
        if b or page_type == 'Brand page':
            if not b:
                unresolved.append((url, 'brand page: no brand with that URL'))
                continue
            body = brand_writes.setdefault(b['id'], {})
            st = 'brand' if a.brands else 'brand (held: needs --brands)'
            if new_title:
                body['page_title'] = strip_suffix(new_title)
                table.append((url, 'brand', 'page_title', b['page_title'], body['page_title'], st))
            if new_desc:
                body['meta_description'] = new_desc
                table.append((url, 'brand', 'meta_description', b['meta_description'], new_desc, st))
            continue

        unresolved.append((url, f'{page_type or "?"}: not a tree-3 category, brand or known code page'))

    # ---- report
    from collections import Counter
    print('\nby destination:', dict(Counter(r[5] for r in table)))
    same = [r for r in table if (r[3] or '').strip() == (r[4] or '').strip()]
    print(f'{len(same)} rows already equal (skipped on apply)')
    if unresolved:
        print('\nUNRESOLVED:')
        for u, why in unresolved:
            print(f'  {u}: {why}')
    print('\nCODE EDITS (manual):')
    for url, where, t, d in code_todo:
        print(f'  {url} [{where}]')
        if t:
            print(f'     title: {t}')
        if d:
            print(f'     description: {d}')

    if a.markdown:
        with open(a.markdown, 'w') as f:
            f.write('| URL | Field | Current | New | Where |\n|---|---|---|---|---|\n')
            for url, kind, field, cur, new, st in table:
                esc = lambda s: (s or '').replace('|', '\\|')
                f.write(f'| {url} | {field} | {esc(cur)} | {esc(new)} | {st} |\n')
        print(f'\nreview table: {a.markdown}')

    # ---- writes
    n = 0
    for cid, body in cat_writes.items():
        c = next(x for x in cats if x['category_id'] == cid)
        body = {k: v for k, v in body.items() if (c.get(k) or '').strip() != v.strip()}
        if body:
            # Tree-scoped batch endpoint (the guard checks every category_id is in tree 3).
            g.write('PUT', '/v3/catalog/trees/categories', [{'category_id': cid, **body}])
            n += 1
    for cid, key, value, cur in mf_writes:
        if cur and cur['value'].strip() == value.strip():
            continue
        if cur:
            g.write('PUT', f"/v3/catalog/categories/{cid}/metafields/{cur['id']}", {'value': value})
        else:
            g.write('POST', f'/v3/catalog/categories/{cid}/metafields',
                    {'namespace': 'seo', 'key': key, 'value': value, 'permission_set': 'write_and_sf_access'})
        n += 1
    if a.brands:
        for bid, body in brand_writes.items():
            b = next(x for x in brands if x['id'] == bid)
            body = {k: v for k, v in body.items() if (b.get(k) or '').strip() != v.strip()}
            if body:
                g.write('PUT', f'/v3/catalog/brands/{bid}', body)
                n += 1
    elif brand_writes:
        print(f'\n{len(brand_writes)} brands HELD (store-wide fields; rerun with --brands once approved)')
    print(f"\n{'APPLIED' if a.apply else 'DRY RUN'}: {n} BC writes")


if __name__ == '__main__':
    main()
