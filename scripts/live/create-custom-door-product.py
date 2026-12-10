"""Create the "Custom Cut-to-Size Cabinet Doors & Drawer Fronts" product on the LIVE store.

Mirrors EK IT's sandbox product 15981 (modifier-based, priced by adjusters) but complete: every
width 6-36, height 4-82, sixteenth fraction, all 12 colours with Egger swatches, the bore options,
EK's 7 listing images. Prices come from lib/custom-doors/pricing.ts (one source of truth).

Live-store write guard: the product lands in tree 3 only (a new "Custom Doors" category under
Cabinet Hardware, plus Cabinet Hardware itself so guests can see it before the new category is
ticked in Category Access), on the Catalyst channel only (the default Stencil channel is removed).

    python3 scripts/live/create-custom-door-product.py            # dry run: prints every call
    python3 scripts/live/create-custom-door-product.py --apply
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import CHANNEL_ID, TREE_ID, Guard, GuardRefused  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SKU = 'EK-Door'
NAME = 'Custom Cut-to-Size Cabinet Doors & Drawer Fronts'
URL = '/custom-cut-to-size-cabinet-doors-drawer-fronts/'
PARENT_CATEGORY = 896  # Doors (tree 3 top level, created 10 Dec 2026; /doors is a code page)
CATEGORY_NAME = 'Custom Door'
CATEGORY_URL = '/doors/custom-door/'
BRAND_ID = 61  # Express Kitchens
SWATCH_BASE = 'https://ek-catalyst-mobile-review.vercel.app'
IMAGE_DIR = os.path.join(ROOT, 'public', 'images', 'custom-doors')
IMAGES = [
    ('gallery-6-slab-kitchen-island.webp', 'A white kitchen with flat slab doors, black bar pulls and a wood island top'),
    ('gallery-2-white-slab-kitchen.webp', 'White slab base cabinets under a marble countertop with a black faucet, made in the USA'),
    ('gallery-7-oak-slab-door.webp', 'A flat slab cabinet door in light oak'),
    ('gallery-1-custom-size-white.webp', 'A custom-size flat slab door in white'),
    ('gallery-4-hinge-boring-option.webp', 'Hinge boring option: precision-drilled 35 mm cups for concealed hinges, or no boring for a blank slab'),
    ('gallery-3-bore-concealed-hinges.webp', 'Bore for concealed hinges: the plastic screw inserts are not included'),
    ('gallery-5-before-after.webp', 'The same kitchen before, with honey oak raised-panel doors, and after, with white slab doors'),
]

DESCRIPTION = """<p>Replace a damaged door, refresh a tired kitchen or finish a built-in. Pick a style and color, enter the exact size and add it to your cart. We cut it to order in the USA.</p>
<ul>
<li><strong>Custom sizes:</strong> Choose a door or drawer front, then pick a width from 6" to 36" and a height from 4" to 82", in 1/16" steps. Measure the back of your existing door, width first, then height.</li>
<li><strong>Flat panel slab style:</strong> A clean, modern look with no frame or grooves, made from 3/4" thick engineered wood. Suits kitchen cabinets, bathroom vanities, closets, laundry rooms and pantries.</li>
<li><strong>12 color options:</strong> Solid colors Classic White, Alpine White, Came Beige, Black and Indigo Blue, plus wood grain looks Vicenza Oak, Light Vicenza Oak, Natural Casella Oak, White Casella Oak, White Frozen Wood, Grey-Beige Tossini Elm and Bolivar Wood Brown. The poly-thermal coated finish needs no painting.</li>
<li><strong>Hinge boring options:</strong> No boring, bored for concealed (European) hinges, or bored with hinges included. The 8 mm plastic inserts for the hinge screw holes are sold separately.</li>
<li><strong>Made in the USA:</strong> Each door and drawer front is made in the USA and cut to the size you select, so measure carefully before ordering.</li>
</ul>
<p>Not sure which hinges you need? Email a photo of your door or hinge to info@expresskitchens.com and we will confirm the size and bore before it goes into production.</p>"""

META_DESCRIPTION = ('Order replacement slab cabinet doors and drawer fronts cut to your exact size, to 1/16 inch, '
                    'in 12 colors, with optional hinge boring. Priced by size, made in the USA.')


def rate_table() -> dict:
    """Ask the TypeScript module for the numbers so the two never drift."""
    js = """
import { CUSTOM_DOOR_BASE_CENTS, BORE_OPTIONS, priceFor, formatInches, WIDTH_MIN, WIDTH_MAX, HEIGHT_MIN, HEIGHT_MAX } from '%s/lib/custom-doors/pricing.ts';
import { CUSTOM_DOOR_COLOR_INFO } from '%s/lib/custom-doors/colors.ts';
const spec = (w, h) => ({ kind: 'door', color: 'Black', widthSixteenths: w * 16, heightSixteenths: h * 16, bore: 'none' });
const widths = {}; for (let w = WIDTH_MIN; w <= WIDTH_MAX; w++) widths[w] = priceFor(spec(w, HEIGHT_MIN)).widthCents;
const heights = {}; for (let h = HEIGHT_MIN; h <= HEIGHT_MAX; h++) heights[h] = priceFor(spec(WIDTH_MIN, h)).heightCents;
const fractions = Array.from({ length: 16 }, (_, i) => (i === 0 ? '0' : formatInches(i).replace(/^0 /, '').trim()));
console.log(JSON.stringify({ base: CUSTOM_DOOR_BASE_CENTS, widths, heights, fractions, bores: BORE_OPTIONS, colors: CUSTOM_DOOR_COLOR_INFO }));
""" % (ROOT, ROOT)
    # Node's type stripping needs extensions on relative imports, so run against temp copies.
    tmp_dir = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'ek-custom-door-rate')
    os.makedirs(tmp_dir, exist_ok=True)
    for name in ('pricing.ts', 'colors.ts'):
        src = open(os.path.join(ROOT, 'lib', 'custom-doors', name)).read().replace("from './pricing'", "from './pricing.ts'")
        with open(os.path.join(tmp_dir, name), 'w') as f:
            f.write(src)
    js = js.replace(f'{ROOT}/lib/custom-doors/', f'{tmp_dir}/')
    tmp = os.path.join(tmp_dir, 'rate.mts')
    with open(tmp, 'w') as f:
        f.write(js)
    out = subprocess.run(['node', '--experimental-strip-types', '--no-warnings', tmp],
                         capture_output=True, text=True, cwd=ROOT)
    if out.returncode:
        raise RuntimeError(f'rate table dump failed: {out.stderr[-800:]}')
    return json.loads(out.stdout.strip().splitlines()[-1])


def dollars(cents: int) -> float:
    return round(cents / 100, 2)


def adjuster(cents: int) -> dict:
    return {'adjusters': {'price': {'adjuster': 'relative', 'adjuster_value': dollars(cents)}}} if cents else {}


def modifiers(rt: dict) -> list[dict]:
    """The nine modifiers in the order EK IT used on the sandbox, complete."""
    inch = lambda n: f'{n}"'  # noqa: E731
    return [
        {'type': 'rectangles', 'required': True, 'display_name': 'Door or drawer front style', 'sort_order': 1,
         'option_values': [{'label': 'Flat Door', 'sort_order': 0, 'is_default': True},
                           {'label': 'Flat Drawer', 'sort_order': 1}]},
        {'type': 'swatch', 'required': True, 'display_name': 'Color', 'sort_order': 2,
         'option_values': [{'label': c['name'], 'sort_order': i, 'is_default': i == 0,
                            'value_data': {'image_url': SWATCH_BASE + c['swatch']}}
                           for i, c in enumerate(rt['colors'])]},
        {'type': 'dropdown', 'required': True, 'display_name': 'Door width (inches)', 'sort_order': 3,
         'option_values': [{'label': inch(w), 'sort_order': i, 'is_default': i == 0, **adjuster(c)}
                           for i, (w, c) in enumerate(sorted(((int(k), v) for k, v in rt['widths'].items())))]},
        {'type': 'dropdown', 'required': True, 'display_name': 'Door width fraction', 'sort_order': 4,
         'option_values': [{'label': f, 'sort_order': i, 'is_default': i == 0} for i, f in enumerate(rt['fractions'])]},
        {'type': 'dropdown', 'required': True, 'display_name': 'Door height (inches)', 'sort_order': 5,
         'option_values': [{'label': inch(h), 'sort_order': i, 'is_default': i == 0, **adjuster(c)}
                           for i, (h, c) in enumerate(sorted(((int(k), v) for k, v in rt['heights'].items())))]},
        {'type': 'dropdown', 'required': True, 'display_name': 'Door height fraction', 'sort_order': 6,
         'option_values': [{'label': f, 'sort_order': i, 'is_default': i == 0} for i, f in enumerate(rt['fractions'])]},
        {'type': 'text', 'required': False, 'display_name': 'Please write the size again to confirm (width then height)',
         'sort_order': 7, 'config': {'text_characters_limited': True, 'text_min_length': 0, 'text_max_length': 60}},
        {'type': 'rectangles', 'required': True, 'display_name': 'Bore for concealed hinges', 'sort_order': 8,
         'option_values': [{'label': b['label'], 'sort_order': i, 'is_default': i == 0, **adjuster(b['addOnCents'])}
                           for i, b in enumerate(rt['bores'])]},
        {'type': 'radio_buttons', 'required': True, 'display_name': 'Do you have questions before these go into production?',
         'sort_order': 9,
         'option_values': [{'label': "No, I'm good", 'sort_order': 0, 'is_default': True},
                           {'label': 'Yes, please contact me', 'sort_order': 1}]},
    ]


def ensure_category(g: Guard) -> int:
    cats = g.get(f'/v3/catalog/categories?name={CATEGORY_NAME.replace(" ", "%20")}&parent_id={PARENT_CATEGORY}&include_fields=name,parent_id')['data']
    if cats:
        print(f'category {CATEGORY_NAME!r} exists: {cats[0]["id"]}')
        return int(cats[0]['id'])
    res = g.write('POST', '/v3/catalog/trees/categories', [{
        'name': CATEGORY_NAME, 'tree_id': TREE_ID, 'parent_id': PARENT_CATEGORY, 'is_visible': True,
        'url': {'path': CATEGORY_URL, 'is_customized': True},
        'description': '<p>Flat slab cabinet doors and drawer fronts cut to your size, in 12 colors, with optional hinge boring.</p>',
        'page_title': 'Custom Cabinet Doors Cut to Size', 'meta_description': META_DESCRIPTION,
    }])
    if res is None:
        return -1  # dry run
    g.refresh_tree_ids()
    return int(res['data'][0]['category_id'])


def jpeg_copies() -> list[tuple[str, str]]:
    """BigCommerce wants JPEG/PNG uploads; write JPEG copies of the webp gallery to a temp dir."""
    out_dir = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'ek-custom-door-images')
    os.makedirs(out_dir, exist_ok=True)
    js = ("const sharp=require('sharp');Promise.all(process.argv.slice(2).map(f=>sharp(f).jpeg({quality:88})"
          ".toFile(process.argv[1]+'/'+require('path').basename(f,'.webp')+'.jpg'))).then(()=>console.log('ok'))")
    files = [os.path.join(IMAGE_DIR, f) for f, _ in IMAGES]
    subprocess.run(['node', '-e', js, out_dir, *files], check=True, cwd=ROOT,
                   env={**os.environ, 'NODE_PATH': os.path.join(ROOT, 'node_modules')}, capture_output=True)
    return [(os.path.join(out_dir, f.replace('.webp', '.jpg')), alt) for f, alt in IMAGES]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()

    g = Guard(apply=args.apply, allow_new_product=True)
    existing = g.get(f'/v3/catalog/products?sku={SKU}&include_fields=name,categories')['data']
    if existing:
        raise GuardRefused(f'product with sku {SKU} already exists on the live store: {existing[0]["id"]}; refusing to create twice')

    rt = rate_table()
    print(f'rate table: base ${dollars(rt["base"])}, {len(rt["widths"])} widths, {len(rt["heights"])} heights, '
          f'{len(rt["fractions"])} fractions, {len(rt["colors"])} colours, {len(rt["bores"])} bore options')

    cat_id = ensure_category(g)
    categories = [c for c in (cat_id,) if c > 0]

    product = {
        'name': NAME, 'sku': SKU, 'type': 'physical', 'price': dollars(rt['base']), 'weight': 50,
        'categories': categories, 'brand_id': BRAND_ID, 'availability': 'available',
        'inventory_tracking': 'none', 'is_visible': True, 'description': DESCRIPTION,
        'page_title': NAME, 'meta_description': META_DESCRIPTION,
        'search_keywords': 'custom door, cabinet door, drawer front, slab door, replacement door, cut to size',
        'custom_url': {'url': URL, 'is_customized': True},
        'custom_fields': [{'name': 'Made in', 'value': 'USA'}, {'name': 'Lead time', 'value': 'Made to order'}],
    }
    res = g.write('POST', '/v3/catalog/products', product)
    pid = int(res['data']['id']) if res else 0
    print(f'product id: {pid or "(dry run)"}')

    # Channel: only the Catalyst channel. A new product is assigned to the default channel (1,
    # the Stencil storefront) on creation; take it off.
    g.write('PUT', '/v3/catalog/products/channel-assignments', [{'product_id': pid, 'channel_id': CHANNEL_ID}])
    if pid:
        assigned = [a['channel_id'] for a in g.get(f'/v3/catalog/products/channel-assignments?product_id:in={pid}')['data']]
        print(f'channels after assignment: {assigned}')
        if 1 in assigned:
            g.write('DELETE', f'/v3/catalog/products/channel-assignments?product_id:in={pid}&channel_id:in=1')
    else:
        print(f'  DRY-RUN  DELETE /v3/catalog/products/channel-assignments?product_id:in=<new>&channel_id:in=1')

    if not pid:
        g.owned_products.add(0)  # dry run: let the modifier and image lines print against id 0
    for i, m in enumerate(modifiers(rt)):
        print(f'modifier {i + 1}: {m["display_name"]!r} {m["type"]} {len(m.get("option_values", []))} values')
        g.write('POST', f'/v3/catalog/products/{pid}/modifiers', m)

    for i, (path, alt) in enumerate(jpeg_copies()):
        g.upload_image(pid, path, alt, is_thumbnail=i == 0, sort_order=i)

    if pid:
        print(f'\nDone. Product {pid}: {URL}')
        print(f'Next: tick category {cat_id} ({CATEGORY_NAME}) in the guest group\'s Category Access; '
              f'then remove Cabinet Hardware ({PARENT_CATEGORY}) from the product if EK does not want it listed there.')


if __name__ == '__main__':
    try:
        main()
    except GuardRefused as e:
        print(f'REFUSED: {e}', file=sys.stderr)
        sys.exit(2)
