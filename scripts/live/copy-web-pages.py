#!/usr/bin/env python3
"""Copy BigCommerce web pages from the Stencil channel to the Catalyst channel, same URL.

EK's ad landing pages (/book-a-free-design-consult/, /trade-windows/, …) are "raw" web pages:
whole HTML documents kept in BigCommerce. Catalyst serves a raw page's HTML as-is when the URL
resolves to it on its own channel (proxies/with-routes.ts, RawHtmlPage), so a copy on channel
1908757 keeps the URL working on the new site and stays editable in Web Pages. The Stencil copy
is read only; the guard refuses any write to a page outside the Catalyst channel.

    python3 scripts/live/copy-web-pages.py --url /trade-windows/ --url /wren-rescue/   # dry run
    python3 scripts/live/copy-web-pages.py --url … --apply                              # create
    python3 scripts/live/copy-web-pages.py --url … --apply --update                     # refresh an existing copy
    python3 scripts/live/copy-web-pages.py --list                                       # what is on each channel
    python3 scripts/live/copy-web-pages.py --url … --delete-copy --apply                # roll back our copy
"""
from __future__ import annotations

import argparse
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import CHANNEL_ID, Guard, GuardRefused  # noqa: E402

STENCIL_CHANNEL = 1
COPY_FIELDS = ('name', 'type', 'url', 'body', 'is_visible', 'meta_title', 'meta_description',
               'meta_keywords', 'search_keywords', 'is_customers_only')


def pages_on(g: Guard, channel: int) -> dict[str, dict]:
    out: dict[str, dict] = {}
    page = 1
    while True:
        r = g.get(f'/v3/content/pages?channel_id={channel}&limit=250&page={page}')
        for p in r['data']:
            if p.get('url'):
                out[p['url']] = p
        if page >= r['meta']['pagination']['total_pages']:
            break
        page += 1
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--url', action='append', default=[], help='page URL on the Stencil site, e.g. /trade-windows/')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--update', action='store_true', help='overwrite an existing Catalyst copy with the Stencil body')
    ap.add_argument('--delete-copy', action='store_true', help='delete our Catalyst copy of the page')
    ap.add_argument('--list', action='store_true')
    args = ap.parse_args()

    g = Guard(apply=args.apply, allow_pages=True)
    source = pages_on(g, STENCIL_CHANNEL)
    target = pages_on(g, CHANNEL_ID)

    if args.list:
        for url, p in sorted(source.items()):
            mark = 'COPIED' if url in target else '-'
            print(f'{url:36} {p["type"]:5} {"visible" if p["is_visible"] else "hidden ":7} {mark}')
        return

    for url in args.url:
        src = source.get(url)
        existing = target.get(url)
        if args.delete_copy:
            if not existing:
                print(f'{url}: no Catalyst copy to delete')
                continue
            g.write('DELETE', f'/v3/content/pages/{existing["id"]}')
            continue
        if not src:
            print(f'{url}: NOT FOUND on the Stencil channel', file=sys.stderr)
            continue
        full = g.get(f'/v3/content/pages/{src["id"]}?include=body')['data']
        body = {k: full[k] for k in COPY_FIELDS if k in full and full[k] is not None}
        body['channel_id'] = CHANNEL_ID
        print(f'{url}: {full["type"]} page {src["id"]} "{full["name"]}", body {len(full.get("body") or ""):,} chars, '
              f'{"visible" if full["is_visible"] else "hidden"}')
        if existing and not args.update:
            print(f'  already on the Catalyst channel as page {existing["id"]}; pass --update to refresh it')
            continue
        if existing:
            body.pop('url', None)  # the URL is what we matched on; leave it
            g.write('PUT', f'/v3/content/pages/{existing["id"]}', body)
        else:
            res = g.write('POST', '/v3/content/pages', body)
            if res:
                print(f'  created page {res["data"]["id"]} on channel {CHANNEL_ID}')


if __name__ == '__main__':
    try:
        main()
    except GuardRefused as e:
        print(f'REFUSED: {e}', file=sys.stderr)
        sys.exit(2)
