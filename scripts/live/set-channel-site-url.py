#!/usr/bin/env python3
"""Point the Catalyst channel's site URL (and checkout URL) at a storefront host.

Touches exactly one record: the Site of the Catalyst channel named in .env.local
(BIGCOMMERCE_CHANNEL_ID, 1908757 on the live store). Never the Stencil channel (1).

GOTCHA (learned 15 Dec 2026): BigCommerce drops the channel's custom checkout URL whenever its
site URL changes, and the checkout then falls back to the store's default domain (the Stencil
site, expresskitchens.com). The checkout URL must share the site URL's main domain, so a
*.vercel.app site URL cannot carry a BigCommerce-hosted checkout at all. Always pass
--checkout-url with a subdomain of the same domain; the script refuses otherwise.

    python3 scripts/live/set-channel-site-url.py https://new.expresskitchens.com \
        --checkout-url https://checkout-new.expresskitchens.com            # dry run
    python3 scripts/live/set-channel-site-url.py ... --apply
Go-live (18 Dec 2026): BigCommerce allows one channel per site URL, so handing the real domain to
the Catalyst channel means moving the Stencil channel's site URL off it first. That is the ONE
sanctioned write to the Stencil channel; it needs --release-stencil-to <holding url> (the store's
default host, https://store-dsdbflh9ev.mybigcommerce.com) and Arun's explicit go-ahead.
    python3 scripts/live/set-channel-site-url.py https://expresskitchens.com \
        --checkout-url https://checkout.expresskitchens.com \
        --release-stencil-to https://store-dsdbflh9ev.mybigcommerce.com --apply
Rollback: the same script the other way round (Stencil back to https://expresskitchens.com after
the Catalyst site is set back to its sample-store URL).
"""
import json
import sys
import urllib.error
import urllib.request

sys.path.insert(0, 'scripts/lib')
from bc_guard import LIVE_STORE_HASH, _load_env  # noqa: E402

CATALYST_CHANNEL = 1908757
STENCIL_CHANNEL = 1


def main_domain(url: str) -> str:
    host = url.split('//', 1)[1].split('/', 1)[0]
    return '.'.join(host.split('.')[-2:])


def main() -> None:
    argv = sys.argv[1:]
    apply = '--apply' in argv
    checkout = argv[argv.index('--checkout-url') + 1] if '--checkout-url' in argv else None
    release_to = argv[argv.index('--release-stencil-to') + 1] if '--release-stencil-to' in argv else None
    args = [a for a in argv if not a.startswith('--') and a not in (checkout, release_to)]
    if len(args) != 1 or not args[0].startswith('https://'):
        sys.exit('usage: set-channel-site-url.py https://host --checkout-url https://host [--apply]')
    new_url = args[0].rstrip('/')
    if not checkout or not checkout.startswith('https://'):
        sys.exit('--checkout-url is required: the site URL change wipes the checkout URL')
    checkout = checkout.rstrip('/')
    if main_domain(new_url) != main_domain(checkout):
        sys.exit(f'checkout URL must share the site URL main domain ({main_domain(new_url)})')
    if main_domain(new_url) == 'vercel.app':
        sys.exit('a vercel.app site URL cannot carry a BigCommerce checkout (no DNS control)')

    env = _load_env('.env.local')
    store = env['BIGCOMMERCE_STORE_HASH']
    if store != LIVE_STORE_HASH:
        sys.exit(f'.env.local points at store {store!r}, expected the live store')
    channel = int(env['BIGCOMMERCE_CHANNEL_ID'])
    if channel != CATALYST_CHANNEL:
        sys.exit(f'BIGCOMMERCE_CHANNEL_ID is {channel}, expected {CATALYST_CHANNEL}')
    token = env['CATALYST_ACCESS_TOKEN']
    base = f'https://api.bigcommerce.com/stores/{store}/v3'

    def call(method: str, path: str, body=None):
        req = urllib.request.Request(
            base + path,
            method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers={'X-Auth-Token': token, 'Accept': 'application/json',
                     'Content-Type': 'application/json'},
        )
        try:
            return json.load(urllib.request.urlopen(req))['data']
        except urllib.error.HTTPError as e:
            return {'error': e.code, 'body': e.read().decode()[:300]}

    def site_line(ch: int) -> str:
        c = call('GET', f'/channels/{ch}')
        s = call('GET', f'/channels/{ch}/site')
        return f"channel {ch} ({c.get('name')}, {c.get('platform')}): site {s.get('id')} url {s.get('url')}"

    stencil_site = call('GET', f'/channels/{STENCIL_CHANNEL}/site')
    stencil_url = (stencil_site.get('url') or '').rstrip('/')
    if stencil_url == new_url and not release_to:
        sys.exit(f'the Stencil channel holds {new_url}; pass --release-stencil-to <holding url> to move it first')
    if release_to and not release_to.startswith('https://'):
        sys.exit('--release-stencil-to must be an https:// URL')
    print('BEFORE')
    print('  ', site_line(STENCIL_CHANNEL), '  <- released to', release_to if release_to else 'not touched')
    print('  ', site_line(CATALYST_CHANNEL), '  <- target')
    path = f'/channels/{CATALYST_CHANNEL}/site'
    if release_to:
        print('REQUEST 0', 'PUT', f'/channels/{STENCIL_CHANNEL}/site', json.dumps({'url': release_to.rstrip('/')}))
    print('REQUEST 1', 'PUT', path, json.dumps({'url': new_url}))
    print('REQUEST 2', 'PUT', path + '/checkout-url', json.dumps({'url': checkout}))
    if not apply:
        print('DRY RUN: nothing sent. Re-run with --apply.')
        return
    if release_to:
        res = call('PUT', f'/channels/{STENCIL_CHANNEL}/site', {'url': release_to.rstrip('/')})
        print('RESPONSE 0', json.dumps(res)[:300])
        if 'error' in res:
            sys.exit('stopping: the Stencil site URL did not move, nothing else changed')
    res = call('PUT', path, {'url': new_url})
    print('RESPONSE 1', json.dumps(res)[:300])
    res = call('PUT', path + '/checkout-url', {'url': checkout})
    print('RESPONSE 2', json.dumps(res)[:300])
    print('AFTER')
    print('  ', site_line(STENCIL_CHANNEL))
    print('  ', site_line(CATALYST_CHANNEL))


if __name__ == '__main__':
    main()
