"""Create the in-stock "Concord D4 Vinyl Siding" product on the LIVE store (EK's siding workbook,
18 Dec 2026: EKFO_Siding_Stock_Products.xlsx, Stock Products sheet).

One product, one Color swatch option, three variants carrying EK's SKUs (COND4WHITE Snow White,
COND4DOVER Dover Gray, COND4SAGE Sage), $99.99 per square (100 sq ft), pickup only, no inventory
tracking. Special-order lines and stone veneer are information only on /siding (lib/siding).

Live-store write guard: a new top-level tree-3 category "Siding" (/siding/, the code page keeps
the URL via CODE_OWNED_PATHS), Catalyst channel only (the default Stencil channel is removed).

    python3 scripts/live/create-siding-product.py            # dry run: prints every call
    python3 scripts/live/create-siding-product.py --apply
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import CHANNEL_ID, TREE_ID, Guard, GuardRefused  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SKU = 'COND4'
NAME = 'Concord D4 Vinyl Siding'
URL = '/concord-d4-vinyl-siding/'
PRICE = 99.99
WEIGHT = 1  # placeholder, pickup only (Arun, 18 Dec 2026); EK to confirm
CATEGORY_NAME = 'Siding'
CATEGORY_URL = '/siding/'
IMAGE_DIR = os.path.join(ROOT, 'public', 'images', 'pages', 'siding')
# (variant sku, colour name, swatch hex from the flyer, render file, alt)
COLORS = [
    ('COND4WHITE', 'Snow White', '#fafbf6', 'stock-snow-white.webp', 'Concord D4 double 4 inch lap vinyl siding in Snow White'),
    ('COND4DOVER', 'Dover Gray', '#bdc8cc', 'stock-dover-gray.webp', 'Concord D4 double 4 inch lap vinyl siding in Dover Gray'),
    ('COND4SAGE', 'Sage', '#a0a994', 'stock-sage.webp', 'Concord D4 double 4 inch lap vinyl siding in Sage'),
]

DESCRIPTION = """<p>Concord D4 is the lap siding we keep in stock at the Factory Outlet in Bristol: a Double 4" clapboard profile, .042" thick, with a light roughsawn texture. Pick a color, tell us how many squares you need and pick it up within 48 hours.</p>
<ul>
<li><strong>Sold by the square:</strong> One square covers 100 sq ft. Each square is 12 pieces of 12 ft 6 in siding, packed two squares to a box.</li>
<li><strong>Three stock colors:</strong> Snow White, Dover Gray and Sage, on the wall at our Bristol outlet so you can see them in daylight.</li>
<li><strong>Pick up in Bristol:</strong> In stock at Express Kitchens Factory Outlet, 18 Main St, Bristol, CT. Ready within 48 hours of your order.</li>
<li><strong>How much do you need:</strong> Add up every wall (height at the corner times width) and the gables (height times half the base), subtract the windows and doors, add 10% for waste and divide by 100. Bring your measurements and we will check the math with you.</li>
</ul>
<p>Need a different color or profile? Concord D4 comes in 26 more colors to order, alongside Signature Supreme, Sequoia Select, Sequoia board and batten, Fairhaven Sound shake and Cape Cod shingle. See the full list and request a quote on our <a href="/siding">siding page</a>, or call (860) 247-1000, option 2.</p>"""

META_DESCRIPTION = ('Concord D4 double 4 inch vinyl lap siding, $99.99 per square, in stock in Snow White, Dover Gray '
                    'and Sage. Pick up at Express Kitchens Factory Outlet in Bristol, CT within 48 hours.')


def ensure_category(g: Guard) -> int:
    cats = g.get(f'/v3/catalog/categories?name={CATEGORY_NAME}&parent_id=0&include_fields=name,parent_id')['data']
    cats = [c for c in cats if c['name'] == CATEGORY_NAME]
    if cats:
        print(f'category {CATEGORY_NAME!r} exists: {cats[0]["id"]}')
        return int(cats[0]['id'])
    res = g.write('POST', '/v3/catalog/trees/categories', [{
        'name': CATEGORY_NAME, 'tree_id': TREE_ID, 'parent_id': 0, 'is_visible': True,
        'url': {'path': CATEGORY_URL, 'is_customized': True},
        'description': '<p>Vinyl siding in stock at our Bristol outlet, plus six lines in 26 colors and Evolve stone veneer to order.</p>',
        'page_title': 'Vinyl Siding in Connecticut',
        'meta_description': 'Concord D4 vinyl siding in stock at $99.99 per square, plus special-order lines, colors and Evolve stone veneer. Pick up in Bristol, CT.',
    }])
    if res is None:
        return -1  # dry run
    g.refresh_tree_ids()
    return int(res['data'][0]['category_id'])


def jpeg_copies() -> list[tuple[str, str]]:
    """BigCommerce wants JPEG/PNG uploads; write JPEG copies of the webp renders to a temp dir."""
    out_dir = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'ek-siding-images')
    os.makedirs(out_dir, exist_ok=True)
    js = ("const sharp=require('sharp');Promise.all(process.argv.slice(2).map(f=>sharp(f).jpeg({quality:88})"
          ".toFile(process.argv[1]+'/'+require('path').basename(f,'.webp')+'.jpg'))).then(()=>console.log('ok'))")
    files = [os.path.join(IMAGE_DIR, c[3]) for c in COLORS]
    subprocess.run(['node', '-e', js, out_dir, *files], check=True, cwd=ROOT,
                   env={**os.environ, 'NODE_PATH': os.path.join(ROOT, 'node_modules')}, capture_output=True)
    return [(os.path.join(out_dir, c[3].replace('.webp', '.jpg')), c[4]) for c in COLORS]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()

    g = Guard(apply=args.apply, allow_new_product=True)
    for sku in [SKU, *(c[0] for c in COLORS)]:
        existing = g.get(f'/v3/catalog/products?sku={sku}&include_fields=name')['data']
        variants = g.get(f'/v3/catalog/variants?sku={sku}')['data']
        if existing or variants:
            raise GuardRefused(f'sku {sku} already exists on the live store (product {existing or variants}); refusing to create twice')

    cat_id = ensure_category(g)
    categories = [c for c in (cat_id,) if c > 0]
    if not categories:
        # Dry run: the category does not exist yet; stand in any tree-3 id so the product line prints.
        categories = [min(g.tree_ids)]
        print(f'  (dry run: category stand-in {categories[0]} until Siding is created)')

    product = {
        'name': NAME, 'sku': SKU, 'type': 'physical', 'price': PRICE, 'weight': WEIGHT,
        'categories': categories, 'availability': 'available', 'inventory_tracking': 'none',
        'is_visible': True, 'description': DESCRIPTION,
        'page_title': 'Concord D4 Vinyl Siding, $99.99 per Square, In Stock in Bristol CT',
        'meta_description': META_DESCRIPTION,
        'search_keywords': 'siding, vinyl siding, lap siding, clapboard, concord d4, double 4',
        'custom_url': {'url': URL, 'is_customized': True},
        'custom_fields': [
            {'name': 'Line', 'value': 'Concord D4'},
            {'name': 'Profile', 'value': 'Double 4" lap'},
            {'name': 'Thickness', 'value': '.042"'},
            {'name': 'Texture', 'value': 'Light roughsawn'},
            {'name': 'Coverage', 'value': '1 square = 100 sq ft'},
            {'name': 'Packaging', 'value': '12 ft 6 in pieces, 12 pieces per square, 2 squares per box'},
            {'name': 'Availability', 'value': 'In stock, pick up in store within 48 hours'},
            # Storefront conventions (docs/PRODUCT-CUSTOM-FIELDS.md): price suffix + pickup message.
            {'name': '__price_unit', 'value': 'square'},
            {'name': 'Shipping', 'value': 'Pick up in Bristol within 48 hours'},
        ],
    }
    res = g.write('POST', '/v3/catalog/products', product)
    pid = int(res['data']['id']) if res else 0
    print(f'product id: {pid or "(dry run)"}')

    # Channel: only the Catalyst channel; take the default Stencil channel off.
    g.write('PUT', '/v3/catalog/products/channel-assignments', [{'product_id': pid, 'channel_id': CHANNEL_ID}])
    if pid:
        assigned = [a['channel_id'] for a in g.get(f'/v3/catalog/products/channel-assignments?product_id:in={pid}')['data']]
        print(f'channels after assignment: {assigned}')
        if 1 in assigned:
            g.write('DELETE', f'/v3/catalog/products/channel-assignments?product_id:in={pid}&channel_id:in=1')
    else:
        print('  DRY-RUN  DELETE /v3/catalog/products/channel-assignments?product_id:in=<new>&channel_id:in=1')
        g.owned_products.add(0)  # dry run: let the option/variant/image lines print against id 0

    # Color swatch option (flyer hex), then one variant per colour with EK's SKU.
    option = {
        'display_name': 'Color', 'type': 'swatch', 'sort_order': 0,
        'option_values': [{'label': name, 'sort_order': i, 'is_default': i == 0, 'value_data': {'colors': [hx]}}
                          for i, (_, name, hx, _, _) in enumerate(COLORS)],
    }
    res = g.write('POST', f'/v3/catalog/products/{pid}/options', option)
    values = {v['label']: (int(v['id']), int(res['data']['id'])) for v in res['data']['option_values']} if res else {}

    # Images first so each variant can point at its own render.
    uploaded: list[str] = []
    for i, (path, alt) in enumerate(jpeg_copies()):
        img = g.upload_image(pid, path, alt, is_thumbnail=i == 0, sort_order=i)
        uploaded.append(img['data']['url_standard'] if img else '')

    for i, (sku, name, _, _, _) in enumerate(COLORS):
        value_id, option_id = values.get(name, (0, 0))
        variant = {'sku': sku, 'price': PRICE, 'weight': WEIGHT, 'inventory_level': 0,
                   'option_values': [{'id': value_id, 'option_id': option_id}]}
        if uploaded and uploaded[i]:
            variant['image_url'] = uploaded[i]
        g.write('POST', f'/v3/catalog/products/{pid}/variants', variant)

    if pid:
        print(f'\nDone. Product {pid}: {URL}  option values: {values}')
        print(f'Next: tick category {cat_id} ({CATEGORY_NAME}) in Category Access for Retail (7) and Guest (41); '
              f'set SIDING_PRODUCT_ID={pid} if the page needs it (lib/siding/siding-content.ts).')


if __name__ == '__main__':
    try:
        main()
    except GuardRefused as e:
        print(f'REFUSED: {e}', file=sys.stderr)
        sys.exit(2)
