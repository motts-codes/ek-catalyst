"""Point the Star collections' spec sheets at the client's re-branded PDFs (red logo, 20 Dec 2026).

The PDFs were uploaded to the WebDAV folder product_images/Spec_Sheets/Star Cabinets/{Star, Star RTA}
and are served from the BigCommerce CDN. Only the `assets.spec_sheets` metafield on each collection
category (tree 3, under Cabinets 804) changes; a backup of the previous values is written first.

  python3 scripts/live/set-star-spec-sheets.py            # dry run
  python3 scripts/live/set-star-spec-sheets.py --apply
"""
import argparse, json, os, sys, time, urllib.parse

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

CDN = 'https://cdn11.bigcommerce.com/s-4smdoosoqx/product_images/Spec_Sheets/Star%20Cabinets/'

# category id -> file stem (the client's naming); assembled lives in Star/, RTA in Star RTA/.
STAR = {
    809: 'Avon', 811: 'Beacon Hill', 812: 'Birmingham', 815: 'Derry', 816: 'Dover', 817: 'Dublin',
    818: 'Edinburgh', 840: 'LaSalle', 841: 'Lexington', 842: 'Mero', 844: 'Northampton',
}
RTA_ONLY = {814: 'Cambridge'}  # Cambridge assembled keeps its current sheet


def url(folder: str, name: str) -> str:
    return CDN + urllib.parse.quote(f'{folder}/{name}.pdf')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    g = Guard(apply=args.apply)
    backup = {}
    for cid, stem in {**STAR, **RTA_ONLY}.items():
        mfs = g.get(f'/v3/catalog/categories/{cid}/metafields?namespace=assets&key=spec_sheets').get('data', [])
        current = json.loads(mfs[0]['value']) if mfs else {}
        backup[cid] = current
        new = dict(current)
        new['rta'] = url('Star RTA', f'Star RTA {stem}')
        if cid in STAR:
            new['assembled'] = url('Star', f'Star {stem}')
        if new == current:
            print(f'{cid} {stem}: unchanged'); continue
        print(f'{cid} {stem}:')
        for k in ('assembled', 'rta'):
            if current.get(k) != new.get(k):
                print(f'   {k}: {current.get(k, "")}\n     -> {new[k]}')
        body = {'namespace': 'assets', 'key': 'spec_sheets', 'value': json.dumps(new),
                'permission_set': mfs[0]['permission_set'] if mfs else 'read_and_sf_access'}
        if mfs:
            g.write('PUT', f'/v3/catalog/categories/{cid}/metafields/{mfs[0]["id"]}', body)
        else:
            g.write('POST', f'/v3/catalog/categories/{cid}/metafields', body)
    os.makedirs('scripts/live/backups', exist_ok=True)
    path = f'scripts/live/backups/spec-sheets-{time.strftime("%Y%m%d-%H%M%S")}.json'
    with open(path, 'w') as f:
        json.dump(backup, f, indent=2)
    print('backup of previous values:', path, '| mode:', 'APPLY' if args.apply else 'DRY RUN')


if __name__ == '__main__':
    main()
