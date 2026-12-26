#!/usr/bin/env python3
"""
Apply tab 1 ("Meta Tags All category subcategory") of the SEO team's "Final version - Meta tags"
sheet (26 Dec 2026) to the live store's Catalyst channel, and produce the per-row status that goes
back into the sheet's "identiti update" column.

Inputs (scratch files made from the Sheets API):
  rows.json     the tab's rows A..H as a list of lists (row 0 = header)
  resolve.json  {row_index: {url, final, code}} — every sheet URL (legacy URLs included) and every
                collection URL derived from the cabinet name, resolved against the live site.

Where each row's meta lives (same rules as apply-seo-sheet.py):
  * cabinet collection rows (URL column holds the program name, not a URL) ->
    seo.title_<program> / seo.description_<program> / seo.h1_<program> metafields on the tree-3
    collection category (h1 = the collection page heading since 26 Dec 2026),
    page /cabinets/(assembled|rta)-cabinets/<slug>
  * BC category (tree 3) -> page_title / meta_description (+ seo.h1 when the sheet has an H1)
  * code pages (/cabinets and the two program listings) -> printed as TODO for a code edit

Rows that cannot be applied are reported as issues (and not written): a collection not sold in
that program (its URL redirects to the other program), a discontinued collection, a legacy URL
that redirects to a page another row already covers. Titles are written verbatim (two sheet typos
corrected). Dry run by default; --apply writes.
  python3 scripts/live/apply-meta-tab1.py --rows rows.json --resolve resolve.json [--apply] --status out.json
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

SITE = 'https://expresskitchens.com'
CABINETS_PARENT = 804
CODE_PAGES = {'/cabinets', '/cabinets/assembled-cabinets', '/cabinets/rta-cabinets'}
PROGRAM_RE = re.compile(r'^/cabinets/(assembled|rta)-cabinets/([a-z0-9-]+)$')
# Collections EK discontinued (never in visitor copy); their rows are held even if a page answers.
DISCONTINUED = {'barcelona', 'brunswick', 'rochelle'}
TYPO_FIXES = {
    'Shot Single Bowl Kitchen Sinks | Express Kitchens': 'Shop Single Bowl Kitchen Sinks | Express Kitchens',
    'Affordable Prefab Kitchen Countertops | Great Prices Deals': 'Affordable Prefab Kitchen Countertops | Great Prices & Deals',
}
# When several sheet rows land on one live page, the row that owns the page. Everything else that
# resolves there is reported as a duplicate. Default: the first row in sheet order wins.
PAGE_OWNER = {'/sinks-faucets/accessories': 'Accessories'}


def path_of(url: str) -> str:
    return url.replace(SITE, '').rstrip('/') or '/'


def fix_title(t: str):
    t = t.strip()
    return TYPO_FIXES.get(t, t), t in TYPO_FIXES


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--rows', required=True)
    ap.add_argument('--resolve', required=True)
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--status', help='write per-row status JSON here')
    a = ap.parse_args()

    rows = json.load(open(a.rows))
    resolve = {int(k): v for k, v in json.load(open(a.resolve)).items()}

    g = Guard(apply=a.apply)
    cats = g.get_all('/v3/catalog/trees/categories?tree_id:in=3&include_fields=name,url,page_title,meta_description,parent_id')
    cat_by_path = {c['url']['path'].rstrip('/'): c for c in cats}
    collections = {c['url']['path'].rstrip('/').rsplit('/', 1)[-1]: c for c in cats if c['parent_id'] == CABINETS_PARENT}

    status = {}   # row index -> {'ok': bool, 'note': str, 'url': derived url or ''}
    owners = {}   # final path -> row index that owns it
    writes = []   # callables, run after the plan is complete
    code_todo = []

    # Pass 1: decide who owns each live page.
    for i, r in resolve.items():
        if r['code'] != 200:
            continue
        final = path_of(r['final'])
        name = (rows[i] + [''] * 8)[2] or rows[i][1] or rows[i][0]
        if final not in owners or PAGE_OWNER.get(final) == name:
            owners[final] = i

    # Pass 2: plan each row.
    for i, r in resolve.items():
        row = rows[i] + [''] * 8
        name = row[2] or row[1] or row[0]
        title, fixed = fix_title(row[4])
        desc = row[5].strip()
        h1 = row[6].strip()
        derived = '' if row[3].startswith('http') else r['url']
        final = path_of(r['final'])
        wanted = path_of(r['url'])

        if r['code'] != 200:
            status[i] = {'ok': False, 'url': derived, 'note': f'Issue: {wanted} returns {r["code"]} on the site, nothing to update'}
            continue

        m = PROGRAM_RE.match(wanted)
        if m:
            program, slug = m.groups()
            if slug in DISCONTINUED:
                status[i] = {'ok': False, 'url': derived, 'note': 'Issue: discontinued collection (per EK), not updated'}
                continue
            if final != wanted:
                # Sold in the other program only: no page, no URL in the sheet (Arun, 26 Dec 2026).
                label = 'RTA' if program == 'rta' else 'assembled'
                status[i] = {'ok': False, 'url': '',
                             'note': f'Issue: this collection has no {label} version on the site (sold {"assembled" if program == "rta" else "RTA"} only), no page to update'}
                continue
            c = collections.get(slug)
            if not c:
                status[i] = {'ok': False, 'url': derived, 'note': f'Issue: no live collection with slug {slug}'}
                continue
            mfs = g.get(f"/v3/catalog/categories/{c['category_id']}/metafields?namespace=seo&limit=250")['data']
            cur = {x['key']: x for x in mfs}
            changed = []
            for key, value in ((f'title_{program}', title), (f'description_{program}', desc), (f'h1_{program}', h1)):
                if not value:
                    continue
                existing = cur.get(key)
                if existing and existing['value'].strip() == value:
                    continue
                changed.append(key.split('_')[0])
                if existing:
                    writes.append(('PUT', f"/v3/catalog/categories/{c['category_id']}/metafields/{existing['id']}", {'value': value}))
                else:
                    writes.append(('POST', f"/v3/catalog/categories/{c['category_id']}/metafields",
                                   {'namespace': 'seo', 'key': key, 'value': value, 'permission_set': 'write_and_sf_access'}))
            note = 'Completed' + (f' ({", ".join(changed)} updated)' if changed else ' (already live)')
            status[i] = {'ok': True, 'url': derived, 'note': note}
            continue

        if owners.get(final) != i:
            owner = rows[owners[final]]
            oname = (owner + [''] * 8)[2] or owner[1] or owner[0]
            status[i] = {'ok': False, 'url': derived,
                         'note': f'Issue: no page of its own, {wanted} redirects to {final} which the "{oname}" row covers; not updated'}
            continue

        if final in CODE_PAGES:
            code_todo.append((final, title, desc, h1))
            status[i] = {'ok': True, 'url': derived, 'note': 'Completed (code page, deployed with the site)'}
            continue

        c = cat_by_path.get(final)
        if not c:
            status[i] = {'ok': False, 'url': derived, 'note': f'Issue: {final} is not a catalog category on the Catalyst channel'}
            continue
        body = {}
        if title and (c.get('page_title') or '').strip() != title:
            body['page_title'] = title
        if desc and (c.get('meta_description') or '').strip() != desc:
            body['meta_description'] = desc
        if body:
            writes.append(('PUT', '/v3/catalog/trees/categories', [{'category_id': c['category_id'], **body}]))
        changed = [k.replace('page_', '').replace('meta_', '') for k in body]
        if h1:
            mfs = g.get(f"/v3/catalog/categories/{c['category_id']}/metafields?namespace=seo&limit=250")['data']
            existing = next((x for x in mfs if x['key'] == 'h1'), None)
            if not existing or existing['value'].strip() != h1:
                changed.append('h1')
                if existing:
                    writes.append(('PUT', f"/v3/catalog/categories/{c['category_id']}/metafields/{existing['id']}", {'value': h1}))
                else:
                    writes.append(('POST', f"/v3/catalog/categories/{c['category_id']}/metafields",
                                   {'namespace': 'seo', 'key': 'h1', 'value': h1, 'permission_set': 'write_and_sf_access'}))
        note = 'Completed' + (f' ({", ".join(changed)} updated)' if changed else ' (already live)')
        if fixed:
            note += '. Typo fixed on write'
        if wanted != final:
            note += f'. Applied to {SITE}{final} (sheet URL redirects there)'
        status[i] = {'ok': True, 'url': derived, 'note': note}

    # ---- report
    ok = sum(1 for s in status.values() if s['ok'])
    print(f'{len(status)} rows: {ok} completed, {len(status) - ok} issues; {len(writes)} BC writes planned')
    for i in sorted(status):
        s = status[i]
        row = rows[i] + [''] * 8
        print(f"  {'OK ' if s['ok'] else 'ISS'} {i:3} {(row[2] or row[1] or row[0])[:26]:26} {s['note']}")
    if code_todo:
        print('\nCODE EDITS (manual):')
        for final, t, d, h in code_todo:
            print(f'  {final}\n     title: {t}\n     description: {d}\n     h1: {h}')
    if a.status:
        json.dump(status, open(a.status, 'w'), indent=1)

    for method, path, body in writes:
        g.write(method, path, body)
    print(f"\n{'APPLIED' if a.apply else 'DRY RUN'}: {len(writes)} BC writes")


if __name__ == '__main__':
    main()
