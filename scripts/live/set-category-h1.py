"""Write the keyword H1 of each non-cabinet category page as the `seo.h1` category metafield on
the LIVE tree-3 categories. The storefront renders it as the page's <h1> (the eyebrow pill above
the tagline), falling back to the BigCommerce category name when the metafield is absent.

The table below holds the SEO keyword picks proposed on 3 Dec 2026 (docs/CATEGORY-H1.md). Edit a
value here (or PUT the metafield directly) when the SEO team changes a pick, then re-run.

Idempotent: created if missing, updated if different, left alone if identical. Nothing deleted.
Writes go through scripts/lib/bc_guard.py (metafield writes on tree-3 categories only).

  python scripts/live/set-category-h1.py            # dry run
  python scripts/live/set-category-h1.py --apply
  python scripts/live/set-category-h1.py --only /bath,/closets
"""
from __future__ import annotations

import argparse
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

NAMESPACE, KEY = 'seo', 'h1'

# storefront path -> keyword H1
H1 = {
    # SEO sheet "Meta tags for new pages" H1 column, 27 Dec 2026.
    '/doors': 'Interior Doors in Stock: Slab, Slab and Jamb, and Prehung',
    '/appliances': 'Kitchen Appliances',
    '/appliances/accessories': 'Appliance Accessories',
    '/appliances/air-conditioning': 'Air Conditioners',
    '/appliances/dishwashers': 'Dishwashers',
    '/appliances/fridges-freezers': 'Refrigerators & Freezers',
    '/appliances/garbage-disposals': 'Garbage Disposals',
    '/appliances/microwaves': 'Microwaves',
    '/appliances/range-hoods': 'Range Hoods',
    '/appliances/ranges-cooktops': 'Ranges & Cooktops',
    '/appliances/wall-ovens': 'Wall Ovens',
    '/appliances/washers-dryers': 'Washers & Dryers',
    '/bath': 'Bathroom Vanities & Fixtures',
    '/bath/bathroom-faucets': 'Bathroom Faucets',
    '/bath/bathroom-sinks': 'Bathroom Sinks',
    '/bath/side-splashes': 'Vanity Side Splashes',
    '/bath/vanity-tops': 'Bathroom Vanity Tops',
    '/cabinet-hardware': 'Cabinet Hardware',
    '/cabinet-hardware/accessories': 'Cabinet Accessories & Organizers',
    '/cabinet-hardware/handles-knobs': 'Cabinet Handles & Knobs',
    '/cabinet-hardware/tiles': 'Backsplash Tiles',
    '/closets': 'Closet Systems and Organizers, Ready to Assemble',
    '/countertops': 'Kitchen Countertops',
    '/countertops/granite': 'Granite Countertops',
    '/countertops/laminate': 'Laminate Countertops',
    '/countertops/prefabricated': 'Prefabricated Countertops',
    '/countertops/prefabricated/granite-prefabricated': 'Prefabricated Granite Countertops',
    '/countertops/prefabricated/quartz-prefabricated': 'Prefabricated Quartz Countertops',
    '/countertops/quartz': 'Quartz Countertops',
    '/countertops/samples': 'Countertop Samples',
    '/sinks-faucets': 'Kitchen Sinks & Faucets',
    '/sinks-faucets/accessories': 'Sink & Faucet Accessories',
    '/sinks-faucets/kitchen-faucets': 'Kitchen Faucets',
    '/sinks-faucets/kitchen-sinks': 'Kitchen Sinks',
    '/sinks-faucets/kitchen-sinks/accessories': 'Kitchen Sink Accessories',
    '/sinks-faucets/kitchen-sinks/apron-farmhouse': 'Farmhouse Apron Sinks',
    '/sinks-faucets/kitchen-sinks/double-bowls': 'Double Bowl Kitchen Sinks',
    '/sinks-faucets/kitchen-sinks/single-bowl': 'Single Bowl Kitchen Sinks',
    '/sinks-faucets/kitchen-sinks/workstation-sinks': 'Workstation Kitchen Sinks',
    '/windows': 'Windows',
    '/windows/accessories': 'Window Accessories',
    '/windows/new-construction': 'New Construction Windows',
    '/windows/replacement': 'Replacement Windows',
    '/windows/replacement/double-hung-windows': 'Double Hung Replacement Windows',
    '/windows/replacement/hopper-windows': 'Hopper Windows',
    '/windows/replacement/rep-vinyl-windows': 'REP Vinyl Replacement Windows',
    '/windows/replacement/slider-windows': 'Slider Windows',
    '/windows/sliding-patio-door': 'Vinyl Sliding Patio Doors, Crystal 1600 Series',
}


def live_categories_by_path(g: Guard) -> dict[str, dict]:
    out: dict[str, dict] = {}

    def walk(nodes):
        for n in nodes:
            out[n.get('url', '').rstrip('/')] = n
            walk(n.get('children', []))

    walk(g.get('/v3/catalog/trees/3/categories')['data'])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--only', help='comma-separated storefront paths')
    a = ap.parse_args()

    g = Guard(apply=a.apply)
    by_path = live_categories_by_path(g)
    wanted = [p.strip() for p in a.only.split(',')] if a.only else list(H1)
    totals = {'create': 0, 'update': 0, 'same': 0, 'missing': 0}

    for path in wanted:
        value = H1.get(path)
        cat = by_path.get(path)
        if value is None or cat is None:
            print(f'!! {path}: {"no H1 in table" if value is None else "no live tree-3 category"}')
            totals['missing'] += 1
            continue
        cid = int(cat['id'])
        existing = [m for m in g.get_all(f'/v3/catalog/categories/{cid}/metafields')
                    if m['namespace'] == NAMESPACE and m['key'] == KEY]
        cur = existing[0] if existing else None
        if cur is None:
            totals['create'] += 1
            print(f'+  {path} ({cid} {cat["name"]}): "{value}"')
            g.write('POST', f'/v3/catalog/categories/{cid}/metafields', {
                'namespace': NAMESPACE, 'key': KEY, 'value': value,
                'permission_set': 'write_and_sf_access',
                'description': 'Keyword page heading (h1) shown on the category page',
            })
        elif cur['value'] != value:
            totals['update'] += 1
            print(f'~  {path} ({cid}): "{cur["value"]}" -> "{value}"')
            g.write('PUT', f'/v3/catalog/categories/{cid}/metafields/{cur["id"]}', {'value': value})
        else:
            totals['same'] += 1
            print(f'=  {path} ({cid}): "{value}"')

    print(f"\n{'APPLIED' if a.apply else 'DRY RUN'}: {totals}")


if __name__ == '__main__':
    main()
