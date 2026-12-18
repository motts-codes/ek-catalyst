// Siding, from EK's workbook (EKFO_Siding_Stock_Products.xlsx) and flyer (EKFO Siding Flyer.pdf),
// 18 Dec 2026. Only Concord D4 in its three stock colors is a product (live product 75052, SKU
// COND4 with variants COND4WHITE / COND4DOVER / COND4SAGE, created by
// scripts/live/create-siding-product.py). Every other line, color and the Evolve stone veneer is
// special order: shown for information, no price, quoted by form, phone or in store.
// Swatch hex values were sampled from the flyer and are approximate (the flyer says so too).

export const SIDING_PHONE = { label: 'Call (860) 247-1000, option 2', href: 'tel:8602471000' };
export const SIDING_OUTLET = 'Express Kitchens Factory Outlet, 18 Main St, Bristol, CT 06010';

// The in-stock product. The option / value ids let a color tile open the PDP with that color
// selected (?optionId=valueId); the price is read live from the catalog with this as the fallback.
export const STOCK_PRODUCT = {
  entityId: 75052,
  path: '/concord-d4-vinyl-siding/',
  name: 'Concord D4 Vinyl Siding',
  price: 99.99,
  unit: 'square',
  coverage: '1 square covers 100 sq ft',
  packaging: '12 ft 6 in pieces, 12 per square, 2 squares per box',
  pickup: 'In stock, pick up in Bristol within 48 hours',
  colorOptionId: 182753,
  colors: [
    {
      name: 'Snow White',
      sku: 'COND4WHITE',
      hex: '#fafbf6',
      valueId: 1239362,
      image: 'stock-snow-white',
    },
    {
      name: 'Dover Gray',
      sku: 'COND4DOVER',
      hex: '#bdc8cc',
      valueId: 1239363,
      image: 'stock-dover-gray',
    },
    { name: 'Sage', sku: 'COND4SAGE', hex: '#a0a994', valueId: 1239364, image: 'stock-sage' },
  ],
};

export interface SidingLine {
  name: string;
  profile: string;
  thickness: string;
  texture: string;
}

// In the flyer's order: the column order of the color grid and the rows of the lines table.
export const SIDING_LINES: SidingLine[] = [
  { name: 'Concord D4', profile: 'Double 4" lap', thickness: '.042"', texture: 'Light roughsawn' },
  { name: 'Signature Supreme', profile: 'Double 4" lap', thickness: '.044"', texture: 'Hardwood' },
  { name: 'Sequoia Select', profile: 'Double 4" lap', thickness: '.046"', texture: 'Cedar grain' },
  {
    name: 'Sequoia B&B',
    profile: '7" vertical board and batten',
    thickness: '.048"',
    texture: 'Light roughsawn',
  },
  {
    name: 'Fairhaven Sound',
    profile: '7" single shake',
    thickness: '.085"',
    texture: 'Natural cedar',
  },
  { name: 'Cape Cod', profile: 'Double 5" shingle', thickness: '.075"', texture: '' },
];

export type LeadTime = '2-4' | '4-6' | 'atc';

export const LEAD_LABELS: Record<LeadTime, string> = {
  '2-4': '2–4 wk',
  '4-6': '4–6 wk',
  atc: 'Ask',
};

export interface GridCell {
  lead: LeadTime;
  /** On display at the Bristol outlet. */
  onWall?: boolean;
}

export interface SidingColor {
  name: string;
  hex: string;
  tier: 'classic' | 'premium';
  /** One cell per line in SIDING_LINES order; null where the color is not offered in that line. */
  cells: Array<GridCell | null>;
}

export const SIDING_COLORS: SidingColor[] = [
  {
    name: 'Almond',
    hex: '#ede5d0',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Canyon Clay',
    hex: '#c9bfa4',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Juniper Grove',
    hex: '#a9af8d',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Linen',
    hex: '#eee8dc',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Maize',
    hex: '#f7eac7',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Monterey Sand',
    hex: '#c5ba9e',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Pearl',
    hex: '#dae0e0',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Pebble',
    hex: '#a7957f',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Sandstone',
    hex: '#fcf6e6',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Wicker',
    hex: '#cec0a6',
    tier: 'classic',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: 'atc' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Chesapeake Gray',
    hex: '#7d827c',
    tier: 'premium',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Dark Drift',
    hex: '#837258',
    tier: 'premium',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Harbor Bay',
    hex: '#6b8196',
    tier: 'premium',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Hudson Slate',
    hex: '#6e6b62',
    tier: 'premium',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Meadow Fern',
    hex: '#6f7865',
    tier: 'premium',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Storm',
    hex: '#8e8a7e',
    tier: 'premium',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Windswept Smoke',
    hex: '#5e5e52',
    tier: 'premium',
    cells: [
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Majestic Brick',
    hex: '#6f3a32',
    tier: 'premium',
    cells: [
      null,
      { lead: '4-6' },
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Midnight Surf',
    hex: '#535d5f',
    tier: 'premium',
    cells: [
      null,
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Moonlit Moss',
    hex: '#676b5a',
    tier: 'premium',
    cells: [
      null,
      { lead: '4-6' },
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Rockport Brown',
    hex: '#5f4e46',
    tier: 'premium',
    cells: [
      null,
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '4-6' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Coastal Blue',
    hex: '#3f5f76',
    tier: 'premium',
    cells: [
      null,
      null,
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Espresso',
    hex: '#554535',
    tier: 'premium',
    cells: [
      null,
      null,
      { lead: '2-4', onWall: true },
      { lead: '4-6' },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Iron Ore',
    hex: '#434343',
    tier: 'premium',
    cells: [
      null,
      null,
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Marine Dusk',
    hex: '#2e3a48',
    tier: 'premium',
    cells: [
      null,
      null,
      { lead: '2-4', onWall: true },
      { lead: '2-4', onWall: true },
      { lead: '2-4' },
      { lead: '4-6' },
    ],
  },
  {
    name: 'Smoked Timber',
    hex: '#474036',
    tier: 'premium',
    cells: [null, null, { lead: '4-6' }, { lead: '4-6' }, { lead: '4-6' }, { lead: '4-6' }],
  },
];

export const COLOR_TIERS: Array<{ tier: SidingColor['tier']; label: string }> = [
  { tier: 'classic', label: 'Classic colors' },
  { tier: 'premium', label: 'Premium colors' },
];

export interface StoneStyle {
  name: string;
  sizes: string;
  lead: LeadTime;
  /** Flagged "special-order style" in the flyer (the others are stocked by the maker). */
  specialOrder?: boolean;
  image: string;
  /** Colors offered; Winter Valley is only in two styles. */
  colors: string[];
}

export const STONE_COLORS = [
  { name: 'Morning Aspen', hex: '#8a8478' },
  { name: 'Dune Point', hex: '#9b8a70' },
  { name: 'Phantom Shadow', hex: '#8a8a88' },
  { name: 'Kodiak Mine', hex: '#6a5a4d' },
  { name: 'Winter Valley', hex: '#d8d2c4' },
];

const FOUR = ['Morning Aspen', 'Dune Point', 'Phantom Shadow', 'Kodiak Mine'];
const FIVE = [...FOUR, 'Winter Valley'];

export const STONE_STYLES: StoneStyle[] = [
  {
    name: 'Georgetown Run',
    sizes: '1¾" x 5" to 7" x 10"',
    lead: '2-4',
    image: 'stone-georgetown-run',
    colors: FOUR,
  },
  {
    name: 'District View',
    sizes: '2" x 4" to 2" x 11½"',
    lead: '2-4',
    image: 'stone-district-view',
    colors: FOUR,
  },
  {
    name: 'National True',
    sizes: '4" x 7¾" to 4" x 15½"',
    lead: '2-4',
    image: 'stone-national-true',
    colors: FIVE,
  },
  {
    name: 'Capital Sky',
    sizes: '2" x 4" to 4" x 15½"',
    lead: '4-6',
    specialOrder: true,
    image: 'stone-capital-sky',
    colors: FOUR,
  },
  {
    name: 'Monument Gate',
    sizes: '8" x 12" to 8" x 20"',
    lead: '4-6',
    specialOrder: true,
    image: 'stone-monument-gate',
    colors: FIVE,
  },
];

export const STONE_NOTE =
  'Sold by the full box, about 14.25 sq ft per box. No returns. Winter Valley comes in Monument Gate and National True only.';

export const HOW_MUCH_STEPS = [
  { title: 'Measure each wall', description: 'Height at the corner times width. Add them up.' },
  { title: 'Add gables and dormers', description: 'Triangles: height times half the base.' },
  { title: 'Subtract openings', description: 'Width times height of every window and door.' },
  { title: 'Add 10% for waste', description: 'Divide by 100. One square covers 100 sq ft.' },
];

export const HOW_MUCH_FORMULA =
  'Squares of siding = (walls + gables − windows and doors) × 1.10 ÷ 100';

export const SIDING_FINE_PRINT =
  'Lead times are typical and confirmed on your quote. Swatches are approximate; see the colors on the wall in Bristol before you order. Special-order siding and stone veneer are not returnable.';

// The quote form's product list: every siding line, every stone style, and a way out.
export const QUOTE_LINE_OPTIONS = [
  ...SIDING_LINES.map((line) => ({ label: `${line.name} siding`, value: line.name })),
  ...STONE_STYLES.map((style) => ({ label: `${style.name} stone veneer`, value: style.name })),
  { label: 'Not sure yet', value: 'Not sure yet' },
];

// The quote form, pre-filled with a line (or stone style) and color from a grid cell or card.
export function quoteHref(line?: string, color?: string): string {
  const params = new URLSearchParams();

  if (line) params.set('line', line);
  if (color) params.set('color', color);

  const query = params.toString();

  return `/siding${query ? `?${query}` : ''}#quote`;
}
