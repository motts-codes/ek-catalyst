#!/usr/bin/env python3
"""Copy the Stencil site's own 301 redirects (site 1000, ~13k rows) to the Catalyst site (1012),
translating targets so they land on the new storefront.

  product / post / brand         -> same entity target (entity ids are store-wide)
  page                           -> the page's URL (web pages belong to the Stencil channel, so an entity
                                    target would 404 here), then treated like a url target
  category                       -> the tree-1 category's new URL from docs/redirects/category-redirects.csv
                                    ("redirect" and "unchanged" rows; "review" rows held unless --include-review;
                                    ids not in the map are skipped)
  url                            -> followed through the Stencil map itself (chains, up to 6 hops) and the
                                    category map, so the final target is a path on the new site; absolute URLs
                                    outside expresskitchens.com are skipped. --check-destinations HEADs every
                                    distinct url target on the production alias and holds the ones that 404.

Paths already redirected on the Catalyst site (the go-live map) are left alone. Dry run by default.
Source: scripts/live/backups/stencil-redirects-<date>.json (--refresh pulls site 1000 again, read-only).

  python3 scripts/live/copy-stencil-redirects.py                  # dry run, summary + skips
  python3 scripts/live/copy-stencil-redirects.py --only /a/,/b/   # probe a few
  python3 scripts/live/copy-stencil-redirects.py --apply
"""
import argparse
import collections
import csv
import glob
import json
import os
import sys
import concurrent.futures
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'lib'))
from bc_guard import CATALYST_SITE_ID, Guard  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
CATEGORY_CSV = os.path.join(ROOT, 'docs', 'redirects', 'category-redirects.csv')
BACKUPS = os.path.join(os.path.dirname(__file__), 'backups')
STENCIL_SITE_ID = 1000
CHECK_HOST = 'https://expresskitchens.vercel.app'
# Final-target overrides for old Stencil destinations that have no page of their own on the new
# site (checked on the production alias, 16 Dec 2026). Keys are normalised paths.
OVERRIDES = {
    '/bristol-showroom': '/showrooms/bristol',
    '/orange-showroom': '/showrooms/orange',
    '/brooklyn-showroom': '/showrooms',  # no Brooklyn page on the new site; the Stencil row loops on itself
    '/inspiration-gallery': '/inspiration',
    '/commercial': '/pro',
    '/trade-windows': '/windows',
    '/ships-next-day': '/quick-ship-cabinets',
    '/measure-kitchen': '/mykitchen',
}
PREFIX_OVERRIDES = {
    '/rta-kitchen-cabinets/': '/cabinets/rta-cabinets',  # discontinued RTA lines (Clermont, Copenhagen, Naples)
}
MAX_HOPS = 6
EK_HOSTS = {'expresskitchens.com', 'www.expresskitchens.com', 'store-dsdbflh9ev.mybigcommerce.com',
            'store-dsdbflh9ev-1.mybigcommerce.com'}


def norm(path: str) -> str:
    path = path.split('?')[0].split('#')[0]
    return (path.rstrip('/') or '/').lower()


def load_category_map(include_review: bool):
    by_id, by_old = {}, {}
    with open(CATEGORY_CSV) as f:
        for r in csv.DictReader(f):
            if r['status'] == 'review' and not include_review:
                continue
            if not r['live_id'] or not r['new_url']:
                continue
            by_id[int(r['live_id'])] = r['new_url']
            by_old[norm(r['old_url'])] = r['new_url']
    return by_id, by_old


def load_source(guard: Guard, refresh: bool) -> list[dict]:
    files = sorted(glob.glob(os.path.join(BACKUPS, 'stencil-redirects-*.json')))
    if refresh or not files:
        rows = guard.get_all(f'/v3/storefront/redirects?site_id={STENCIL_SITE_ID}')
        out = os.path.join(BACKUPS, f'stencil-redirects-{__import__("datetime").date.today():%Y%m%d}.json')
        os.makedirs(BACKUPS, exist_ok=True)
        json.dump(rows, open(out, 'w'))
        print(f'pulled {len(rows)} Stencil redirects -> {out}')
        return rows
    rows = json.load(open(files[-1]))
    print(f'source: {files[-1]} ({len(rows)} Stencil redirects)')
    return rows


def as_path(u: str) -> str | None:
    """Absolute EK URL or site path -> path; None for anything else (external, odd)."""
    p = urllib.parse.urlparse(u)
    if p.scheme:
        if p.netloc.lower() not in EK_HOSTS:
            return None
        u = p.path or '/'
    if not u.startswith('/') or u.startswith('//'):
        return None
    return u


class Translator:
    def __init__(self, source: list[dict], cat_by_id: dict, cat_by_old: dict, page_urls: dict, live: dict):
        self.cat_by_id, self.cat_by_old, self.page_urls, self.live = cat_by_id, cat_by_old, page_urls, live
        self.stencil = {norm(r['from_path']): r['to'] for r in source}

    def entity(self, to: dict) -> tuple[dict | None, str]:
        t = to['type']
        if t in ('product', 'post', 'brand'):
            if int(to['entity_id']) not in self.live[t]:
                return None, f'{t} no longer exists'
            return {'type': t, 'entity_id': int(to['entity_id'])}, t
        if t == 'category':
            new = self.cat_by_id.get(int(to['entity_id']))
            return ({'type': 'url', 'url': new}, 'category->url') if new else (None, 'category not in map')
        if t == 'page':
            u = self.page_urls.get(int(to['entity_id']))
            return self.url(u, 'page->url') if u else (None, 'page not found')
        if t == 'url':
            return self.url(to.get('url', ''), 'url')
        return None, f'unknown type {t}'

    def url(self, u: str, label: str) -> tuple[dict | None, str]:
        # Follow the Stencil map's own chains, then the category map, so the target is a path
        # that exists on the new site rather than another old URL.
        for _ in range(MAX_HOPS):
            path = as_path(u)
            if path is None:
                return None, 'external url'
            key = norm(path)
            if key in OVERRIDES:
                return {'type': 'url', 'url': OVERRIDES[key]}, label + ' via override'
            for prefix, dest in PREFIX_OVERRIDES.items():
                if key.startswith(prefix):
                    return {'type': 'url', 'url': dest}, label + ' via override'
            flat = self.cat_by_old.get(key)
            if flat:
                return {'type': 'url', 'url': flat}, label + ' via category map'
            nxt = self.stencil.get(norm(path))
            if nxt is None:
                return {'type': 'url', 'url': path.rstrip('/') or '/'}, label
            if nxt['type'] != 'url':
                res, why = self.entity(nxt)
                return res, label + ' -> ' + why
            u = nxt['url']
        return None, 'redirect loop'


def check_destinations(plan: list[dict]) -> set[str]:
    def probe(path: str) -> tuple[str, int]:
        req = urllib.request.Request(CHECK_HOST + path, method='HEAD', headers={'User-Agent': 'ek-redirect-check'})
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return path, r.status
        except urllib.error.HTTPError as e:
            return path, e.code
        except Exception:  # noqa: BLE001
            return path, 0

    targets = sorted({p['to']['url'].split('?')[0] for p in plan if p['to']['type'] == 'url'})
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        results = dict(ex.map(probe, targets))
    bad = {p for p, c in results.items() if c != 200}
    print(f'destinations: {len(targets)} url targets checked on {CHECK_HOST}, {len(bad)} do not answer 200')
    for p in sorted(bad):
        print(f'  NOT OK {results[p]:>3}  {p}')
    return bad


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--refresh', action='store_true', help='re-pull the Stencil redirects (read-only)')
    ap.add_argument('--include-review', action='store_true')
    ap.add_argument('--only', help='comma-separated from paths (probe)')
    ap.add_argument('--show-skips', action='store_true')
    ap.add_argument('--check-destinations', action='store_true', help='HEAD every url target on the production alias; hold the ones that fail')
    args = ap.parse_args()

    guard = Guard(apply=args.apply, allow_redirects=True)
    source = load_source(guard, args.refresh)
    cat_by_id, cat_by_old = load_category_map(args.include_review)
    page_ids = sorted({int(r['to']['entity_id']) for r in source if r['to']['type'] == 'page'})
    page_urls = {}
    if page_ids:
        for pg in guard.get(f'/v3/content/pages?id:in={",".join(map(str, page_ids))}&limit=250')['data']:
            page_urls[int(pg['id'])] = pg.get('url') or ''
    # BigCommerce refuses an entity target that no longer exists (422 on the whole batch), so
    # check products, posts and brands against the live store first (read-only).
    ids_cache = os.path.join(BACKUPS, f'live-entity-ids-{__import__("datetime").date.today():%Y%m%d}.json')
    if os.path.exists(ids_cache) and not args.refresh:
        cached = json.load(open(ids_cache))
        live_products, live_posts, live_brands = (set(cached['products']), set(cached['posts']), set(cached['brands']))
    else:
        live_products = {int(x['id']) for x in guard.get_all('/v3/catalog/products?include_fields=id')}
        live_posts = {int(x['id']) for x in guard.get('/v2/blog/posts?limit=250')}  # v2 answers with a bare list
        live_brands = {int(x['id']) for x in guard.get_all('/v3/catalog/brands?include_fields=id')}
        json.dump({'products': sorted(live_products), 'posts': sorted(live_posts), 'brands': sorted(live_brands)},
                  open(ids_cache, 'w'))
    print(f'live entities: {len(live_products)} products, {len(live_posts)} posts, {len(live_brands)} brands')
    tr = Translator(source, cat_by_id, cat_by_old, page_urls, {'product': live_products, 'post': live_posts, 'brand': live_brands})
    existing = guard.get_all(f'/v3/storefront/redirects?site_id={CATALYST_SITE_ID}')
    taken = {norm(e['from_path']) for e in existing}
    print(f'Catalyst site {CATALYST_SITE_ID}: {len(existing)} redirects now')

    plan, outcomes, skips = [], collections.Counter(), []
    seen = set()
    for r in source:
        fp = r['from_path']
        if args.only and fp not in set(args.only.split(',')):
            continue
        key = norm(fp)
        if key in taken:
            outcomes['already on Catalyst site'] += 1
            continue
        if key in seen:
            outcomes['duplicate from_path (slash variant)'] += 1
            continue
        to, why = tr.entity(r['to'])
        if to is None:
            outcomes[f'skip: {why}'] += 1
            skips.append((fp, r['to'], why))
            continue
        if to['type'] == 'url' and norm(to['url']) == key:
            outcomes['skip: redirects to itself after translation'] += 1
            continue
        seen.add(key)
        outcomes[why] += 1
        plan.append({'site_id': CATALYST_SITE_ID, 'from_path': fp, 'to': to})

    if args.check_destinations:
        bad = check_destinations(plan)
        held = [p for p in plan if p['to']['type'] == 'url' and p['to']['url'].split('?')[0] in bad]
        plan = [p for p in plan if p not in held]
        outcomes['held: destination not 200'] = len(held)
        for p in held[:60]:
            print(f'  HELD {p["from_path"]} -> {p["to"]["url"]}')
    print('outcomes:')
    for k, v in outcomes.most_common():
        print(f'  {v:6d}  {k}')
    print(f'to write: {len(plan)}')
    if args.show_skips:
        for fp, to, why in skips[:80]:
            print(f'  SKIP {why:28s} {fp} -> {to}')
    if args.only:
        for p in plan:
            print('  ', p)

    failed = []
    for i in range(0, len(plan), 50):
        batch = plan[i:i + 50]
        try:
            guard.write('PUT', '/v3/storefront/redirects', batch)
        except RuntimeError as e:
            if 'HTTP 422' not in str(e):
                raise
            # One bad row fails the whole batch: retry row by row and keep the failures.
            for item in batch:
                try:
                    guard.write('PUT', '/v3/storefront/redirects', [item])
                except RuntimeError as e2:
                    failed.append((item, str(e2)[-160:]))
        if args.apply and (i // 50) % 20 == 0:
            print(f'  ... {i + len(batch)}/{len(plan)}')
    if failed:
        print(f'{len(failed)} rows refused by BigCommerce:')
        for item, err in failed[:40]:
            print(f'  {item["from_path"]} -> {item["to"]}  {err}')
    if args.apply:
        after = guard.get_all(f'/v3/storefront/redirects?site_id={CATALYST_SITE_ID}')
        print(f'done: {len(after)} redirects on the Catalyst site')


if __name__ == '__main__':
    main()
