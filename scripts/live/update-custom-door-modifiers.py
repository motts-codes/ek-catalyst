#!/usr/bin/env python3
"""Bring product 75051's modifiers in line with EK's custom door field list (11 Dec 2026).

Changes, in modifier order:
  - width / height fraction stay dropdowns (Arun, 11 Dec 2026: not pills), "0" the default
  - confirm-size text box: required
  - NEW "Hinge side" (Left / Right) after the bore option; not required in BigCommerce, the
    storefront shows it only when a bore is chosen and requires it then
  - "questions before production" keeps its place after hinge side
  - NEW "Have you ordered from us before?" (Yes / No), required
  - NEW "Best contact for this order" and "Freight shipping contact" multi-line text, 1,000
    characters, required
  - NEW custom-order acknowledgment checkbox, required
  - custom field __price_unit = "door" so the price reads "$20.26 / door"
  - height opens on 6" (Arun, 11 Dec 2026): with the old 4" default the "doors need
    5 1/2 in." rule would have greyed out Flat Door on a fresh page

Dry run by default: prints every write. `--apply` sends them. Safe to re-run: existing
modifiers are matched by display name and only changed where they differ.
"""

from __future__ import annotations

import argparse
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

PRODUCT_ID = 75051
TEXT_LIMIT = 1000

ACK_TEXT = 'I understand this is a custom order and cannot be cancelled or returned'
CONTACT = 'Your contact details: name, phone and email of the person ordering'
FREIGHT = 'Delivery contact for the freight carrier: name, phone and delivery address'

# Earlier display names, renamed in place (Arun, 11 Dec 2026: the first wording read oddly).
RENAMES = {
    'Best contact for this order (name, phone, email of the person ordering)': CONTACT,
    'Freight shipping contact (name, phone, delivery address)': FREIGHT,
}

# Final order. Existing modifiers are matched by display name; `new` ones are created.
PLAN = [
    {'name': 'Door or drawer front style', 'sort': 9},
    {'name': 'Color', 'sort': 10},
    {'name': 'Door width (inches)', 'sort': 11},
    {'name': 'Door width fraction', 'sort': 12, 'type': 'dropdown'},
    {'name': 'Door height (inches)', 'sort': 13, 'default': '6"'},
    {'name': 'Door height fraction', 'sort': 14, 'type': 'dropdown'},
    {'name': 'Please write the size again to confirm (width then height)', 'sort': 15, 'required': True},
    {'name': 'Bore for concealed hinges', 'sort': 16},
    {'name': 'Hinge side', 'sort': 17, 'new': {
        'type': 'rectangles', 'required': False,
        'option_values': [{'label': 'Left', 'sort_order': 0}, {'label': 'Right', 'sort_order': 1}]}},
    {'name': 'Do you have questions before these go into production?', 'sort': 18},
    {'name': 'Have you ordered from us before?', 'sort': 19, 'new': {
        'type': 'radio_buttons', 'required': True,
        'option_values': [{'label': 'Yes', 'sort_order': 0}, {'label': 'No', 'sort_order': 1}]}},
    {'name': CONTACT, 'sort': 20, 'new': {
        'type': 'multi_line_text', 'required': True,
        'config': {'text_characters_limited': True, 'text_min_length': 0, 'text_max_length': TEXT_LIMIT}}},
    {'name': FREIGHT, 'sort': 21, 'new': {
        'type': 'multi_line_text', 'required': True,
        'config': {'text_characters_limited': True, 'text_min_length': 0, 'text_max_length': TEXT_LIMIT}}},
    {'name': ACK_TEXT, 'sort': 22, 'new': {
        'type': 'checkbox', 'required': True,
        'config': {'checkbox_label': ACK_TEXT, 'checked_by_default': False}}},
]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()

    g = Guard(apply=args.apply, allow_new_product=True, owned_products={PRODUCT_ID})
    base = f'/v3/catalog/products/{PRODUCT_ID}'
    existing = {m['display_name']: m for m in g.get(f'{base}/modifiers?limit=50')['data']}
    print(f'{len(existing)} modifiers on product {PRODUCT_ID}')

    for old_name, new_name in RENAMES.items():
        cur = existing.pop(old_name, None)
        if cur is None:
            continue
        print(f'PUT  #{cur["id"]} rename {old_name!r} -> {new_name!r}')
        g.write('PUT', f'{base}/modifiers/{cur["id"]}', {'display_name': new_name})
        cur['display_name'] = new_name
        existing[new_name] = cur

    for step in PLAN:
        cur = existing.get(step['name'])
        if cur is None:
            spec = step.get('new')
            if spec is None:
                raise SystemExit(f'expected modifier missing on live product: {step["name"]!r}')
            body = {'display_name': step['name'], 'sort_order': step['sort'], **spec}
            print(f'POST new {spec["type"]} {step["name"]!r} sort {step["sort"]}')
            g.write('POST', f'{base}/modifiers', body)
            continue

        if 'default' in step:
            cur_default = next((v for v in cur['option_values'] if v.get('is_default')), None)
            wanted = next(v for v in cur['option_values'] if v['label'] == step['default'])
            if cur_default is None or cur_default['id'] != wanted['id']:
                print(f'PUT  #{cur["id"]} {step["name"]!r}: default {cur_default and cur_default["label"]!r} -> {step["default"]!r}')
                # BigCommerce allows one default per option: clear the old one before setting the new.
                if cur_default is not None:
                    g.write('PUT', f'{base}/modifiers/{cur["id"]}/values/{cur_default["id"]}', {'is_default': False})
                g.write('PUT', f'{base}/modifiers/{cur["id"]}/values/{wanted["id"]}', {'is_default': True})
        body = {}
        if cur['sort_order'] != step['sort']:
            body['sort_order'] = step['sort']
        if 'type' in step and cur['type'] != step['type']:
            body['type'] = step['type']
        if 'required' in step and cur['required'] != step['required']:
            body['required'] = step['required']
        if not body:
            print(f'ok   #{cur["id"]} {step["name"]!r}')
            continue
        print(f'PUT  #{cur["id"]} {step["name"]!r}: {body}')
        g.write('PUT', f'{base}/modifiers/{cur["id"]}', body)

    fields = {f['name']: f for f in g.get(f'{base}/custom-fields?limit=250')['data']}
    unit = fields.get('__price_unit')
    if unit is None:
        print('POST custom field __price_unit = door')
        g.write('POST', f'{base}/custom-fields', {'name': '__price_unit', 'value': 'door'})
    elif unit['value'] != 'door':
        print(f'PUT  custom field __price_unit: {unit["value"]!r} -> door')
        g.write('PUT', f'{base}/custom-fields/{unit["id"]}', {'name': '__price_unit', 'value': 'door'})
    else:
        print('ok   custom field __price_unit = door')

    print('applied' if args.apply else 'dry run: nothing written (add --apply)')


if __name__ == '__main__':
    main()
