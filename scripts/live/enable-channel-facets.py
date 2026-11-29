#!/usr/bin/env python3
"""Enable faceted-search filters on the Catalyst channel (settings, not product data).

BigCommerce's filter list is a full-collection replace: GET the channel's list, flip/append the
named filters, PUT it back (guard: allow_channel_facets, Catalyst channel only). A filter can be
added only once some product carries the custom field (it then appears in /filters/available).

    python3 scripts/live/enable-channel-facets.py --enable Program --enable "Cabinets Width"
    python3 scripts/live/enable-channel-facets.py --enable Program --apply

First run (29 Nov 2026): Program (the cabinet RTA/Assembled split) + Cabinets Width.
"""
from __future__ import annotations

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import CHANNEL_ID, Guard  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--enable', action='append', default=[], metavar='NAME', help='filter display name (repeatable)')
    ap.add_argument('--disable', action='append', default=[], metavar='NAME',
                    help='filter to switch off (BigCommerce allows at most 12 enabled per channel)')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()
    if not a.enable and not a.disable:
        sys.exit('nothing to change')

    g = Guard(apply=a.apply, allow_channel_facets=True)
    current = g.get(f'/v3/settings/search/filters?channel_id={CHANNEL_ID}')['data']
    available = {(f.get('display_name') or f.get('name')): f
                 for f in g.get(f'/v3/settings/search/filters/available?channel_id={CHANNEL_ID}')['data']}
    by_name = {f['display_name']: f for f in current}
    changed = []
    for name in a.disable:
        if name not in by_name:
            sys.exit(f'{name!r} is not a configured filter')
        if by_name[name]['is_enabled']:
            by_name[name]['is_enabled'] = False
            changed.append(f'{name} (disabled)')
        else:
            print(f'  = {name}: already off')
    for name in a.enable:
        if name in by_name:
            if by_name[name]['is_enabled']:
                print(f'  = {name}: already enabled')
                continue
            by_name[name]['is_enabled'] = True
            changed.append(f'{name} (enabled)')
        elif name in available:
            av = available[name]
            current.append({'id': av['id'], 'display_name': name, 'type': av['type'],
                            'display_product_count': True, 'collapsed_by_default': False,
                            'items_to_show': 10, 'sort_by': 'alpha', 'is_enabled': True})
            changed.append(f'{name} (added, {av.get("product_count")} products carry it)')
        else:
            sys.exit(f'{name!r} is neither configured nor available for channel {CHANNEL_ID}')
    if not changed:
        print('nothing to write')
        return
    enabled = sum(1 for f in current if f['is_enabled'])
    print(f'changes: {changed}; {enabled} filters enabled after (max 12)')
    g.write('PUT', f'/v3/settings/search/filters?channel_id={CHANNEL_ID}', current)
    print('APPLIED' if a.apply else 'DRY RUN')


if __name__ == '__main__':
    main()
