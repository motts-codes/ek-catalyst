#!/usr/bin/env python3
"""Write the custom door's PDP content (features/grid metafield on product 75051, Catalyst channel).

Three picture tiles (the usual 3-across card style) plus the four "How to order" steps; copy from EK
(10 Dec 2026), pictures in public/images/custom-doors. Dry-run by default; --apply writes.
"""
import argparse, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'lib'))
from bc_guard import Guard

PRODUCT_ID = 75051
CONTENT = {
    'layout': 'tiles',  # 3-across picture tiles with text below (Arun, 10 Dec 2026); 'rows' = Amazon-style
    'headline': 'Custom Cabinet Doors, Cut to Your Exact Size',
    'description': ('Every EK Kit door is made to order from the measurements you enter, down to 1/16". '
                    'Choose a flat door or a flat drawer front, pick from 12 colors, and decide whether you want it '
                    'pre-drilled for concealed hinges. It\'s an easy way to update kitchen cabinets, bathroom vanities, '
                    'closets, and laundry rooms without replacing the cabinet boxes.'),
    'features': [
        {'title': 'Solid 3/4" Construction',
         'text': ('Each door is built from 3/4"-thick engineered wood with a smooth matte finish. The flat-panel slab '
                  'design suits modern, transitional, and minimalist spaces, and it works with almost any handle or pull.'),
         'image': '/images/custom-doors/card-1-slab-doors.webp'},
        {'title': 'Express Kitchens: Cabinets, Made Direct',
         'text': ('Express Kitchens is a manufacturer-direct kitchen cabinet and countertop company.\n\n'
                  'EK Kit brings that experience to you with custom-cut cabinet doors made in the USA, whether you\'re '
                  'replacing one damaged door or redoing a full room.'),
         'image': '/images/custom-doors/card-2-express-kitchens.webp'},
        {'title': 'Why Choose EK Kit Cabinet Doors?',
         'text': '',
         'bullets': ['Cut to order in 1/16" increments', 'Widths from 6" to 36", heights from 4" to 82"',
                     '3/4" engineered wood construction', 'Flat door or flat drawer front styles',
                     '12 colors, including solid colors and wood grains',
                     'Optional boring for concealed (European) hinges', 'Made in the USA',
                     'For kitchens, bathrooms, closets, laundry rooms, and offices'],
         'image': '/images/custom-doors/card-3-why-ek-kit.webp'},
    ],
    'stepsTitle': 'How to Order in 4 Steps',
    'steps': [
        {'title': 'Measure', 'image': '/images/custom-doors/step-1-measure.webp',
         'text': 'Measure each door, width first, then height. Double-check your sizes, since every door is custom made.'},
        {'title': 'Pick a Style', 'image': '/images/custom-doors/step-2-style.webp',
         'text': 'Choose a flat door or a flat drawer front. Fronts under 5-1/2" tall are made as slab drawer fronts.'},
        {'title': 'Choose Color and Size', 'image': '/images/custom-doors/step-3-color-size.webp',
         'text': 'Pick from 12 colors, enter your size, then type it again to confirm.'},
        {'title': 'Choose Hinge Boring', 'image': '/images/custom-doors/step-4-boring.webp',
         'text': 'No boring, bored for concealed hinges, or bored with hinges included. Plastic screw inserts are not included.'},
    ],
}

ap = argparse.ArgumentParser()
ap.add_argument('--apply', action='store_true')
args = ap.parse_args()
g = Guard(apply=args.apply, allow_new_product=True, owned_products={PRODUCT_ID})
existing = [m for m in g.get(f'/v3/catalog/products/{PRODUCT_ID}/metafields')['data']
            if m['namespace'] == 'features' and m['key'] == 'grid']
value = json.dumps(CONTENT, ensure_ascii=False)
if existing:
    g.write('PUT', f'/v3/catalog/products/{PRODUCT_ID}/metafields/{existing[0]["id"]}', {'value': value})
else:
    g.write('POST', f'/v3/catalog/products/{PRODUCT_ID}/metafields',
            {'namespace': 'features', 'key': 'grid', 'value': value, 'permission_set': 'write_and_sf_access'})
print('applied' if args.apply else 'dry run only (add --apply)')
