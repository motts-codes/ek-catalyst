#!/usr/bin/env python3
"""
Repoint asset URLs inside tree-3 category metafields so nothing depends on a storefront host:

  https://store-dsdbflh9ev.mybigcommerce.com/product_images/...  ->  https://cdn11.bigcommerce.com/s-dsdbflh9ev/product_images/...
  https://store-4smdoosoqx.mybigcommerce.com/product_images/product_configuration/cambridge.svg  ->  /images/cabinets/cambridge.svg

The first is the live store's permanent URL (same files, same CDN behind it; the cdn11 form is the
canonical one). The second is the parked SANDBOX store, which will go away; the file now lives in
the app's public folder. Reads every tree-3 category metafield, rewrites the value string, PUTs it
back through the guard. Dry-run by default.

  python scripts/live/repoint-metafield-assets.py            # dry run
  python scripts/live/repoint-metafield-assets.py --apply
"""
import sys, re, collections
sys.path.insert(0, 'scripts/lib')
from bc_guard import Guard

REWRITES = [
    (re.compile(r'https://store-dsdbflh9ev\.mybigcommerce\.com/product_images/'),
     'https://cdn11.bigcommerce.com/s-dsdbflh9ev/product_images/'),
    (re.compile(r'https://store-4smdoosoqx\.mybigcommerce\.com/product_images/product_configuration/cambridge\.svg'),
     '/images/cabinets/cambridge.svg'),
]

def main():
    apply = '--apply' in sys.argv
    g = Guard(apply=apply)
    cats = [c for c in g.get_all('/v3/catalog/trees/categories') if c.get('tree_id') == 3]
    changed = collections.Counter(); touched = 0
    for c in cats:
        for m in g.get_all(f"/v3/catalog/categories/{c['category_id']}/metafields"):
            old = m.get('value') or ''
            new = old
            for rx, to in REWRITES:
                new, n = rx.subn(to, new)
                if n: changed[to] += n
            if new == old: continue
            touched += 1
            print(f"{'PUT' if apply else 'dry'} category {c['category_id']} {c['name']!r} {m['namespace']}.{m['key']} ({len(old)} -> {len(new)} chars)")
            if apply:
                g.write('PUT', f"/v3/catalog/categories/{c['category_id']}/metafields/{m['id']}", {'value': new})
    print(f"\nmetafields touched: {touched}")
    for to, n in changed.items(): print(f"  {n:4d} occurrences -> {to}")
    if not apply: print('\n(dry run; pass --apply to write)')

if __name__ == '__main__':
    main()
