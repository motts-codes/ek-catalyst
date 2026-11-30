#!/usr/bin/env python3
"""Tick or untick "Featured" on live products, by SKU.

The home page's "Shop what's moving" Trending tab is BigCommerce's featured-products feed
(site.featuredProducts, 12 at most on the Catalyst channel), and collection / category pages
open on the Featured sort, so a featured product also rises to the top of its own listing.
Nothing else on the product changes (guard: allow_featured permits {"is_featured": bool} only).

    python3 scripts/live/set-featured.py --sku CRY3262 --sku BP9041CHBRZ          # dry run
    python3 scripts/live/set-featured.py --sku CRY3262 --apply                    # tick
    python3 scripts/live/set-featured.py --sku CRY3262 --off --apply              # untick
    python3 scripts/live/set-featured.py --list                                    # what is featured now

Pilot (30 Nov 2026): CRY3262 (Crystal double-hung window), then 2-3 per category from the
top-sellers list Arun supplied. Products must be on channel 1908757 to appear on the Catalyst
home page; the script says so when one is not.
"""
import argparse
import sys
import urllib.parse

sys.path.insert(0, 'scripts')
from lib.bc_guard import CHANNEL_ID, Guard  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--sku', action='append', default=[], help='product SKU (repeatable)')
    ap.add_argument('--off', action='store_true', help='untick instead of tick')
    ap.add_argument('--list', action='store_true', help='list the products currently featured')
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    g = Guard(apply=args.apply, allow_featured=True)

    if args.list:
        feat = g.get_all('/v3/catalog/products?is_featured=1&include_fields=id,sku,name,is_visible')
        print(f'{len(feat)} featured products on the store:')
        for p in feat:
            print(f"  {p['id']:>6}  {p['sku']:<28} {p['name'][:60]}{'' if p['is_visible'] else '  (hidden)'}")
        return

    if not args.sku:
        ap.error('--sku or --list')

    want = not args.off
    changed = same = 0
    for sku in args.sku:
        found = g.get('/v3/catalog/products?sku=' + urllib.parse.quote(sku) + '&include_fields=id,sku,name,is_visible,is_featured')['data']
        if not found:
            print(f'  ?? {sku}: not found'); continue
        p = found[0]
        chans = {a['channel_id'] for a in g.get(f"/v3/catalog/products/channel-assignments?product_id:in={p['id']}")['data']}
        note = '' if CHANNEL_ID in chans else f'  (NOT on channel {CHANNEL_ID}: will not show on the Catalyst home page)'
        if not p['is_visible']:
            note += '  (hidden)'
        if p['is_featured'] == want:
            same += 1
            print(f"  = {sku} ({p['id']}) already featured={want}{note}")
            continue
        g.write('PUT', f"/v3/catalog/products/{p['id']}", {'is_featured': want})
        changed += 1
        print(f"  {'+' if want else '-'} {sku} ({p['id']}) {p['name'][:55]}{note}")
    print(('APPLIED' if args.apply else 'DRY RUN') + f' changed={changed} already={same}')


if __name__ == '__main__':
    main()
