"""Write gate for the LIVE BigCommerce store (dsdbflh9ev).

Every live-store script imports this and never touches the token itself.
Rule (docs/LIVE-MIGRATION.md, memory "live-store-write-guard"): writes are allowed ONLY
inside the Catalyst channel's own tree (tree 3) and Catalyst channel assignments. Nothing the
Stencil storefront uses (tree 1 categories, existing product data, brands, settings) may change.

  from lib.bc_guard import Guard
  g = Guard(apply=False)          # dry-run unless apply=True
  g.get('/v3/catalog/trees')      # reads always pass
  g.write('POST', '/v3/catalog/trees/categories', [...])   # validated, printed, performed only on apply
"""
from __future__ import annotations

import datetime as _dt
import json
import os
import re
import sys
import time as _time
import urllib.error
import urllib.parse
import urllib.request

LIVE_STORE_HASH = 'dsdbflh9ev'
TREE_ID = 3
TREE_NAME = 'EK Catalyst Live'
CATALYST_SITE_ID = 1012  # site of the Catalyst channel; the Stencil channel's site is 1000 and is never written
CHANNEL_ID = 1908757
LOG_PATH = os.path.join(os.path.dirname(__file__), '..', 'live', 'write-log.jsonl')


class GuardRefused(Exception):
    pass


def _load_env(path: str) -> dict:
    env = {}
    with open(path) as f:
        for line in f:
            line = line.strip()
            if '=' in line and not line.startswith('#'):
                k, v = line.split('=', 1)
                env[k] = v.strip().strip('"').strip("'")
    return env


class Guard:
    def __init__(self, apply: bool = False, env_file: str = '.env.local',
                 allow_product_seo: bool = False, allow_program_field: bool = False,
                 allow_channel_facets: bool = False, allow_finish_values: set | None = None,
                 allow_featured: bool = False, allow_new_product: bool = False,
                 owned_products: set | None = None, allow_redirects: bool = False,
                 allow_availability_on: set | None = None, allow_pages: bool = False,
                 allow_channel_unassign_in: set | None = None, allow_brand_seo: bool = False):
        # allow_product_seo: opt-in for scripts/live/update-product-meta.py only. Product SEO
        # fields (page_title / meta_description) are store-wide, so this is the one sanctioned
        # edit of existing product data (Arun, 27 Nov 2026: SEO team's meta sheet).
        self.allow_product_seo = allow_product_seo
        # allow_brand_seo: opt-in for scripts/live/apply-seo-sheet.py only. Brand page_title /
        # meta_description are store-wide (shared with the Stencil channel); Arun approved the SEO
        # team's brand titles on 19 Dec 2026 with Stencil already retired to a holding host.
        self.allow_brand_seo = allow_brand_seo
        # allow_program_field: opt-in for scripts/live/set-cabinet-program.py only. Adds the
        # "Program" custom field (Assembled / RTA) to cabinet products; the Catalyst collection
        # pages filter on it. Additive: a POST of that one field, never an edit or delete of any
        # other field (Arun, 29 Nov 2026: go-live in 10 days, the field showing on the Stencil
        # PDP is accepted).
        self.allow_program_field = allow_program_field
        # allow_channel_facets: opt-in to replace the faceted-search filter list of the Catalyst
        # channel only (PUT /v3/settings/search/filters?channel_id=CHANNEL_ID).
        self.allow_channel_facets = allow_channel_facets
        # allow_finish_values: opt-in for scripts/live/set-cabinet-finish.py. Adds the
        # "Product Finish" custom field to per-finish cabinet products (Prism), value limited to
        # the names given (the cabinet colour master list), one POST per product, nothing else.
        self.allow_finish_values = set(allow_finish_values or ())
        # allow_featured: opt-in for scripts/live/set-featured.py only. Flips a product's
        # "Featured" checkbox (is_featured), which feeds the home page's Trending tab
        # (site.featuredProducts) and the Featured sort. Store-wide, like the SEO fields
        # (Arun, 30 Nov 2026: the top-sellers list, 2-3 per category).
        self.allow_featured = allow_featured
        # allow_new_product: opt-in for scripts/live/create-custom-door-product.py only. Lets a
        # script CREATE a product (categories inside tree 3 only) and then add images, modifiers
        # and custom fields to *that* product, drop the default Stencil channel (1) from it, and
        # edit it. Only ids created in this run (or passed as owned_products after the script has
        # checked they are tree-3-only) qualify; existing live products stay untouchable
        # (Arun, 9 Dec 2026: the custom slab door product).
        self.allow_new_product = allow_new_product
        self.owned_products: set[int] = set(int(i) for i in (owned_products or ()))
        # allow_redirects: opt-in for scripts/live/import-redirects.py only. 301 redirects are
        # per site, so writes are limited to the Catalyst channel's site (CATALYST_SITE_ID);
        # the Stencil site's 13k redirects are read, never written (Arun, 16 Dec 2026: go-live).
        self.allow_redirects = allow_redirects
        # allow_availability_on: opt-in for scripts/live/set-door-availability.py only. Lets a
        # product in this id set take {"availability": "available", "inventory_tracking": "none"}
        # and nothing else. Store-wide fields on existing products, sanctioned by Arun on 17 Dec
        # 2026 for the 12 KBP interior doors (docs/INTERIOR-DOORS.md), whose variant-level stock
        # sat at zero and blocked the cart on both sites.
        self.allow_availability_on = set(allow_availability_on or ())
        # allow_pages: opt-in for scripts/live/copy-web-pages.py only. Web pages (landing pages,
        # Pay Online) may be created, updated and deleted on the CATALYST channel only; a page on
        # the Stencil channel is never written (18 Dec 2026).
        self.allow_pages = allow_pages
        # allow_channel_unassign_in: opt-in for scripts/live/unassign-channel-products.py only.
        # Lets products that sit in one of these TREE-3 categories be taken OFF the Catalyst
        # channel (DELETE channel-assignments, channel 1908757 only). Nothing on the Stencil
        # channel or the products themselves changes; re-assigning restores them (19 Dec 2026).
        self.allow_channel_unassign_in = set(allow_channel_unassign_in or ())
        env = _load_env(env_file)
        self.hash = env.get('BIGCOMMERCE_STORE_HASH')
        if self.hash != LIVE_STORE_HASH:
            raise GuardRefused(f'{env_file} points at store {self.hash!r}, expected {LIVE_STORE_HASH!r}')
        if str(env.get('BIGCOMMERCE_CHANNEL_ID')) != str(CHANNEL_ID):
            raise GuardRefused(f'{env_file} channel is {env.get("BIGCOMMERCE_CHANNEL_ID")!r}, expected {CHANNEL_ID}')
        self._token = env['CATALYST_ACCESS_TOKEN']
        self.apply = apply
        self.base = f'https://api.bigcommerce.com/stores/{self.hash}'
        self.tree_ids: set[int] = set()
        self._preflight()

    # ---- transport -------------------------------------------------------------------------
    def _req(self, method: str, path: str, body=None):
        req = urllib.request.Request(
            self.base + path,
            data=json.dumps(body).encode() if body is not None else None,
            method=method,
            headers={'X-Auth-Token': self._token, 'Accept': 'application/json',
                     'Content-Type': 'application/json'},
        )
        for attempt in range(6):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    raw = r.read()
                    return json.loads(raw) if raw else {}
            except urllib.error.HTTPError as e:
                if e.code == 429 or (e.code >= 500 and attempt < 5):
                    # Rate limited (or transient upstream error): wait for the window to reset.
                    reset_ms = e.headers.get('X-Rate-Limit-Time-Reset-Ms')
                    wait = min(int(reset_ms) / 1000 if reset_ms else 2 ** attempt, 60)
                    print(f'  ... HTTP {e.code} on {method} {path}; waiting {wait:.1f}s', file=sys.stderr)
                    _time.sleep(wait + 0.5)
                    continue
                raise RuntimeError(f'{method} {path} -> HTTP {e.code}: {e.read()[:600].decode()}') from None
            except (urllib.error.URLError, TimeoutError) as e:
                if attempt < 5:
                    print(f'  ... {e} on {method} {path}; retrying', file=sys.stderr)
                    _time.sleep(2 ** attempt)
                    continue
                raise
        raise RuntimeError(f'{method} {path}: gave up after repeated HTTP 429/5xx')

    def get(self, path: str):
        return self._req('GET', path)

    def get_all(self, path: str, limit: int = 250):
        """Paginate a v3 list endpoint."""
        out, page = [], 1
        sep = '&' if '?' in path else '?'
        while True:
            d = self._req('GET', f'{path}{sep}limit={limit}&page={page}')
            out.extend(d.get('data', []))
            pg = d.get('meta', {}).get('pagination', {})
            if page >= pg.get('total_pages', 1):
                return out
            page += 1

    # ---- preflight ---------------------------------------------------------------------------
    def _preflight(self):
        trees = self.get('/v3/catalog/trees')['data']
        t = next((t for t in trees if t['id'] == TREE_ID), None)
        if not t or t['name'] != TREE_NAME or t['channels'] != [CHANNEL_ID]:
            raise GuardRefused(f'tree {TREE_ID} is not {TREE_NAME!r} on channel {CHANNEL_ID} only: {t}')
        self.refresh_tree_ids()

    def refresh_tree_ids(self):
        def walk(nodes):
            for n in nodes:
                self.tree_ids.add(int(n['id']))
                walk(n.get('children', []))
        walk(self.get(f'/v3/catalog/trees/{TREE_ID}/categories')['data'])

    # ---- validation --------------------------------------------------------------------------
    def _validate(self, method: str, path: str, body):
        p = urllib.parse.urlparse(path)
        route, qs = p.path, urllib.parse.parse_qs(p.query)

        if route == '/v3/catalog/trees/categories':
            if not isinstance(body, list) and method != 'DELETE':
                raise GuardRefused('trees/categories body must be a list')
            if method == 'POST':
                for c in body:
                    if int(c.get('tree_id', -1)) != TREE_ID:
                        raise GuardRefused(f'create outside tree {TREE_ID}: {c.get("name")}')
                    pid = int(c.get('parent_id', 0))
                    if pid != 0 and pid not in self.tree_ids:
                        raise GuardRefused(f'parent {pid} is not a tree-{TREE_ID} category ({c.get("name")})')
                return
            if method == 'PUT':
                for c in body:
                    cid = int(c['category_id'])
                    if cid not in self.tree_ids:
                        raise GuardRefused(f'update of category {cid} outside tree {TREE_ID}')
                    if 'tree_id' in c and int(c['tree_id']) != TREE_ID:
                        raise GuardRefused(f'category {cid}: tree_id change refused')
                    if 'parent_id' in c and int(c['parent_id']) not in self.tree_ids | {0}:
                        raise GuardRefused(f'category {cid}: parent outside tree {TREE_ID}')
                return
            if method == 'DELETE':
                ids = [int(x) for x in ','.join(qs.get('category_id:in', [])).split(',') if x]
                if not ids or any(i not in self.tree_ids for i in ids):
                    raise GuardRefused(f'delete must name only tree-{TREE_ID} ids, got {ids}')
                return

        m = re.fullmatch(r'/v3/catalog/brands/(\d+)', route)
        if m and method == 'PUT' and self.allow_brand_seo:
            if not isinstance(body, dict) or not body or not set(body) <= {'page_title', 'meta_description'}:
                raise GuardRefused(f'brand {m.group(1)}: only page_title / meta_description may change, got {body}')
            return

        m = re.fullmatch(r'/v3/catalog/categories/(\d+)/metafields(?:/(\d+))?', route)
        if m and method in ('POST', 'PUT', 'DELETE'):
            cid = int(m.group(1))
            if cid not in self.tree_ids:
                raise GuardRefused(f'metafield write on category {cid} outside tree {TREE_ID}')
            return

        m = re.fullmatch(r'/v3/catalog/products/(\d+)/custom-fields', route)
        if m and method == 'POST' and self.allow_finish_values:
            if not isinstance(body, dict) or set(body) != {'name', 'value'} or body['name'] != 'Product Finish' \
                    or body['value'] not in self.allow_finish_values:
                raise GuardRefused(f'product {m.group(1)}: only a Product Finish custom field with a master-list colour may be added, got {body}')
            return
        if m and method == 'POST' and self.allow_program_field:
            if not isinstance(body, dict) or set(body) != {'name', 'value'} or body['name'] != 'Program' \
                    or body['value'] not in ('Assembled', 'RTA'):
                raise GuardRefused(f'product {m.group(1)}: only a Program=Assembled|RTA custom field may be added, got {body}')
            return

        if route == '/v3/settings/search/filters' and method == 'PUT' and self.allow_channel_facets:
            if qs.get('channel_id') != [str(CHANNEL_ID)]:
                raise GuardRefused(f'facet settings may change only for channel {CHANNEL_ID}, got {qs.get("channel_id")}')
            if not isinstance(body, list) or not body:
                raise GuardRefused('facet settings body must be the full filter list')
            return

        if route == '/v3/catalog/products/channel-assignments' and method == 'PUT':
            for a in body:
                if int(a.get('channel_id', -1)) != CHANNEL_ID:
                    raise GuardRefused(f'channel assignment to {a.get("channel_id")} refused (only {CHANNEL_ID})')
            return

        if route == '/v3/catalog/products' and method == 'PUT' and self.allow_product_seo:
            # Batch SEO update (<=10 products per request). Same field whitelist as the
            # single-product rule below; each item must carry an integer id.
            if not isinstance(body, list) or not body or len(body) > 10:
                raise GuardRefused('batch product SEO PUT needs a list of 1-10 items')
            for item in body:
                if not isinstance(item, dict) or not isinstance(item.get('id'), int):
                    raise GuardRefused(f'batch product SEO item without integer id: {item}')
                fields = set(item) - {'id'}
                if not fields or not fields <= {'page_title', 'meta_description'}:
                    raise GuardRefused(f'product {item["id"]}: only page_title/meta_description may change, got {sorted(fields)}')
                for k in fields:
                    if not isinstance(item[k], str) or not item[k].strip():
                        raise GuardRefused(f'product {item["id"]}: {k} must be a non-empty string')
            return

        if route == '/v3/catalog/products' and method == 'PUT':
            # Batch category update (<=10 products per request): same rule as the single-product
            # "categories" rule below — never removes a tree-1 category, adds (or removes) only
            # tree-3 categories — checked against the live state with one GET for the whole batch.
            if not isinstance(body, list) or not body or len(body) > 10:
                raise GuardRefused('batch product PUT needs a list of 1-10 items')
            for item in body:
                if not isinstance(item, dict) or not isinstance(item.get('id'), int) or \
                        set(item) != {'id', 'categories'}:
                    raise GuardRefused(f'batch product item must be {{id, categories}}: {item}')
            ids = ','.join(str(item['id']) for item in body)
            cur = {p['id']: set(p['categories']) for p in
                   self.get(f'/v3/catalog/products?id:in={ids}&include_fields=categories&limit=50')['data']}
            for item in body:
                if item['id'] not in cur:
                    raise GuardRefused(f'product {item["id"]}: not found')
                new = set(int(x) for x in item['categories'])
                if not (cur[item['id']] - new) <= self.tree_ids:
                    raise GuardRefused(f'product {item["id"]}: would REMOVE tree-1 categories {sorted(cur[item["id"]] - new - self.tree_ids)}')
                if not (new - cur[item['id']]) <= self.tree_ids:
                    raise GuardRefused(f'product {item["id"]}: added categories outside tree {TREE_ID}: {sorted(new - cur[item["id"]] - self.tree_ids)}')
            return

        m = re.fullmatch(r'/v3/catalog/products/(\d+)', route)
        if m and method == 'PUT' and self.allow_featured:
            if not isinstance(body, dict) or set(body) != {'is_featured'} or not isinstance(body['is_featured'], bool):
                raise GuardRefused(f'product {m.group(1)}: only {{"is_featured": true|false}} may be sent, got {body}')
            return
        if m and method == 'PUT' and int(m.group(1)) in self.allow_availability_on:
            if body != {'availability': 'available', 'inventory_tracking': 'none'}:
                raise GuardRefused(f'product {m.group(1)}: only availability=available + inventory_tracking=none may be sent, got {body}')
            return
        if m and method == 'PUT' and self.allow_product_seo and body and \
                set(body.keys()) <= {'page_title', 'meta_description'}:
            for k, v in body.items():
                if not isinstance(v, str) or not v.strip():
                    raise GuardRefused(f'product {m.group(1)}: {k} must be a non-empty string')
            return
        # A product this run created (or was handed as owned) is handled by the
        # allow_new_product branch below, which permits a full edit inside tree 3.
        owned = m is not None and self.allow_new_product and int(m.group(1)) in self.owned_products
        if m and method == 'PUT' and not owned:
            if set(body.keys()) != {'categories'}:
                raise GuardRefused(f'product {m.group(1)}: only "categories" may change, got {sorted(body)}')
            cur = set(self.get(f'{route}?include_fields=categories')['data']['categories'])
            new = set(int(x) for x in body['categories'])
            # Removing is allowed only for tree-3 categories (undoing a mirror that copied a live
            # misfiling, 2 Dec 2026); a tree-1 category can never be taken off a product.
            if not (cur - new) <= self.tree_ids:
                raise GuardRefused(f'product {m.group(1)}: would REMOVE tree-1 categories {sorted(cur - new - self.tree_ids)}')
            if not (new - cur) <= self.tree_ids:
                raise GuardRefused(f'product {m.group(1)}: added categories outside tree {TREE_ID}: {sorted(new - cur - self.tree_ids)}')
            return

        if self.allow_new_product:
            if route == '/v3/catalog/products' and method == 'POST':
                if not isinstance(body, dict) or not body.get('sku') or not body.get('name'):
                    raise GuardRefused('new product needs a dict body with sku and name')
                cats = set(int(x) for x in body.get('categories', []))
                if not cats or not cats <= self.tree_ids:
                    raise GuardRefused(f'new product categories must all be tree-{TREE_ID}: {sorted(cats - self.tree_ids)}')
                return
            m = re.fullmatch(r'/v3/catalog/products/(\d+)(/.*)?', route)
            if m and int(m.group(1)) in self.owned_products:
                sub = m.group(2) or ''
                if sub == '' and method == 'PUT':
                    cats = set(int(x) for x in (body or {}).get('categories', []))
                    if cats and not cats <= self.tree_ids:
                        raise GuardRefused(f'owned product {m.group(1)}: categories outside tree {TREE_ID}')
                    return
                if re.fullmatch(r'/(images|modifiers|options|variants|custom-fields|videos|metafields)(/\d+)?(/values(/\d+)?)?', sub):
                    return  # metafields added 10 Dec 2026: the custom door's PDP content (features/grid)
            if route == '/v3/catalog/products/channel-assignments' and method == 'DELETE':
                pids = [int(x) for x in qs.get('product_id:in', [''])[0].split(',') if x]
                if pids and all(i in self.owned_products for i in pids) and qs.get('channel_id:in') == ['1']:
                    return  # take the default Stencil channel off our own new product
                raise GuardRefused(f'channel-assignment DELETE allowed only for owned products on channel 1, got {qs}')

        if route == '/v3/catalog/products/channel-assignments' and method == 'DELETE' and self.allow_channel_unassign_in:
            pids = [int(x) for x in qs.get('product_id:in', [''])[0].split(',') if x]
            if not pids or qs.get('channel_id:in') != [str(CHANNEL_ID)]:
                raise GuardRefused(f'channel unassign must name products and channel_id:in={CHANNEL_ID} only, got {qs}')
            allowed = set()
            for cid in self.allow_channel_unassign_in:
                if cid not in self.tree_ids:
                    raise GuardRefused(f'category {cid} is not a tree-{TREE_ID} category')
                allowed |= {int(p['id']) for p in self.get_all(f'/v3/catalog/products?categories:in={cid}&limit=250&include_fields=id')}
            stray = [i for i in pids if i not in allowed]
            if stray:
                raise GuardRefused(f'products outside the allowed categories: {stray[:5]}')
            return

        if self.allow_pages and route.startswith('/v3/content/pages'):
            m = re.fullmatch(r'/v3/content/pages/(\d+)', route)
            if route == '/v3/content/pages' and method == 'POST':
                if not isinstance(body, dict) or int(body.get('channel_id', 0)) != CHANNEL_ID:
                    raise GuardRefused(f'new web page must carry channel_id {CHANNEL_ID}')
                return
            if m and method in ('PUT', 'DELETE'):
                page = self.get(f'/v3/content/pages/{m.group(1)}')['data']
                if int(page.get('channel_id', 0)) != CHANNEL_ID:
                    raise GuardRefused(f'web page {m.group(1)} is on channel {page.get("channel_id")}, not the Catalyst channel')
                if method == 'PUT' and isinstance(body, dict) and 'channel_id' in body and int(body['channel_id']) != CHANNEL_ID:
                    raise GuardRefused('web page channel_id change refused')
                return
            raise GuardRefused(f'web pages: {method} {route} not allowed')

        if route == '/v3/storefront/redirects' and self.allow_redirects:
            if method == 'PUT':
                if not isinstance(body, list) or not body or len(body) > 50:
                    raise GuardRefused('redirect PUT needs a list of 1-50 items')
                for item in body:
                    if not isinstance(item, dict) or int(item.get('site_id', -1)) != CATALYST_SITE_ID:
                        raise GuardRefused(f'redirect must target site {CATALYST_SITE_ID}: {item}')
                    fp = item.get('from_path')
                    if not isinstance(fp, str) or not fp.startswith('/'):
                        raise GuardRefused(f'redirect from_path must be a path: {item}')
                    to = item.get('to')
                    if not isinstance(to, dict) or to.get('type') not in ('url', 'product', 'category', 'page', 'post', 'brand'):
                        raise GuardRefused(f'redirect "to" type not allowed: {item}')
                    if to['type'] == 'url':
                        u = to.get('url', '')
                        ok = u.startswith('/') and not u.startswith('//')
                        ok = ok or u.startswith('https://expresskitchens.com/') or u.startswith('https://www.expresskitchens.com/')
                        if not ok:
                            raise GuardRefused(f'redirect url target must be a site path: {item}')
                    elif not isinstance(to.get('entity_id'), int):
                        raise GuardRefused(f'redirect entity target needs an integer entity_id: {item}')
                return
            if method == 'DELETE':
                if qs.get('site_id') != [str(CATALYST_SITE_ID)] or not qs.get('id:in'):
                    raise GuardRefused(f'redirect DELETE must name site_id={CATALYST_SITE_ID} and id:in, got {qs}')
                return

        raise GuardRefused(f'{method} {path} is not an allowed live-store write')

    # ---- the gate --------------------------------------------------------------------------
    def write(self, method: str, path: str, body=None):
        method = method.upper()
        if method == 'GET':
            return self.get(path)
        self._validate(method, path, body)
        summary = json.dumps(body)[:400] if body is not None else ''
        if not self.apply:
            print(f'  DRY-RUN  {method} {path}  {summary}')
            return None
        res = self._req(method, path, body)
        os.makedirs(os.path.dirname(LOG_PATH), exist_ok=True)
        with open(LOG_PATH, 'a') as f:
            f.write(json.dumps({'at': _dt.datetime.now(_dt.timezone.utc).isoformat(), 'method': method,
                                'path': path, 'body': body, 'result_ids': _ids(res)}) + '\n')
        print(f'  APPLIED  {method} {path}  {summary}')
        if method == 'POST' and urllib.parse.urlparse(path).path == '/v3/catalog/products' and \
                isinstance(res, dict) and isinstance(res.get('data'), dict):
            self.owned_products.add(int(res['data']['id']))
        return res

    def upload_image(self, product_id: int, file_path: str, alt: str, is_thumbnail: bool = False,
                     sort_order: int = 0):
        """Multipart product-image upload (POST /v3/catalog/products/{id}/images with image_file).
        Only for a product this run created (allow_new_product + owned_products)."""
        if not (self.allow_new_product and int(product_id) in self.owned_products):
            raise GuardRefused(f'image upload allowed only on an owned new product, got {product_id}')
        path = f'/v3/catalog/products/{product_id}/images'
        if not self.apply:
            print(f'  DRY-RUN  POST {path}  file={os.path.basename(file_path)} alt={alt!r} thumb={is_thumbnail}')
            return None
        boundary = f'----ekguard{int(_time.time() * 1000)}'
        with open(file_path, 'rb') as f:
            data = f.read()
        fields = {'image_file': (os.path.basename(file_path), data, 'image/jpeg'),
                  'description': alt, 'is_thumbnail': 'true' if is_thumbnail else 'false',
                  'sort_order': str(sort_order)}
        parts = []
        for name, val in fields.items():
            if isinstance(val, tuple):
                fn, content, ctype = val
                parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; filename="{fn}"\r\n'
                             f'Content-Type: {ctype}\r\n\r\n'.encode() + content + b'\r\n')
            else:
                parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{val}\r\n'.encode())
        body = b''.join(parts) + f'--{boundary}--\r\n'.encode()
        req = urllib.request.Request(self.base + path, data=body, method='POST',
                                     headers={'X-Auth-Token': self._token, 'Accept': 'application/json',
                                              'Content-Type': f'multipart/form-data; boundary={boundary}'})
        with urllib.request.urlopen(req, timeout=120) as r:
            res = json.loads(r.read() or b'{}')
        with open(LOG_PATH, 'a') as f:
            f.write(json.dumps({'at': _dt.datetime.now(_dt.timezone.utc).isoformat(), 'method': 'POST',
                                'path': path, 'body': {'image_file': os.path.basename(file_path), 'description': alt},
                                'result_ids': _ids(res)}) + '\n')
        print(f'  APPLIED  POST {path}  file={os.path.basename(file_path)}')
        return res


def _ids(res):
    d = res.get('data') if isinstance(res, dict) else None
    if isinstance(d, list):
        return [x.get('category_id', x.get('id')) for x in d if isinstance(x, dict)]
    if isinstance(d, dict):
        return [d.get('category_id', d.get('id'))]
    return None
