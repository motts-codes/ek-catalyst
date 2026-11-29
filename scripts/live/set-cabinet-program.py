#!/usr/bin/env python3
"""Add the "Program" custom field (Assembled / RTA) to a live cabinet collection's products.

The Catalyst collection page filters ?program=assembled|rta through the BigCommerce facet on a
product custom field named exactly "Program" (docs/CABINET-FACETS.md). The live Stencil catalogue
keeps the two programs as separate products in separate tree-1 categories, with the shared
accessories (mouldings, panels, fillers, samples) in both, so the program is read off category
membership, not the name:

    in the Assembled category only  -> Program = Assembled
    in the RTA category only        -> Program = RTA
    in both                         -> both values (two fields), so it lists under both programs

Additive and idempotent: a product that already has the value is left alone; nothing else on the
product changes (guard: allow_program_field). Dry run by default; --apply writes.

    python3 scripts/live/set-cabinet-program.py --assembled 430 --rta 290            # Avon, dry run
    python3 scripts/live/set-cabinet-program.py --assembled 430 --rta 290 --apply
    python3 scripts/live/set-cabinet-program.py --assembled 628 --rta 0 --apply      # one program only

First run (29 Nov 2026): Avon, 430 Assembled + 290 AVON WHITE RTA.
"""
from __future__ import annotations

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

PROGRESS = os.path.join(os.path.dirname(__file__), 'set-cabinet-program-progress.jsonl')


def products_in(g: Guard, cid: int) -> dict[int, dict]:
    if not cid:
        return {}
    # include=custom_fields brings every product's fields in the same page (250 per call), so no
    # per-product read is needed to know what it already has.
    return {p['id']: p for p in g.get_all(f'/v3/catalog/products?categories:in={cid}'
                                          f'&include=custom_fields&include_fields=name,sku,categories,is_visible')}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--assembled', type=int, required=True, help='tree-1 Assembled category id (0 = none)')
    ap.add_argument('--rta', type=int, required=True, help='tree-1 RTA category id (0 = none)')
    ap.add_argument('--product', type=int, action='append', default=[], help='only these product ids (repeatable)')
    ap.add_argument('--limit', type=int, default=0, help='stop after N products (0 = all)')
    ap.add_argument('--verbose', action='store_true')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    g = Guard(apply=a.apply, allow_program_field=True)
    for cid in (a.assembled, a.rta):
        if cid:
            c = g.get(f'/v3/catalog/categories/{cid}')['data']
            print(f'category {cid}: {c["name"]} ({c.get("url")})')
    asm, rta = products_in(g, a.assembled), products_in(g, a.rta)
    wanted: dict[int, set[str]] = {}
    for pid in asm:
        wanted.setdefault(pid, set()).add('Assembled')
    for pid in rta:
        wanted.setdefault(pid, set()).add('RTA')
    both = sum(1 for v in wanted.values() if len(v) == 2)
    print(f'{len(wanted)} products: {len(asm)} in Assembled, {len(rta)} in RTA, {both} in both')

    counts = {'checked': 0, 'added': 0, 'already': 0, 'products_changed': 0}
    if a.product:
        wanted = {pid: v for pid, v in wanted.items() if pid in a.product}
        print(f'limited to {sorted(wanted)}')
    for n, (pid, want) in enumerate(sorted(wanted.items())):
        if a.limit and n >= a.limit:
            break
        p = asm.get(pid) or rta[pid]
        have = {f['value'] for f in p.get('custom_fields', []) if f['name'] == 'Program'}
        counts['checked'] += 1
        missing = sorted(want - have)
        counts['already'] += len(want & have)
        if not missing:
            if a.verbose:
                print(f'  = {pid} {p["sku"]}: {sorted(have)}')
            continue
        counts['products_changed'] += 1
        for value in missing:
            g.write('POST', f'/v3/catalog/products/{pid}/custom-fields', {'name': 'Program', 'value': value})
            counts['added'] += 1
            if a.apply:
                with open(PROGRESS, 'a') as f:
                    f.write(json.dumps({'product_id': pid, 'sku': p['sku'], 'value': value}) + '\n')
        if a.verbose or not a.apply and counts['products_changed'] <= 5:
            print(f'  + {pid} {p["sku"]}: {missing}')
        if counts['checked'] % 100 == 0:
            print(f'  ... {counts["checked"]} checked', file=sys.stderr)

    print('\n' + ('APPLIED' if a.apply else 'DRY RUN'), json.dumps(counts))


if __name__ == '__main__':
    main()
