#!/usr/bin/env python3
"""Add the "Product Finish" custom field to per-finish cabinet products (Prism).

The live store keeps one tree-1 category per colour (PRISM-AVON CAPPUCCINO, …); Catalyst folds
them into one collection (Prism Avon, 846) whose finish chips narrow the grid on the
"Product Finish" facet (lib/cabinets/cabinet-collection.ts, CABINET_FINISH_ATTRIBUTE_PARAM). So
each product needs Product Finish = the colour's master-list name (attributes.colors on the
Cabinets parent), which is also the key of the collection's finishes.by_finish.

The finish comes from the tree-1 category name: the word(s) after the collection prefix, title
cased, with the master-list spellings applied (STRATUS -> Painted Stratus, WHITE -> Painted
White). The value must exist in the master list or the product is skipped.

Additive and idempotent (guard: allow_finish_values); dry run by default, --apply writes.

    python3 scripts/live/set-cabinet-finish.py --category 599 600 ... --prefix "PRISM-AVON"
    python3 scripts/live/set-cabinet-finish.py --category 600 --prefix "PRISM-AVON" --product 58775 --apply

First run (29 Nov 2026): one B12 per Prism Avon colour as the pilot.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

FIELD = 'Product Finish'
PROGRESS = os.path.join(os.path.dirname(__file__), 'set-cabinet-finish-progress.jsonl')
# Tree-1 colour words -> master-list names where they differ.
ALIASES = {'stratus': 'Painted Stratus', 'white': 'Painted White'}


def cabinets_id() -> int:
    env = open(os.path.join(os.path.dirname(__file__), '..', '..', '.env.local')).read()
    m = re.search(r'^CABINETS_CATEGORY_ID=(\d+)', env, re.M)
    return int(m.group(1)) if m else 863


def finish_for(category_name: str, prefix: str, master: dict[str, str]) -> str | None:
    word = category_name.upper().replace(prefix.upper(), '', 1).strip(' -').lower()
    name = ALIASES.get(word, word.title())
    return master.get(name.lower())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--category', type=int, nargs='+', required=True, help='tree-1 colour category ids')
    ap.add_argument('--prefix', required=True, help='collection prefix in the category name, e.g. "PRISM-AVON"')
    ap.add_argument('--product', type=int, action='append', default=[], help='only these product ids')
    ap.add_argument('--verbose', action='store_true')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    g0 = Guard(apply=False)
    mf = [m for m in g0.get(f'/v3/catalog/categories/{cabinets_id()}/metafields?limit=250')['data']
          if m['namespace'] == 'attributes' and m['key'] == 'colors']
    master = {c['name'].lower(): c['name'] for c in json.loads(mf[0]['value'])}
    g = Guard(apply=a.apply, allow_finish_values=set(master.values()))

    counts = {'checked': 0, 'added': 0, 'already': 0, 'skipped_other_value': 0}
    for cid in a.category:
        cat = g.get(f'/v3/catalog/categories/{cid}')['data']
        finish = finish_for(cat['name'], a.prefix, master)
        if finish is None:
            print(f'!! {cid} {cat["name"]!r}: no master-list colour for it, skipped')
            continue
        # include=custom_fields: the existing fields arrive with the list, no per-product read.
        prods = g.get_all(f'/v3/catalog/products?categories:in={cid}&include=custom_fields&include_fields=name,sku')
        if a.product:
            prods = [p for p in prods if p['id'] in a.product]
        print(f'== {cid} {cat["name"]} -> {FIELD} = {finish!r} ({len(prods)} products)')
        for p in prods:
            counts['checked'] += 1
            have = [f['value'] for f in p.get('custom_fields', []) if f['name'] == FIELD]
            if finish in have:
                counts['already'] += 1
                if a.verbose:
                    print(f'  = {p["id"]} {p["sku"]}')
                continue
            if have:
                counts['skipped_other_value'] += 1
                print(f'  !! {p["id"]} {p["sku"]}: already has {FIELD}={have}, left alone')
                continue
            g.write('POST', f'/v3/catalog/products/{p["id"]}/custom-fields', {'name': FIELD, 'value': finish})
            counts['added'] += 1
            if a.verbose or not a.apply:
                print(f'  + {p["id"]} {p["sku"]}: {finish}')
            if a.apply:
                with open(PROGRESS, 'a') as f:
                    f.write(json.dumps({'product_id': p['id'], 'sku': p['sku'], 'value': finish, 'from': cid}) + '\n')
            if counts['checked'] % 100 == 0:
                print(f'  ... {counts["checked"]} checked', file=sys.stderr)
    print('\n' + ('APPLIED' if a.apply else 'DRY RUN'), json.dumps(counts))


if __name__ == '__main__':
    main()
