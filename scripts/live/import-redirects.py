#!/usr/bin/env python3
"""Import the go-live 301 map into the Catalyst channel's BigCommerce site (site 1012 only).

Sources (docs/redirects/):
  category-redirects.csv  rows with status "redirect" (status "review" only with --include-review)
  other-redirects.csv     the one-off rows from the SEO crawl

Dry run by default: prints the plan and, with --check-destinations, GETs every destination on the
Catalyst production alias to prove it answers 200. --apply writes PUT /v3/storefront/redirects in
batches of 50 (guard: site 1012 only; the Stencil site is never written). Paths are registered
exactly as the live site has them (trailing slash kept) unless --strip-slash is given, and
--only lets a probe register a handful first.

Rollback: --delete-mine deletes every redirect on site 1012 (there were none before 16 Dec 2026).

  python3 scripts/live/import-redirects.py                         # dry run, plan only
  python3 scripts/live/import-redirects.py --check-destinations    # + destination 200 check
  python3 scripts/live/import-redirects.py --only /shop-all,/cabinets/assembled/ --apply
  python3 scripts/live/import-redirects.py --apply
"""
import argparse
import concurrent.futures
import csv
import os
import sys
import urllib.error
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'lib'))
from bc_guard import CATALYST_SITE_ID, CHANNEL_ID, Guard  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
CATEGORY_CSV = os.path.join(ROOT, 'docs', 'redirects', 'category-redirects.csv')
OTHER_CSV = os.path.join(ROOT, 'docs', 'redirects', 'other-redirects.csv')
CHECK_HOST = 'https://expresskitchens.vercel.app'  # production alias, no preview gate


def load_rows(include_review: bool) -> list[dict]:
    rows = []
    with open(CATEGORY_CSV) as f:
        for r in csv.DictReader(f):
            if r['status'] == 'redirect' or (include_review and r['status'] == 'review'):
                rows.append({'from': r['old_url'], 'to': r['new_url'], 'src': f'category:{r["status"]}',
                             'note': r['note']})
    with open(OTHER_CSV) as f:
        for r in csv.DictReader(f):
            rows.append({'from': r['old_url'], 'to': r['new_url'], 'src': 'other', 'note': r['note']})
    # Sanity: every destination must be a site path, and no from == to.
    bad = [r for r in rows if not r['to'].startswith('/') or r['to'].startswith('//') or r['from'] == r['to']]
    if bad:
        raise SystemExit(f'refusing: {len(bad)} rows have a bad destination: {bad[:3]}')
    # One row per path, slash-insensitive. The hand-written other-redirects.csv wins over the
    # generated category map when both name the same path (e.g. /shop-all -> /cabinets, not /).
    seen: dict[str, dict] = {}
    for r in rows:
        key = r['from'].rstrip('/') or '/'
        prev = seen.get(key)
        if prev and prev['to'] != r['to']:
            if r['src'] == 'other':
                r = dict(r, **{'from': prev['from']})
            else:
                continue
        seen[key] = r
    return list(seen.values())


def check_destinations(rows: list[dict]) -> int:
    def probe(path: str) -> tuple[str, int]:
        req = urllib.request.Request(CHECK_HOST + path, method='HEAD',
                                     headers={'User-Agent': 'ek-redirect-check'})
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return path, r.status
        except urllib.error.HTTPError as e:
            return path, e.code
        except Exception:  # noqa: BLE001
            return path, 0

    targets = sorted({r['to'].split('?')[0] for r in rows})
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        results = dict(ex.map(probe, targets))
    bad = {p: c for p, c in results.items() if c != 200}
    print(f'destinations: {len(targets)} checked on {CHECK_HOST}, {len(targets) - len(bad)} answer 200')
    for p, c in sorted(bad.items()):
        print(f'  NOT OK {c:>3}  {p}')
    return len(bad)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--apply', action='store_true', help='write to BigCommerce (default: dry run)')
    ap.add_argument('--include-review', action='store_true', help='also import the DECIDE rows')
    ap.add_argument('--check-destinations', action='store_true', help='HEAD every destination on the production alias')
    ap.add_argument('--strip-slash', action='store_true', help='register from_path without the trailing slash')
    ap.add_argument('--only', help='comma-separated from paths to limit the run to (probe)')
    ap.add_argument('--delete-mine', action='store_true', help='rollback: delete every redirect on the Catalyst site')
    args = ap.parse_args()

    guard = Guard(apply=args.apply, allow_redirects=True)
    site = guard.get(f'/v3/channels/{CHANNEL_ID}/site')['data']
    if int(site['id']) != CATALYST_SITE_ID:
        raise SystemExit(f'channel {CHANNEL_ID} site is {site["id"]}, expected {CATALYST_SITE_ID}')
    existing = guard.get_all(f'/v3/storefront/redirects?site_id={CATALYST_SITE_ID}')
    print(f'Catalyst site {CATALYST_SITE_ID} ({site["url"]}): {len(existing)} redirects now')

    if args.delete_mine:
        ids = [r['id'] for r in existing]
        for i in range(0, len(ids), 50):
            chunk = ','.join(str(x) for x in ids[i:i + 50])
            guard.write('DELETE', f'/v3/storefront/redirects?site_id={CATALYST_SITE_ID}&id:in={chunk}')
        print(f'{"deleted" if args.apply else "would delete"} {len(ids)} redirects')
        return

    rows = load_rows(args.include_review)
    if args.only:
        wanted = set(args.only.split(','))
        rows = [r for r in rows if r['from'] in wanted]
    if args.strip_slash:
        for r in rows:
            if r['from'] != '/' and r['from'].endswith('/'):
                r['from'] = r['from'][:-1]
    by_src = {}
    for r in rows:
        by_src[r['src']] = by_src.get(r['src'], 0) + 1
    print(f'plan: {len(rows)} redirects {by_src}')
    for r in rows:
        print(f'  {r["from"]:60s} -> {r["to"]}')

    if args.check_destinations and check_destinations(rows) and args.apply:
        raise SystemExit('refusing to apply while destinations fail')

    have = {r['from_path']: r for r in existing}
    payload = [{'site_id': CATALYST_SITE_ID, 'from_path': r['from'], 'to': {'type': 'url', 'url': r['to']}}
               for r in rows]
    unchanged = [p for p in payload if have.get(p['from_path'], {}).get('to', {}).get('url') == p['to']['url']]
    payload = [p for p in payload if p not in unchanged]
    print(f'{len(unchanged)} already in place, {len(payload)} to write')
    for i in range(0, len(payload), 50):
        guard.write('PUT', '/v3/storefront/redirects', payload[i:i + 50])
    if args.apply:
        after = guard.get_all(f'/v3/storefront/redirects?site_id={CATALYST_SITE_ID}')
        print(f'done: {len(after)} redirects on the Catalyst site')


if __name__ == '__main__':
    main()
