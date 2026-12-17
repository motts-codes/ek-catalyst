#!/usr/bin/env python3
"""Make the 12 KBP interior door products purchasable: availability "available" and inventory
tracking off (docs/INTERIOR-DOORS.md). Arun, 17 Dec 2026: "make those doors available and do not
track inventory". EK had variant-level tracking with most variants at zero stock and four products
set to Disabled, so cards said "Call to order" and the cart refused them.

Store-wide fields on existing products: the Guard permits exactly these two values on exactly these
ids (allow_availability_on). Dry-run by default; --apply writes. Idempotent.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'lib'))
from bc_guard import Guard  # noqa: E402

DOORS = [74949, 74950, 74951, 74952, 74953, 74954, 74955, 74956, 74959, 74960, 74961, 74962]
WANT = {'availability': 'available', 'inventory_tracking': 'none'}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    g = Guard(apply=args.apply, allow_availability_on=set(DOORS))
    ids = ','.join(map(str, DOORS))
    rows = g.get(f'/v3/catalog/products?id:in={ids}&include_fields=sku,availability,inventory_tracking&limit=50')['data']
    changed = 0
    for p in sorted(rows, key=lambda p: p['id']):
        cur = {k: p[k] for k in WANT}
        if cur == WANT:
            print(f"  {p['id']} {p['sku']}: already {cur}")
            continue
        print(f"  {p['id']} {p['sku']}: {cur} -> {WANT}")
        g.write('PUT', f"/v3/catalog/products/{p['id']}", dict(WANT))
        changed += 1
    print('APPLIED' if args.apply else 'DRY RUN', f'{changed} of {len(rows)} products')


if __name__ == '__main__':
    main()
