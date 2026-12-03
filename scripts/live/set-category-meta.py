#!/usr/bin/env python3
"""
Write SEO page titles and meta descriptions on the Catalyst-tree (tree 3) categories.

None of the 94 categories had either, so every category page fell back to the bare name as
its <title> and inherited the HOME description. Departments and subcategories get hand-written
copy (META below); the 38 cabinet collections get copy generated from the facts the collection
pages already show (door style, colors, construction, programs, lead time; snapshot in
data/collections-facts.json, pulled from the collection metafields on 3 Dec 2026).

The layout appends " - Express Kitchens" to every category title, so titles here carry no brand
and stay short. Descriptions aim for 120-155 characters, US spelling, no prices that move.

Only tree 3 is touched (Guard refuses anything else). Existing titles / descriptions are kept
unless --force. Dry run by default; --apply writes.

  python3 scripts/live/set-category-meta.py            # dry run, prints every change
  python3 scripts/live/set-category-meta.py --apply
  python3 scripts/live/set-category-meta.py --only /cabinets/avon --apply
  python3 scripts/live/set-category-meta.py --markdown docs/CATEGORY-META.md   # the review table
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib.bc_guard import Guard  # noqa: E402

HERE = os.path.dirname(__file__)

# ---------------------------------------------------------------------------------------------
# Departments and subcategories: (page_title, meta_description), keyed by storefront path.
META: dict[str, tuple[str, str]] = {
    '/cabinets': (
        'Kitchen Cabinets, Assembled or RTA',
        'Kitchen cabinets in 100+ door styles and 30+ colors, built in our Connecticut factory. Choose assembled or ready to assemble, with 10x10 pricing shown up front.',
    ),
    # Appliances
    '/appliances': (
        'Kitchen Appliances in Stock in Connecticut',
        'Fridges, ranges, dishwashers, microwaves and laundry from GE, Whirlpool, Samsung, LG and Frigidaire, in stock below retail. Pick up in Bristol, CT in two days.',
    ),
    '/appliances/fridges-freezers': (
        'Refrigerators & Freezers',
        'French door, side-by-side, top and bottom freezer and counter-depth refrigerators in stock in Bristol, CT. Pick up in two days.',
    ),
    '/appliances/ranges-cooktops': (
        'Ranges & Cooktops',
        'Gas, electric and induction ranges and cooktops in 24 and 30 inch widths, in stock in Bristol, CT. Pick up in two days.',
    ),
    '/appliances/dishwashers': (
        'Dishwashers',
        'Built-in dishwashers that fit the standard 24-inch opening, from GE, Whirlpool, Bosch, Samsung and LG. In stock in Bristol, CT; pick up in two days.',
    ),
    '/appliances/microwaves': (
        'Microwaves',
        'Countertop, over-the-range and built-in microwaves in stock in Bristol, CT. Match your range, then pick up in two days.',
    ),
    '/appliances/wall-ovens': (
        'Wall Ovens',
        'Single and double wall ovens in 24 and 30 inch widths, in stock in Bristol, CT. Bake at eye level; pick up in two days.',
    ),
    '/appliances/range-hoods': (
        'Range Hoods',
        'Under-cabinet, wall-mount and insert range hoods matched to your cooktop width, in stock in Bristol, CT. Pick up in two days.',
    ),
    '/appliances/washers-dryers': (
        'Washers & Dryers',
        'Front-load, top-load and stackable washers, dryers and laundry centers in stock in Bristol, CT. Pick up in two days.',
    ),
    '/appliances/garbage-disposals': (
        'Garbage Disposals',
        'Garbage disposals from 1/2 to 1 horsepower, sized to your sink and household, in stock in Bristol, CT. Pick up in two days.',
    ),
    '/appliances/air-conditioning': (
        'Air Conditioners',
        'Window and portable air conditioners sized by room, in stock in Bristol, CT. Pick up in two days.',
    ),
    '/appliances/accessories': (
        'Appliance Accessories',
        'Trim kits, hoses, vents, cords and filters that finish an appliance install, in stock in Bristol, CT alongside the appliances they fit.',
    ),
    # Bath
    '/bath': (
        'Bathroom Vanity Tops, Sinks & Faucets',
        'Vanity tops, side splashes, bathroom sinks, faucets and drains sized to our vanities and stocked in Bristol, CT, so the whole bath arrives in one order.',
    ),
    '/bath/vanity-tops': (
        'Bathroom Vanity Tops',
        'Cultured marble and quartz vanity tops sized to our bathroom vanities, with the sink cut in. In stock in Bristol, CT; ships or picks up with your vanity.',
    ),
    '/bath/bathroom-sinks': (
        'Bathroom Sinks',
        'Vessel, undermount and integrated bathroom sinks that fit our vanity tops. In stock in Bristol, CT, with faucets and drains to match.',
    ),
    '/bath/bathroom-faucets': (
        'Bathroom Faucets',
        'Single-hole, centerset and widespread bathroom faucets in finishes that match our cabinet hardware. In stock in Bristol, CT.',
    ),
    '/bath/side-splashes': (
        'Vanity Side Splashes',
        'Side splashes sold by the piece to match your vanity top, in cultured marble and quartz. In stock in Bristol, CT.',
    ),
    '/bath/drains-accessories': (
        'Bathroom Drains & Accessories',
        'Pop-up drains, P-traps, supply lines and the small parts that make a vanity work, matched to our sinks and faucets. In stock in Bristol, CT.',
    ),
    # Cabinet hardware
    '/cabinet-hardware': (
        'Cabinet Hardware, Tile & Organizers',
        'Handles, knobs, backsplash tile and drawer organizers in finishes that match our cabinet doors. In stock and ships the next business day.',
    ),
    '/cabinet-hardware/handles-knobs': (
        'Cabinet Handles & Knobs',
        'Cabinet pulls and knobs in nickel, brass, black, bronze and chrome from Richelieu, Amerock and Liberty. In stock, ships the next business day.',
    ),
    '/cabinet-hardware/handles-knobs/knobs': (
        'Cabinet Knobs',
        'Cabinet knobs in nickel, brass, black, bronze and chrome, sized for shaker and slab doors. In stock, ships the next business day.',
    ),
    '/cabinet-hardware/handles-knobs/pulls': (
        'Cabinet Pulls & Handles',
        'Bar, cup and arch cabinet pulls in every finish we make doors in, from 3 to 12 inch centers. In stock, ships the next business day.',
    ),
    '/cabinet-hardware/tiles': (
        'Backsplash Tiles',
        'Ceramic, porcelain, glass and stone backsplash tile sold by the square foot, chosen to go with our cabinet colors. In stock in Bristol, CT.',
    ),
    '/cabinet-hardware/tiles/backsplash-tile': (
        'Kitchen Backsplash Tile',
        'Mosaic, subway and marble-look kitchen backsplash tile by the square foot, picked to pair with white, grey and wood cabinets. In stock in Bristol, CT.',
    ),
    '/cabinet-hardware/accessories': (
        'Cabinet Accessories & Organizers',
        'Drawer organizers, pull-outs, trim, fillers and end panels sized to our cabinets, from Rev-A-Shelf and Richelieu. In stock, ships the next business day.',
    ),
    # Closets
    '/closets': (
        'Closet Systems & Organizers',
        'Twelve closet organizer pieces in three colors that fit together. Buy only what your closet needs and put it up in an afternoon. Ships from Connecticut.',
    ),
    # Countertops
    '/countertops': (
        'Kitchen Countertops: Granite, Quartz & Laminate',
        'Granite from $49.99 and quartz from $59.99 per square foot, plus laminate and prefabricated tops, cut to fit your cabinets. The price per foot is up front.',
    ),
    '/countertops/granite': (
        'Granite Countertops from $49.99/sq ft',
        'Natural granite countertops from $49.99 per square foot, every slab one of a kind, cut and polished to fit your kitchen. Get a quote in one business day.',
    ),
    '/countertops/quartz': (
        'Quartz Countertops from $59.99/sq ft',
        'Engineered quartz countertops from $59.99 per square foot. No sealing, stain resistant, in whites, greys and marble looks. Get a quote in one business day.',
    ),
    '/countertops/laminate': (
        'Laminate Countertops',
        'Laminate countertops in the widest range of colors and patterns at the lowest price per foot, cut to length for your kitchen. Get a quote in one business day.',
    ),
    '/countertops/prefabricated': (
        'Prefabricated Countertops',
        'Prefabricated granite and quartz countertops in standard lengths with a finished front edge, ready to install. In stock in Bristol, CT.',
    ),
    '/countertops/prefabricated/granite-prefabricated': (
        'Prefabricated Granite Countertops',
        'Prefab granite countertops in standard lengths with a polished front edge, ready to set on your cabinets. In stock in Bristol, CT, with no slab wait.',
    ),
    '/countertops/prefabricated/quartz-prefabricated': (
        'Prefabricated Quartz Countertops',
        'Prefab quartz countertops in standard lengths with a finished front edge, ready to install. White and grey looks in stock in Bristol, CT.',
    ),
    '/countertops/samples': (
        'Countertop Samples',
        'Granite, quartz and laminate countertop samples to hold against your cabinets in your own light before you decide. Order online, shipped to you.',
    ),
    # Sinks & faucets
    '/sinks-faucets': (
        'Kitchen Sinks & Faucets',
        'Kitchen sinks sized to our sink base cabinets, faucets to match, and the grids, strainers and sprays that finish the job. In stock in Bristol, CT.',
    ),
    '/sinks-faucets/kitchen-sinks': (
        'Kitchen Sinks',
        'Single bowl, double bowl, farmhouse and workstation kitchen sinks in stainless and composite, sized to our sink bases. In stock in Bristol, CT.',
    ),
    '/sinks-faucets/kitchen-sinks/accessories': (
        'Kitchen Sink Accessories',
        'Bottom grids, strainers, cutting boards and drying mats made to fit our kitchen sinks. In stock in Bristol, CT, ships with your sink.',
    ),
    '/sinks-faucets/kitchen-sinks/apron-farmhouse': (
        'Farmhouse Apron Front Sinks',
        'Apron front farmhouse kitchen sinks in fireclay and stainless steel, single and double bowl, sized to our farmhouse sink bases. In stock in Bristol, CT.',
    ),
    '/sinks-faucets/kitchen-sinks/double-bowls': (
        'Double Bowl Kitchen Sinks',
        'Double bowl kitchen sinks in stainless and composite, equal and offset bowls, undermount and drop-in. Sized to our sink bases; in stock in Bristol, CT.',
    ),
    '/sinks-faucets/kitchen-sinks/single-bowl': (
        'Single Bowl Kitchen Sinks',
        'Single bowl kitchen sinks with one wide, deep basin the roasting pan fits flat in. Stainless and composite, undermount and drop-in, in stock in Bristol, CT.',
    ),
    '/sinks-faucets/kitchen-sinks/workstation-sinks': (
        'Workstation Kitchen Sinks',
        'Workstation kitchen sinks with a built-in ledge for cutting boards, colanders and drying racks, so prep stays over the sink. In stock in Bristol, CT.',
    ),
    '/sinks-faucets/kitchen-faucets': (
        'Kitchen Faucets',
        'Pull-down, pull-out, single and double handle kitchen faucets in finishes that match our cabinet hardware. In stock in Bristol, CT.',
    ),
    '/sinks-faucets/accessories': (
        'Sink & Faucet Accessories',
        'Strainers, grids, soap dispensers, side sprays and air gaps for kitchen sinks and faucets. In stock in Bristol, CT, ships with your order.',
    ),
    # Windows
    '/windows': (
        'Replacement & New Construction Windows',
        'Vinyl double hung, slider and hopper windows in stock in Bristol, CT. Double hung replacement windows are $179.99 in almost any size, ready in two days.',
    ),
    '/windows/replacement': (
        'Replacement Windows',
        'Vinyl replacement windows made to fit your existing opening without reframing: double hung, slider and hopper. From $179.99, ready in Bristol, CT in two days.',
    ),
    '/windows/replacement/double-hung-windows': (
        'Double Hung Replacement Windows, $179.99',
        'Double hung replacement windows for $179.99 in almost any size up to 101 united inches. Low-E glass, tilt-in sashes. Ready in Bristol, CT in two days.',
    ),
    '/windows/replacement/hopper-windows': (
        'Hopper Windows',
        'Vinyl hopper windows with Low-E glass for basements and utility rooms, one price for any size. Made to your opening; ready in Bristol, CT in two days.',
    ),
    '/windows/replacement/rep-vinyl-windows': (
        'REP Vinyl Replacement Windows',
        'REP vinyl replacement windows sized to your existing opening, with Low-E glass and a half screen. One price for any size; ready in Bristol, CT in two days.',
    ),
    '/windows/replacement/slider-windows': (
        'Slider Windows',
        'Vinyl slider windows with energy-saving Low-E glass that glide open, no cranks or hinges to break. One price for any size; ready in Bristol, CT in two days.',
    ),
    '/windows/new-construction': (
        'New Construction Windows',
        'New construction vinyl windows with a nailing fin for a brand-new opening. Double hung and slider styles with Low-E glass, in stock in Bristol, CT.',
    ),
    '/windows/sliding-patio-door': (
        'Vinyl Sliding Patio Doors',
        'Crystal 1600 Series white vinyl sliding patio doors with Low-E argon glass and a half screen, in two widths. In stock in Bristol, CT, ready in two days.',
    ),
    '/windows/accessories': (
        'Window Accessories',
        'Screens, locks, balances, trim and other window parts for our vinyl replacement and new construction windows. In stock in Bristol, CT.',
    ),
    # Samples
    '/samples': (
        'Cabinet Door Samples',
        'Order cabinet door samples to see the color and finish in your own kitchen: quarter door, full door and door-and-drawer sets from every collection.',
    ),
    '/samples/quarter-door': (
        'Quarter Door Cabinet Samples',
        'Quarter door cabinet samples: the corner of a real door, the cheapest way to check a color against your walls and floor before you order a kitchen.',
    ),
    '/samples/door': (
        'Full Door Cabinet Samples',
        'Full-size cabinet door samples in every collection and color, so you can see the profile, finish and sheen exactly as it will hang in your kitchen.',
    ),
    '/samples/door-and-drawer': (
        'Door & Drawer Cabinet Samples',
        'Door and drawer front sample sets that show the full look of a collection, door and drawer together, before you commit to a kitchen.',
    ),
}

# ---------------------------------------------------------------------------------------------
# Cabinet collections: generated from data/collections-facts.json.

# Prism lines carry no door style of their own: they are the Star door, painted. Same family.
PRISM_TWIN = {
    'prism-avon': 'Shaker', 'prism-beacon-hill': 'Raised Panel', 'prism-cambridge': 'Shaker',
    'prism-derry': 'Shaker', 'prism-edinburgh': 'Shaker', 'prism-lexington': 'Raised Panel',
    'prism-mero': 'Shaker',
}
BOX = {'Star': 'a plywood box', 'Prism': 'a plywood box', 'Euro Max': 'a plywood box',
       'Euro Value': 'an engineered-board box'}


def family_of(fact: dict) -> str:
    slug = fact['url'].strip('/').split('/')[-1]
    if slug in PRISM_TWIN:
        return PRISM_TWIN[slug]
    style = fact.get('door_style') or ''
    if style.lower().startswith('raised'):
        return 'Raised Panel'
    if style.lower().startswith('recessed'):
        return 'Recessed Panel'
    if style.lower().startswith('slab'):
        return 'Slab'
    return 'Shaker'


def weeks(fact: dict, program: str) -> str:
    raw = (fact.get('delivery') or {}).get(program, '') or ''
    m = re.search(r'(\d+)', raw)
    return m.group(1) if m else ''


def finish_phrase(fact: dict) -> str:
    name = fact['name']
    if 'Manhattan HG' in name:
        return 'high gloss'
    if 'Manhattan PM' in name:
        return 'perfect matte'
    if 'Tribeca' in name:
        return 'textured woodgrain and linen'
    return ''


def collection_meta(fact: dict) -> tuple[str, str]:
    name, line, fam = fact['name'], fact['line'], family_of(fact)
    colors = [c for c in fact.get('colors', []) if c]
    programs = fact.get('programs', [])
    both = 'rta' in programs and 'assembled' in programs
    construction = (fact.get('construction') or 'framed').lower()
    box = BOX.get(line, 'a plywood box').split(' ', 1)[1]  # "plywood box" / "engineered-board box"
    wa, wr = weeks(fact, 'assembled'), weeks(fact, 'rta')

    if len(colors) == 1:
        color = colors[0]
        color_in_name = any(w.lower() in name.lower().split() for w in color.split())
        fam_in_name = name.lower().endswith(fam.lower().split()[-1])
        # Title: colour without its "Painted" prefix, nothing repeated from the name, the programs
        # always; the colour goes if that is the only way to stay near 58 characters.
        color_t = re.sub(r'^Painted ', '', color)
        base = name + ('' if color_in_name else f' {color_t}') + ('' if fam_in_name else f' {fam}')
        tail = ', RTA & Assembled' if both else ', Assembled'
        title = f'{base} Kitchen Cabinets{tail}' if len(base) <= 24 else f'{base} Cabinets{tail}'
        if len(title) > 58 and not color_in_name:
            title = f"{name}{'' if fam_in_name else ' ' + fam} Cabinets{tail}"
        ships = (f'Assembled ships in {wa} weeks, RTA in {wr}.' if both
                 else f'Fully assembled, ships in {wa} weeks.')
        where = '' if color_in_name else f' in {color}'
        desc = (f'{name} {fam.lower()} cabinets{where}: {construction}, {box}, built in '
                f'Connecticut. {ships} Order a door sample first.')
        if len(desc) > 160:
            desc = desc.replace(', built in Connecticut', '')
    elif line == 'Prism':
        title = f'{name} {fam} Cabinets, Assembled'
        if len(title) <= 46:
            title += f', {len(colors)} Colors'
        desc = (f'{name}: the {fam.lower()} door, fully assembled and painted in {len(colors)} colors '
                f'in our Connecticut factory. Ships in {wa} weeks. Order a door sample first.')
    else:
        fin = finish_phrase(fact)
        short_fin = {'textured woodgrain and linen': 'textured', 'perfect matte': 'matte'}.get(fin, fin)
        in_title = f'{short_fin.title()} ' if short_fin and short_fin != 'textured' else ''
        fam_in_name = name.lower().endswith(fam.lower())
        title = f"{name} {in_title}{'' if in_title or fam_in_name else fam + ' '}Cabinets, Assembled"
        if len(title) <= 46:
            title += f', {len(colors)} Colors'
        desc = (f'{name}: frameless {fam.lower()} cabinets in {len(colors)} '
                f'{short_fin + " " if short_fin else ""}finishes, {box}. Fully assembled, ships in '
                f'{wa} weeks. Order a door sample first.')
    return title, desc


# ---------------------------------------------------------------------------------------------
# Arun's review, 3 Dec 2026 (evening): titles of 41 characters or fewer so the storefront's
# " - Express Kitchens" suffix keeps them within 60; no program tail on collections. A None
# description keeps whatever is on the category today. Applied on top of META / the generator.
OVERRIDES: dict[str, tuple[str, str | None]] = {
    # /cabinets is served by the code page (app/.../cabinets/page.tsx carries the same copy); the
    # BigCommerce category mirrors it so the two never disagree.
    '/cabinets': ('Kitchen Cabinet Styles: RTA vs Assembled',
                  'Compare shaker, slab and raised panel kitchen cabinets in 30+ colors, then choose RTA or assembled. See how they differ, lead times and 10x10 prices.'),
    '/cabinets/avon': ('Avon White Shaker Kitchen Cabinets', None),
    '/cabinets/barcelona': ('Barcelona White Shaker Kitchen Cabinets', None),
    '/cabinets/beacon-hill': ('Beacon Hill White Raised Panel Cabinets', None),
    '/cabinets/birmingham': ('Birmingham Driftwood Shaker Cabinets', None),
    '/cabinets/brunswick': ('Brunswick Walnut Recessed Panel Cabinets', None),
    '/cabinets/cambridge': ('Cambridge White Shaker Kitchen Cabinets', None),
    '/cabinets/derry-stratus': ('Derry Stratus Shaker Kitchen Cabinets',
                                'Derry Stratus shaker cabinets in Painted Stratus: framed, plywood box, built in Connecticut. Assembled ships in 3 weeks, RTA in 2. Order a door sample first.'),
    '/cabinets/dover': ('Dover Caramel Shaker Kitchen Cabinets', None),
    '/cabinets/dublin': ('Dublin Espresso Recessed Panel Cabinets', None),
    '/cabinets/edinburgh': ('Edinburgh Stratus Shaker Kitchen Cabinets', None),
    '/cabinets/euro-max-eden': ('Euro Max Eden Grey Wood Slab Cabinets', None),
    '/cabinets/euro-max-madison': ('Euro Max Madison White Slab Cabinets', None),
    '/cabinets/euro-max-manhattan-hg': ('Euro Max Manhattan HG Gloss Cabinets', None),
    '/cabinets/euro-max-manhattan-pm': ('Euro Max Manhattan PM Matte Cabinets', None),
    '/cabinets/euro-max-tribeca-a': ('Euro Max Tribeca A Slab, 30 Colors', None),
    '/cabinets/euro-max-tribeca-b': ('Euro Max Tribeca B Slab, 10 Colors', None),
    '/cabinets/euro-max-tribeca-c': ('Euro Max Tribeca C Slab, 10 Colors', None),
    '/cabinets/euro-max-tribeca-shaker': ('Euro Max Tribeca Shaker, 52 Colors', None),
    '/cabinets/euro-value-eden': ('Euro Value Eden Grey Wood Slab Cabinets', None),
    '/cabinets/euro-value-madison': ('Euro Value Madison White Slab Cabinets', None),
    '/cabinets/euro-value-manhattan-hg': ('Euro Value Manhattan HG Gloss Cabinets', None),
    '/cabinets/euro-value-manhattan-pm': ('Euro Value Manhattan PM Matte Cabinets', None),
    '/cabinets/euro-value-tribeca-a': ('Euro Value Tribeca A Slab, 30 Colors', None),
    '/cabinets/euro-value-tribeca-b': ('Euro Value Tribeca B Slab, 10 Colors', None),
    '/cabinets/euro-value-tribeca-c': ('Euro Value Tribeca C Slab, 10 Colors', None),
    '/cabinets/euro-value-tribeca-shaker': ('Euro Value Tribeca Shaker, 52 Colors',
                                            'Euro Value Tribeca Shaker: frameless shaker cabinets in 52 textured finishes, engineered-board box. Fully assembled, ships in 2 weeks. Order a door sample.'),
    '/cabinets/lasalle': ('Lasalle Bordeaux Raised Panel Cabinets', None),
    '/cabinets/lexington': ('Lexington Vanilla Raised Panel Cabinets', None),
    '/cabinets/mero': ('Mero White Shaker Kitchen Cabinets', None),
    '/cabinets/northampton': ('Northampton Walnut Shaker Cabinets', None),
    '/cabinets/prism-avon': ('Prism Avon Shaker Cabinets, 10 Colors', None),
    '/cabinets/prism-beacon-hill': ('Prism Beacon Hill Raised Panel Cabinets', None),
    '/cabinets/prism-cambridge': ('Prism Cambridge Shaker, 10 Colors', None),
    '/cabinets/prism-derry': ('Prism Derry Shaker Cabinets, 10 Colors', None),
    '/cabinets/prism-edinburgh': ('Prism Edinburgh Shaker, 10 Colors', None),
    '/cabinets/prism-lexington': ('Prism Lexington Raised Panel Cabinets', None),
    '/cabinets/prism-mero': ('Prism Mero Shaker Cabinets, 10 Colors', None),
    '/cabinets/rochelle': ('Rochelle Bordeaux Recessed Panel Cabinets', None),
    '/samples': ('Cabinet Door Samples, First 2 Free',
                 'Order cabinet door samples to see the color and finish in your own kitchen: quarter door, full door and door-and-drawer sets. First two quarter doors free.'),
    '/samples/quarter-door': ('Quarter Door Cabinet Samples',
                              'Quarter door cabinet samples: the corner of a real door, the cheapest way to check a color against your walls and floor before you order a kitchen.'),
    '/samples/door': ('Full Door Cabinet Samples',
                      'Full-size cabinet door samples in every collection and color, so you can see the profile, finish and sheen exactly as it will hang in your kitchen.'),
    '/samples/door-and-drawer': ('Door & Drawer Cabinet Samples',
                                 'Door and drawer front sample sets that show the full look of a collection, door and drawer together, before you commit to a kitchen.'),
    '/windows/sliding-patio-door': ('Vinyl Sliding Patio Doors',
                                    'Crystal 1600 Series white vinyl sliding patio doors with Low-E argon glass and a half screen, in two widths. In stock in Bristol, CT, ready in two days.'),
}


# ---------------------------------------------------------------------------------------------
# Per-program copy for collections (one URL per program since 3 Dec 2026): seo.description_<p>
# metafields. Titles are left to the page's program prefix unless the SEO team sets
# seo.title_<p>; this generator fills descriptions only.
def program_description(fact: dict, program: str) -> str | None:
    if program not in fact.get('programs', []):
        return None
    name, line, fam = fact['name'], fact['line'], family_of(fact)
    colors = [c for c in fact.get('colors', []) if c]
    construction = (fact.get('construction') or 'framed').lower()
    box = BOX.get(line, 'a plywood box').split(' ', 1)[1]
    wk = weeks(fact, program)
    ship = (f'Fully assembled in our Connecticut factory, ships in {wk} weeks.' if program == 'assembled'
            else f'Ready to assemble (RTA): ships flat in {wk} weeks, same doors and finish as assembled, for less.')
    if len(colors) == 1:
        color = colors[0]
        color_in_name = all(w.lower() in name.lower() for w in color.split())
        where = '' if color_in_name else f' in {color}'
        desc = f'{name} {fam.lower()} cabinets{where}: {construction}, {box}. {ship} Order a door sample first.'
    elif line == 'Prism':
        desc = f'{name}: the {fam.lower()} door, painted in {len(colors)} colors. {ship} Order a door sample first.'
    else:
        fin = finish_phrase(fact)
        short = {'textured woodgrain and linen': 'textured', 'perfect matte': 'matte'}.get(fin, fin)
        desc = f'{name}: frameless {fam.lower()} cabinets in {len(colors)} {short + " " if short else ""}finishes, {box}. {ship} Order a door sample first.'
    if len(desc) > 160:
        desc = desc.replace(' in our Connecticut factory', '').replace(', same doors and finish as assembled, for less', '')
    return desc


def upsert_metafield(g, category_id: int, key: str, value: str, existing: dict) -> str:
    """Create or update seo.<key> on a category; returns 'create' | 'update' | 'same'."""
    cur = existing.get(key)
    body = {'namespace': 'seo', 'key': key, 'value': value,
            'permission_set': 'write_and_sf_access',
            'description': 'Per-program page copy for the collection (SEO team)'}
    if cur is None:
        g.write('POST', f'/v3/catalog/categories/{category_id}/metafields', body)
        return 'create'
    if cur['value'] == value:
        return 'same'
    g.write('PUT', f'/v3/catalog/categories/{category_id}/metafields/{cur["id"]}',
            {'value': value})
    return 'update'


def run_program_meta(g, by_url: dict, only: str | None) -> None:
    counts = {'create': 0, 'update': 0, 'same': 0, 'skip': 0}
    for fact in load_facts():
        path = '/' + fact['url'].strip('/')
        if only and path != only:
            continue
        node = by_url.get(path)
        if not node:
            counts['skip'] += 1
            continue
        existing = {m['key']: m for m in g.get_all(f"/v3/catalog/categories/{node['id']}/metafields")
                    if m['namespace'] == 'seo'}
        for program in ('assembled', 'rta'):
            desc = program_description(fact, program)
            if not desc:
                continue
            print(f"{path} [{program}] ({len(desc)}) {desc}")
            counts[upsert_metafield(g, node['id'], f'description_{program}', desc, existing)] += 1
    print(counts)


def load_facts() -> list[dict]:
    with open(os.path.join(HERE, 'data', 'collections-facts.json')) as f:
        return json.load(f)


def all_meta() -> dict[str, tuple[str, str | None]]:
    out: dict[str, tuple[str, str | None]] = dict(META)
    for fact in load_facts():
        out['/' + fact['url'].strip('/')] = collection_meta(fact)
    for path, (title, desc) in OVERRIDES.items():
        out[path] = (title, desc if desc is not None else out.get(path, ('', ''))[1])
    return out


def write_markdown(path: str, meta: dict[str, tuple[str, str]]) -> None:
    lines = ['# Category page titles and meta descriptions',
             '',
             'Written 3 Dec 2026 for the Catalyst-tree categories, which had none. The storefront adds',
             '" - Express Kitchens" to every title. Edit in BigCommerce (category > SEO) or re-run',
             '`scripts/live/set-category-meta.py --force` after changing this script.',
             '',
             '| Path | Title (chars) | Description (chars) |',
             '|---|---|---|']
    for p in sorted(meta):
        t, d = meta[p]
        lines.append(f'| {p} | {t} ({len(t)}) | {d} ({len(d)}) |')
    with open(path, 'w') as f:
        f.write('\n'.join(lines) + '\n')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--force', action='store_true', help='overwrite titles/descriptions already set')
    ap.add_argument('--only', help='one storefront path')
    ap.add_argument('--under', help='only paths starting with this prefix (e.g. /cabinets/)')
    ap.add_argument('--overrides', action='store_true', help='only the paths in OVERRIDES')
    ap.add_argument('--program-meta', action='store_true',
                    help='write seo.description_assembled / seo.description_rta on the collections')
    ap.add_argument('--markdown', help='write the review table to this file and exit')
    a = ap.parse_args()

    meta = all_meta()
    if a.markdown:
        write_markdown(a.markdown, meta)
        print(f'wrote {a.markdown} ({len(meta)} rows)')
        return

    g = Guard(apply=a.apply)
    by_url: dict[str, dict] = {}

    def walk(nodes):
        for n in nodes:
            by_url['/' + n.get('url', '').strip('/')] = n
            walk(n.get('children', []))

    walk(g.get('/v3/catalog/trees/3/categories')['data'])

    if a.program_meta:
        run_program_meta(g, by_url, a.only)
        return

    counts = {'set': 0, 'kept': 0, 'missing': 0}
    batch: list[dict] = []
    for path, (title, desc) in sorted(meta.items()):
        if a.only and path != a.only:
            continue
        if a.under and not path.startswith(a.under):
            continue
        if a.overrides and path not in OVERRIDES:
            continue
        node = by_url.get(path)
        if not node:
            counts['missing'] += 1
            print(f'MISSING on tree 3: {path}')
            continue
        current = g.get(f"/v3/catalog/categories/{node['id']}?include_fields=page_title,meta_description")['data']
        if not a.force and (current.get('page_title') or current.get('meta_description')):
            counts['kept'] += 1
            continue
        if len(title) > 70 or len(desc) > 165:
            print(f'WARN long: {path} title={len(title)} desc={len(desc)}')
        print(f"{'SET' if a.apply else 'would set'} {node['id']:>4} {path}\n      {title}\n      {desc}")
        live_desc = OVERRIDES.get(path, ('', ''))[1] is None and current.get('meta_description')
        batch.append({'category_id': node['id'], 'page_title': title,
                      'meta_description': live_desc or desc})
        counts['set'] += 1
    for i in range(0, len(batch), 50):
        g.write('PUT', '/v3/catalog/trees/categories', batch[i:i + 50])
    print(counts)


if __name__ == '__main__':
    main()
