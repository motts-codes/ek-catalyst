#!/usr/bin/env python3
"""Point the Catalyst channel's site URL at a storefront host.

Touches exactly one record: the Site of the Catalyst channel named in .env.local
(BIGCOMMERCE_CHANNEL_ID, 1908757 on the live store). Never the Stencil channel (1).

    python3 scripts/live/set-channel-site-url.py https://ek-catalyst-zeta.vercel.app          # dry run
    python3 scripts/live/set-channel-site-url.py https://ek-catalyst-zeta.vercel.app --apply
"""
import json
import sys
import urllib.error
import urllib.request

sys.path.insert(0, 'scripts/lib')
from bc_guard import LIVE_STORE_HASH, _load_env  # noqa: E402

CATALYST_CHANNEL = 1908757
STENCIL_CHANNEL = 1


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    apply = '--apply' in sys.argv
    if len(args) != 1 or not args[0].startswith('https://'):
        sys.exit('usage: set-channel-site-url.py https://host [--apply]')
    new_url = args[0].rstrip('/')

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

    print('BEFORE')
    print('  ', site_line(STENCIL_CHANNEL), '  <- not touched')
    print('  ', site_line(CATALYST_CHANNEL), '  <- target')
    path = f'/channels/{CATALYST_CHANNEL}/site'
    body = {'url': new_url}
    print('REQUEST', 'PUT', path, json.dumps(body))
    if not apply:
        print('DRY RUN: nothing sent. Re-run with --apply.')
        return
    res = call('PUT', path, body)
    print('RESPONSE', json.dumps(res)[:400])
    print('AFTER')
    print('  ', site_line(STENCIL_CHANNEL))
    print('  ', site_line(CATALYST_CHANNEL))


if __name__ == '__main__':
    main()
