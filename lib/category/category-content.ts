// Per-category header copy for the category page (hero text, the points row under it, the heading
// over the subcategory tiles). Keyed by the category's storefront path. Everything is optional: a
// category with no entry uses its BigCommerce name + description and the default points.

import { isPickupOnlyPath, PICKUP_LABEL } from '~/lib/delivery/delivery-message';

import { APPLIANCE_DEPARTMENT_FINISHES, applianceFacetsFor } from './appliance-facets';
import { brandLogo } from './brand-logo';
import { categoryFacetsFor } from './category-facets';

export type CategoryPointIcon =
  'truck' | 'returns' | 'stock' | 'clock' | 'pickup' | 'price' | 'gift' | 'tag' | 'phone' | 'zap';

export interface CategoryPoint {
  icon: CategoryPointIcon;
  label: string;
}

export interface SubcategoryOverride {
  name: string;
  /** Used when BigCommerce has no matching child category yet (e.g. a search). */
  fallbackHref: string;
  image?: { src: string; alt: string };
  /** A flat colour panel instead of a photo (a finish with no swatch image). */
  color?: string;
}

export interface CategoryContent {
  /**
   * The "shop by" tiles, in order, with their photos. Each one links to the BigCommerce child
   * category of the same name when it exists, otherwise to `fallbackHref`. Without this the tiles
   * are the BigCommerce children with their own images.
   */
  subcategories?: SubcategoryOverride[];
  /** More tile rows under the first (e.g. "Shop by finish"); same tile shape, links as given. */
  tileGroups?: Array<{ title: string; items: SubcategoryOverride[]; look?: TileGroupLook }>;
  /** "Shop by brand": equal logo boxes linking to the brand pages. */
  brands?: BrandTile[];
  /** Chip rows after the tiles (widths, finishes). */
  chipGroups?: ChipGroup[];
  /** Overrides the BigCommerce category name in the hero. */
  heading?: string;
  /** Hero panel colour for a top-level category: brand red (default) or black. */
  heroTone?: 'black' | 'red';
  /** A subcategory that is a major landing page gets the full top-level hero instead of the compact one. */
  hero?: 'full';
  /** Overrides the BigCommerce category description in the hero. */
  lede?: string;
  /** What the hero photo should show — used as the placeholder label until an image is set. */
  imageLabel?: string;
  /** Heading over the subcategory tiles. */
  subTitle?: string;
  points?: CategoryPoint[];
  /** Small print at the right end of the points row. */
  fine?: string;
}

const SHIPPED_POINTS: CategoryPoint[] = [
  { icon: 'stock', label: 'In stock' },
  { icon: 'truck', label: 'Free & fast shipping' },
  { icon: 'returns', label: 'Easy returns' },
];

// Windows and appliances are collected, never shipped: the shipping promise and the free-shipping
// small print come off, and the two-day pickup takes its place (client, 15 Nov 2026).
// Handles & Knobs and its sub-categories (Knobs, Pulls) ship free anywhere in the US, so the row
// says so outright and the "$2,500" small print stays off (Arun, 9 Dec 2026).
const HANDLES_POINTS: CategoryPoint[] = [
  { icon: 'stock', label: 'In stock' },
  { icon: 'truck', label: 'Free shipping across US' },
  { icon: 'returns', label: 'Easy returns' },
];

const isHandlesPath = (key: string) => key.startsWith('/cabinet-hardware/handles-knobs');

const PICKUP_ONLY_POINTS: CategoryPoint[] = [
  { icon: 'stock', label: 'In stock' },
  { icon: 'zap', label: PICKUP_LABEL },
  { icon: 'returns', label: 'Easy returns' },
];

// Swatch tiles for the top-level appliances page (public/images/category/tiles/finishes), linking
// to the whole appliance listing narrowed by the finish term.
const applianceFinish = (name: string, term: string, file: string): SubcategoryOverride => ({
  name,
  fallbackHref: `/appliances?term=${encodeURIComponent(term)}`,
  image: { src: `/images/category/tiles/finishes/${file}.webp`, alt: `${name} finish` },
});

// Same list as the sidebar "Finish" group on /appliances, so the two never drift.
const APPLIANCE_FINISH_TILES: SubcategoryOverride[] = APPLIANCE_DEPARTMENT_FINISHES.map((finish) =>
  applianceFinish(finish.label, finish.term, finish.file),
);

const PICKUP_POINTS: CategoryPoint[] = [
  { icon: 'stock', label: 'In stock' },
  { icon: 'pickup', label: 'Pickup from Bristol' },
  { icon: 'clock', label: 'Ready in 2 days' },
];

// Countertops are quoted, not carted: no stock / shipping / returns promises. The points row
// carries the per-square-foot prices and the quote path instead (every countertop category,
// Samples included: on the live store they are "contact for pricing" like the slabs).
const COUNTERTOP_POINTS: CategoryPoint[] = [
  { icon: 'price', label: 'Granite from $49.99 · Quartz from $59.99 per sq ft' },
  { icon: 'clock', label: 'Quotes back within 1 business day' },
  { icon: 'phone', label: 'Or call 860-247-1000 and order by phone' },
];

const isQuotedCountertopPath = (key: string) => key.startsWith('/countertops');

export const DEFAULT_CATEGORY_CONTENT: Required<Pick<CategoryContent, 'subTitle' | 'points'>> &
  Pick<CategoryContent, 'fine'> = {
  subTitle: 'Shop by type',
  points: SHIPPED_POINTS,
  fine: '*Free shipping on orders over $2,500. Conditions apply.',
};

const navImage = (file: string, alt: string) => ({ src: `/images/nav/${file}.webp`, alt });
// 4:3 photo cards made for the "shop by" tiles (800 x 600).
const tileImage = (file: string, alt: string) => ({
  src: `/images/category/tiles/${file}.webp`,
  alt,
});

export interface BrandTile {
  name: string;
  href: string;
  /** Without a logo the tile shows the name. `scale` is an optical nudge (1 = the tile's caps). */
  logo?: { src: string; alt: string; scale?: number };
}

/** Photo tiles (default) or the brand-row-sized swatch boxes with the name on them. */
export type TileGroupLook = 'photo' | 'swatch';

export interface ChipItem {
  label: string;
  href: string;
  /** A colour behind the label's dot (finishes). */
  swatch?: string;
}

/** A row of small link chips under a heading ("Shop by width", "Shop by finish"). */
export interface ChipGroup {
  title: string;
  items: ChipItem[];
  /** `dimension`: a measurement tile (arrow brackets around the value) instead of a pill. */
  look?: 'pill' | 'dimension';
}

const brand = (name: string, file: string, href: string): BrandTile => ({
  name,
  href,
  logo: brandLogo(`${file}.svg`, name),
});

// Appliance brands stocked in Bristol, linking to their BigCommerce brand pages (Maytag has no
// brand record yet, so it searches).
const APPLIANCE_BRANDS: BrandTile[] = [
  brand('GE Appliances', 'ge-appliances', '/ge/'),
  brand('Frigidaire', 'frigidaire', '/frigidaire/'),
  brand('Whirlpool', 'whirlpool', '/whirlpool/'),
  brand('Samsung', 'samsung', '/samsung/'),
  brand('LG', 'lg', '/lg-electronics/'),
  brand('Maytag', 'maytag', '/search?term=maytag'),
  brand('Amana', 'amana', '/amana/'),
  brand('Haier', 'haier', '/haier/'),
];
const handleImage = (file: string, alt: string) => ({
  src: `/images/category/handles/${file}.webp`,
  alt,
});
const search = (term: string) => `/search?term=${encodeURIComponent(term)}`;

// The three replacement-window types: the volume line, so they lead on /windows as well as on
// /windows/replacement. Client photos (15 Nov 2026).
const WINDOW_TYPE_TILES: SubcategoryOverride[] = [
  {
    name: 'Double Hung',
    fallbackHref: '/windows/replacement/double-hung-windows',
    image: tileImage('windows-double-hung', 'White vinyl double-hung window'),
  },
  {
    name: 'Hopper',
    fallbackHref: '/windows/replacement/hopper-windows',
    image: tileImage('windows-hopper', 'White vinyl hopper window, tilted open'),
  },
  {
    name: 'Slider',
    fallbackHref: '/windows/replacement/slider-windows',
    image: tileImage('windows-slider', 'White vinyl slider window'),
  },
  {
    name: 'REP Vinyl',
    fallbackHref: '/windows/replacement/rep-vinyl-windows',
    image: tileImage('windows-rep-vinyl', 'White REP vinyl replacement window'),
  },
];

// Interior doors (tree 3: Interior Doors 899 › Slab Doors 901 / Pre-Hung Doors 900, each with
// Hollow Core / Solid Core / Fire-Rated children; docs/INTERIOR-DOORS.md). Build and core tiles
// are the BigCommerce children. The five styles are one product each per build: on a build or
// core page the style tile goes straight to the product (with the core preselected on a core
// page); on the Interior Doors page, which spans both builds, it searches the listing by the
// style name the product names carry ("Style / Design" is not an enabled facet).
const DOOR_TYPE_TILES: SubcategoryOverride[] = [
  {
    name: 'Slab Doors',
    fallbackHref: '/doors/interior-doors/slab-doors',
    image: navImage('doors-slab-2', 'A white two-panel door slab, standing on its own'),
  },
  {
    name: 'Pre-Hung Doors',
    fallbackHref: '/doors/interior-doors/pre-hung-doors',
    image: navImage('doors-pre-hung-2', 'A white two-panel door ajar in its jamb'),
  },
];

const doorImage = (file: string, alt: string) => ({ src: `/images/pages/doors/${file}.jpg`, alt });

// Hollow / Solid / Fire-Rated under a build page; the names match the BigCommerce children.
const doorCoreTiles = (base: string): SubcategoryOverride[] => [
  {
    name: 'Hollow Core',
    fallbackHref: `${base}/hollow-core`,
    image: doorImage('hollow-core', 'A hollow-core door with its honeycomb core shown'),
  },
  {
    name: 'Solid Core',
    fallbackHref: `${base}/solid-core`,
    image: doorImage('solid-core', 'A solid-core door with its dense core shown'),
  },
  {
    name: 'Fire-Rated',
    fallbackHref: `${base}/fire-rated`,
    image: doorImage('fire-rated', 'A fire-rated door in a steel frame at a garage entry'),
  },
];

type DoorCore = 'Hollow Core' | 'Solid Core';

// One door product: its URL plus the "Choose Your Core" option id and the value id per core it
// is made in, so a core page can open the PDP on that core (`?<optionId>=<valueId>`).
interface DoorProduct {
  url: string;
  option: number;
  cores: Partial<Record<DoorCore, number>>;
}

interface DoorStyle {
  name: string;
  file: string;
  slab: DoorProduct;
  preHung: DoorProduct;
}

// Live products 74949–74960 (slab / pre-hung per style), ids read 17 Dec 2026.
const DOOR_STYLES: DoorStyle[] = [
  {
    name: '1-Panel Shaker',
    file: 'doors-style-1-panel-shaker',
    slab: {
      url: '/kbp-1-panel-shaker-primed-molded-composite-interior-door-slab/',
      option: 179548,
      cores: { 'Hollow Core': 1186826, 'Solid Core': 1186829 },
    },
    preHung: {
      url: '/kbp-1-panel-shaker-interior-door-master/',
      option: 179553,
      cores: { 'Hollow Core': 1186842, 'Solid Core': 1186844 },
    },
  },
  {
    name: '2-Panel Square',
    file: 'doors-style-2-panel-square',
    slab: {
      url: '/kbp-2-panel-square-primed-molded-composite-interior-door-slab/',
      option: 179556,
      cores: { 'Hollow Core': 1186851 },
    },
    preHung: {
      url: '/kbp-2-panel-square-primed-molded-composite-interior-door-prehung/',
      option: 179559,
      cores: { 'Hollow Core': 1186857 },
    },
  },
  {
    name: '2-Panel Shaker',
    file: 'doors-style-2-panel-shaker',
    slab: {
      url: '/kbp-2-panel-shaker-primed-molded-composite-interior-door-slab/',
      option: 179562,
      cores: { 'Hollow Core': 1186863, 'Solid Core': 1186864 },
    },
    preHung: {
      url: '/kbp-2-panel-shaker-primed-molded-composite-interior-door-prehung/',
      option: 179565,
      cores: { 'Hollow Core': 1186872, 'Solid Core': 1186873 },
    },
  },
  {
    name: '3-Panel Craftsman',
    file: 'doors-style-3-panel-craftsman',
    slab: {
      url: '/kbp-3-panel-craftsman-primed-molded-composite-interior-door-slab/',
      option: 179568,
      cores: { 'Solid Core': 1186881 },
    },
    preHung: {
      url: '/kbp-3-panel-craftsman-primed-molded-composite-interior-door-prehung/',
      option: 179571,
      cores: { 'Solid Core': 1186887 },
    },
  },
  {
    name: '6-Panel',
    file: 'doors-style-6-panel',
    slab: {
      url: '/kbp-6-panel-primed-molded-composite-interior-door-slab/',
      option: 179580,
      cores: { 'Hollow Core': 1186905, 'Solid Core': 1186906 },
    },
    preHung: {
      url: '/kbp-6-panel-primed-molded-composite-interior-door-prehung/',
      option: 179583,
      cores: { 'Hollow Core': 1186915, 'Solid Core': 1186916 },
    },
  },
];

const doorStyleTile = (style: DoorStyle, href: string): SubcategoryOverride => ({
  name: style.name,
  fallbackHref: href,
  image: tileImage(style.file, `A white ${style.name.toLowerCase()} interior door`),
});

// Every style, linked by the caller (the Interior Doors page searches, a build page opens the
// product).
const doorStyleGroup = (href: (style: DoorStyle) => string) => ({
  title: 'Shop by style',
  items: DOOR_STYLES.map((style) => doorStyleTile(style, href(style))),
});

// The styles made in one core, each opening its product on that core.
const doorCoreStyleGroup = (build: 'slab' | 'preHung', core: DoorCore) => ({
  title: 'Shop by style',
  items: DOOR_STYLES.flatMap((style) => {
    const product = style[build];
    const valueId = product.cores[core];

    return valueId == null
      ? []
      : [doorStyleTile(style, `${product.url}?${product.option}=${valueId}`)];
  }),
});

const DOOR_POINTS: CategoryPoint[] = [
  { icon: 'stock', label: 'In stock in Bristol' },
  { icon: 'tag', label: 'Primed and paint-ready' },
  { icon: 'pickup', label: 'Pickup from Bristol' },
];

// The kitchen sink types (tree-3 children of Kitchen Sinks), shown on the Kitchen Sinks page
// and as a second row on Sinks & Faucets. Renders by Arun, 800 x 600.
const sinkType = (name: string, slug: string, file: string, alt: string): SubcategoryOverride => ({
  name,
  fallbackHref: `/sinks-faucets/kitchen-sinks/${slug}`,
  image: tileImage(`sinks/${file}`, alt),
});
const SINK_TYPE_TILES: SubcategoryOverride[] = [
  sinkType(
    'Single Bowl',
    'single-bowl',
    'single-bowl',
    'A single bowl stainless steel undermount sink',
  ),
  sinkType(
    'Double Bowl',
    'double-bowls',
    'double-bowl',
    'A double bowl stainless steel undermount sink',
  ),
  sinkType('Farmhouse', 'apron-farmhouse', 'apron-farmhouse', 'A white fireclay farmhouse sink'),
  sinkType(
    'Workstation',
    'workstation-sinks',
    'workstation',
    'A stainless steel workstation sink with a ledge',
  ),
];

const APPLIANCE_TILES: SubcategoryOverride[] = [
  {
    name: 'Fridges & Freezers',
    fallbackHref: search('refrigerator'),
    image: navImage('fridges-freezers', 'Refrigerator'),
  },
  {
    name: 'Ranges & Cooktops',
    fallbackHref: search('range'),
    image: navImage('ranges-cooktops', 'Range'),
  },
  {
    name: 'Dishwashers',
    fallbackHref: search('dishwasher'),
    image: navImage('dishwashers', 'Dishwasher'),
  },
  {
    name: 'Microwaves',
    fallbackHref: search('microwave'),
    image: navImage('microwaves', 'Microwave'),
  },
  {
    name: 'Wall Ovens',
    fallbackHref: search('wall oven'),
    image: navImage('wall-ovens', 'Wall oven'),
  },
  {
    name: 'Range Hoods',
    fallbackHref: search('range hood'),
    image: navImage('range-hoods', 'Range hood'),
  },
  {
    name: 'Washers & Dryers',
    fallbackHref: search('washer'),
    image: navImage('washers-dryers', 'Washer and dryer'),
  },
  {
    name: 'Garbage Disposals',
    fallbackHref: search('garbage disposal'),
    image: navImage('garbage-disposals', 'Garbage disposal'),
  },
  {
    name: 'Air Conditioning',
    fallbackHref: search('air conditioner'),
    image: navImage('air-conditioning', 'Air conditioner'),
  },
  {
    name: 'Accessories',
    fallbackHref: search('appliance accessories'),
    image: navImage('appliance-accessories', 'Appliance accessories'),
  },
];

const STOCKED_POINTS: CategoryPoint[] = [
  { icon: 'stock', label: 'Stocked in Bristol' },
  { icon: 'truck', label: 'Ships in 2 days' },
  { icon: 'pickup', label: 'Free pickup, any order' },
];

// Bath, Sinks & faucets and Cabinet hardware are code pages (app/…/bath etc.) until their
// BigCommerce categories exist at the same URLs; the proxy then routes to the category template,
// which reads the same entries below, so the handover changes nothing the visitor sees.
const CATEGORY_CONTENT: Record<string, CategoryContent> = {
  '/bath': {
    heading: 'Your whole vanity in one order',
    lede: 'Tops, sinks, faucets and side splashes, sized to our vanities so everything fits.',
    imageLabel: 'A bathroom vanity with a quartz top, undermount sink and brushed-nickel faucet',
    points: STOCKED_POINTS,
    subcategories: [
      {
        name: 'Vanity Tops',
        fallbackHref: search('vanity top'),
        image: navImage('vanity-tops', 'Bathroom vanity top'),
      },
      {
        name: 'Bathroom Sinks',
        fallbackHref: search('bathroom sink'),
        image: navImage('bathroom-sinks', 'Bathroom sink'),
      },
      {
        name: 'Bathroom Faucets',
        fallbackHref: search('bathroom faucet'),
        image: navImage('bathroom-faucets', 'Bathroom faucet'),
      },
      {
        name: 'Side Splashes',
        fallbackHref: search('side splash'),
        image: navImage('side-splashes', 'Vanity side splash'),
      },
      // Drains & Accessories: category 868 hidden since 2 Dec 2026 (all 54 products hidden on the
      // live store), so no tile; the search fallback would only find faucets. Restore when EK
      // makes the products visible:
      // { name: 'Drains & Accessories', fallbackHref: search('drain'),
      //   image: navImage('drains-accessories', 'Drain and accessories') },
    ],
  },
  '/sinks-faucets': {
    heading: 'The sink that fits, the first time',
    lede: 'Kitchen sinks sized to our sink cabinets, faucets to match, and the accessories that finish the job.',
    imageLabel: 'A stainless double-bowl sink with a pull-down faucet, in a white shaker kitchen',
    points: STOCKED_POINTS,
    subcategories: [
      {
        name: 'Kitchen Sinks',
        fallbackHref: search('kitchen sink'),
        image: navImage('kitchen-sinks', 'Kitchen sink'),
      },
      {
        name: 'Kitchen Faucets',
        fallbackHref: search('kitchen faucet'),
        image: navImage('kitchen-faucets', 'Kitchen faucet'),
      },
      {
        name: 'Accessories',
        fallbackHref: search('sink accessories'),
        image: navImage('sink-faucet-accessories', 'Sink and faucet accessories'),
      },
    ],
    // Bowl count is the first decision, so the sink types get a row here too; the mined finish
    // and brand rows follow it.
    tileGroups: [{ title: 'Kitchen sinks by type', items: SINK_TYPE_TILES }],
  },
  '/cabinet-hardware/handles-knobs': {
    lede: 'Pulls and knobs in every finish we make doors in.',
    heading: 'Change the handles, change the kitchen',
    // The type tiles filter the category by search term; the finish and brand rows come from the
    // live catalogue (category-facets.json) and filter on the Product Finish field / brand id.
    subTitle: 'Shop by type',
    subcategories: [
      {
        name: 'Pulls',
        fallbackHref: '/cabinet-hardware/handles-knobs?term=pull',
        image: handleImage('pulls', 'Three bar pulls in nickel, brass and black'),
      },
      {
        name: 'Knobs',
        fallbackHref: '/cabinet-hardware/handles-knobs?term=knob',
        image: handleImage('knobs', 'Three knobs in brass, nickel and black'),
      },
    ],
  },
  '/cabinet-hardware': {
    heading: 'Small changes, whole new kitchen',
    lede: 'Handles, knobs, backsplash tile and organizers in finishes that match our doors. Ships next business day.',
    imageLabel: 'Brass handles on a navy shaker door, with a marble backsplash behind',
    points: [
      { icon: 'stock', label: 'Stocked in Bristol' },
      { icon: 'zap', label: 'Ships next business day' },
      { icon: 'pickup', label: 'Free pickup, any order' },
    ],
    subcategories: [
      {
        name: 'Handles & Knobs',
        fallbackHref: search('cabinet handle'),
        image: navImage('handles', 'Cabinet door with a handle'),
      },
      { name: 'Tiles', fallbackHref: search('tile'), image: navImage('tiles', 'Backsplash tiles') },
      {
        name: 'Accessories',
        fallbackHref: search('drawer organizer'),
        image: navImage('accessories', 'Drawer organizer'),
      },
    ],
  },
  '/appliances': {
    brands: APPLIANCE_BRANDS,
    heading: 'Appliances you can take home this week',
    subcategories: APPLIANCE_TILES,
    // The four finishes every kitchen category carries, across all appliances (a matching fridge,
    // range and dishwasher). The rarer finishes stay on the sub-category pages.
    tileGroups: [{ title: 'Shop by finish', look: 'swatch', items: APPLIANCE_FINISH_TILES }],
    lede: 'Fridges, ranges, dishwashers and laundry, in stock below retail. Pick up in Bristol in two days.',
    imageLabel: 'A range and hood in a finished kitchen',
    subTitle: 'Shop by appliance',
    points: [...PICKUP_POINTS, { icon: 'price', label: 'Priced below retail' }],
    fine: undefined,
  },
  // The Doors category page (tree-3 896; the code hub it replaced lived at app/…/doors until
  // 17 Dec 2026). Lists the 12 interior door products; Custom Door (895) is reached from the
  // Kitchen menu and the product itself.
  '/doors': {
    heading: 'Doors that fit, the first time',
    lede: 'Interior doors in stock in Bristol: hollow core, solid core and 20-minute fire-rated, as a slab or pre-hung, every size left- or right-hand, from $59. Measure, order and collect without waiting weeks.',
    imageLabel: 'A white shaker interior door in a hallway',
    subTitle: 'Slab or pre-hung?',
    subcategories: DOOR_TYPE_TILES,
    tileGroups: [doorStyleGroup((style) => `/doors?term=${encodeURIComponent(style.name)}`)],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors': {
    heading: 'Interior doors that fit the first time',
    lede: 'Primed molded composite doors as a slab or pre-hung, in hollow core, solid core and 20-minute fire-rated builds. Every size left- or right-hand, from $59.',
    imageLabel: 'A white shaker interior door in a hallway',
    subTitle: 'Slab or pre-hung?',
    subcategories: DOOR_TYPE_TILES,
    tileGroups: [
      doorStyleGroup((style) => `/doors/interior-doors?term=${encodeURIComponent(style.name)}`),
    ],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/slab-doors': {
    lede: 'The door only, pre-bored for a lockset, to hang in your existing jamb. Hollow core $59, solid core $89, fire-rated $219.',
    imageLabel: 'A white interior door slab leaning on a wall',
    subTitle: 'Shop by core',
    subcategories: doorCoreTiles('/doors/interior-doors/slab-doors'),
    tileGroups: [doorStyleGroup((style) => style.slab.url)],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/pre-hung-doors': {
    lede: 'Hung in an assembled 4-9/16 in. jamb, ready to set in the opening. Hollow core $99, solid core $139, fire-rated $399.',
    imageLabel: 'A pre-hung white interior door in its jamb',
    subTitle: 'Shop by core',
    subcategories: doorCoreTiles('/doors/interior-doors/pre-hung-doors'),
    tileGroups: [doorStyleGroup((style) => style.preHung.url)],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/slab-doors/hollow-core': {
    lede: 'Light and affordable, the standard for bedrooms, closets and most rooms. Every hollow core slab is $59, in four styles and six widths.',
    imageLabel: 'A hollow-core door slab',
    tileGroups: [doorCoreStyleGroup('slab', 'Hollow Core')],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/slab-doors/solid-core': {
    lede: 'Dense for sound control and a solid feel, for bedrooms, baths and offices. Every solid core slab is $89, in four styles.',
    imageLabel: 'A solid-core door slab',
    tileGroups: [doorCoreStyleGroup('slab', 'Solid Core')],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/slab-doors/fire-rated': {
    lede: 'Primed 6-panel slabs with a 20-minute fire rating for the house-to-garage opening. 32 in. and 36 in., left- or right-hand, $219.',
    imageLabel: 'A white six-panel fire-rated door at a garage entry',
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/pre-hung-doors/hollow-core': {
    lede: 'Light and affordable, the standard for bedrooms, closets and most rooms. Every hollow core pre-hung door is $99, in four styles and six widths.',
    imageLabel: 'A hollow-core pre-hung door',
    tileGroups: [doorCoreStyleGroup('preHung', 'Hollow Core')],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/pre-hung-doors/solid-core': {
    lede: 'Dense for sound control and a solid feel, for bedrooms, baths and offices. Every solid core pre-hung door is $139, in four styles.',
    imageLabel: 'A solid-core pre-hung door',
    tileGroups: [doorCoreStyleGroup('preHung', 'Solid Core')],
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/doors/interior-doors/pre-hung-doors/fire-rated': {
    lede: 'Primed 6-panel doors with a 20-minute fire rating, pre-hung in a knock-down jamb for the house-to-garage opening. 32 in. and 36 in., $399.',
    imageLabel: 'A white six-panel fire-rated door at a garage entry',
    points: DOOR_POINTS,
    fine: undefined,
  },
  '/windows': {
    heading: 'New windows without the custom-order wait',
    lede: 'Double hung, sliders and hoppers, in stock in Bristol. Double hung windows are $179.99 in almost any size.',
    imageLabel: 'A white vinyl double-hung window, installed',
    subTitle: 'Shop by window type',
    subcategories: [
      ...WINDOW_TYPE_TILES,
      {
        name: 'New Construction',
        fallbackHref: '/windows/new-construction',
        image: navImage('windows-new-construction', 'New-construction window in a framed wall'),
      },
      {
        name: 'Sliding Patio Door',
        fallbackHref: '/windows/sliding-patio-door',
        // The 4:3 cut of the same render as the nav image, so the tile shows the whole door.
        image: tileImage(
          'windows-sliding-patio-door-2',
          'A white two-panel sliding patio door with a slim handle, seen straight on',
        ),
      },
      {
        name: 'Accessories',
        fallbackHref: '/windows/accessories',
        image: navImage('windows-accessories', 'Window accessories'),
      },
    ],
    points: [...PICKUP_POINTS, { icon: 'price', label: 'Factory-direct pricing' }],
    fine: undefined,
  },
  '/closets': {
    heading: 'Build the closet you keep meaning to sort out',
    lede: 'Two ready-to-assemble systems built from the same 12 pieces: Couture in 12 designer finishes, Viva in white for less. Buy only what your space needs and put it up in an afternoon.',
    imageLabel: 'A reach-in closet with hanging units, a tower and shelves',
  },
  '/cabinets': {
    heading: "The kitchen you've pictured, without the 14-week wait",
    lede: '100+ door styles in 30+ colors, built in our Connecticut factory. Assembled or ready to assemble, same cabinet either way.',
    imageLabel: 'A finished shaker kitchen',
    subTitle: 'Shop by collection',
  },
  '/countertops': {
    heading: 'The surface your kitchen is built around',
    lede: 'Granite, quartz and laminate, cut to fit your cabinets, with the price per square foot up front.',
  },
  '/countertops/granite': {
    heading: 'One of a kind, like your kitchen',
    lede: 'Natural stone, every slab unique. From $49.99 a sq ft.',
  },
  '/countertops/quartz': {
    heading: 'Good looks, no upkeep',
    lede: 'Engineered stone that never needs sealing. From $59.99 a sq ft.',
  },
  '/countertops/laminate': {
    heading: 'The look you want, for less',
    lede: 'The budget choice, in the widest range of colors and patterns.',
  },
  '/countertops/prefabricated': {
    heading: 'Stone tops, ready to go',
    lede: 'Granite and quartz in standard lengths with a finished edge.',
  },
  '/countertops/prefabricated/granite-prefabricated': {
    heading: 'Granite, ready to install',
    lede: 'Standard lengths with a finished front edge.',
  },
  '/countertops/prefabricated/quartz-prefabricated': {
    heading: 'Quartz, ready to install',
    lede: 'Standard lengths with a finished front edge.',
  },
  '/countertops/samples': {
    heading: 'See it in your own light',
    lede: 'Hold the real material against your cabinets before you decide.',
  },
  '/appliances/fridges-freezers': {
    heading: "Room for the whole week's groceries",
    lede: 'French door, side-by-side, top and bottom freezer, and counter-depth.',
  },
  '/appliances/ranges-cooktops': {
    heading: 'Cook the way you like',
    lede: 'Gas, electric and induction, in 24 and 30 inches.',
  },
  '/appliances/dishwashers': {
    heading: 'Less time at the sink',
    lede: 'Built-in, fits the standard 24-inch opening.',
  },
  '/appliances/microwaves': {
    heading: 'Reheat, defrost, done',
    lede: 'Countertop, over-the-range and built-in.',
  },
  '/appliances/wall-ovens': {
    heading: 'Bake at eye level',
    lede: 'Single and double, in 24 and 30 inches.',
  },
  '/appliances/range-hoods': {
    heading: 'Keep the cooking smell in the kitchen',
    lede: 'Under-cabinet, wall-mount and insert, matched to your cooktop.',
  },
  '/appliances/washers-dryers': {
    heading: 'Make laundry day shorter',
    lede: 'Front-load, top-load and stackable pairs.',
  },
  '/appliances/garbage-disposals': {
    heading: 'No more scraping plates into the trash',
    lede: '½ to 1 horsepower, matched to your sink.',
  },
  '/appliances/air-conditioning': {
    heading: "Cool the room you're in",
    lede: 'Window and portable units, sized by room.',
  },
  '/appliances/accessories': {
    heading: 'The parts that finish the install',
    lede: 'Trim kits, hoses, vents and filters.',
  },
  '/windows/replacement': {
    hero: 'full',
    heading: 'Swap old windows without reframing',
    lede: 'Double hung, sliders and hoppers made to fit your existing opening.',
    subTitle: 'Shop by window type',
    subcategories: WINDOW_TYPE_TILES,
  },
  '/windows/replacement/double-hung-windows': {
    heading: '$179.99, almost any size',
    lede: 'Any size up to 101 inches (width + height). A 36 x 60 window is 96, so it qualifies. Energy-saving Low-E glass, and sashes that tilt in for cleaning.',
  },
  '/windows/replacement/slider-windows': {
    heading: 'Glide open, nothing to crank',
    lede: 'Vinyl, energy-saving Low-E glass, no hinges to break.',
  },
  '/windows/replacement/hopper-windows': {
    heading: 'Light and air for the basement',
    lede: 'Vinyl, energy-saving Low-E glass, for basements and utility rooms.',
  },
  '/windows/new-construction': {
    heading: 'Windows for a brand-new opening',
    lede: 'With a nailing fin for framing.',
  },
  '/windows/sliding-patio-door': {
    heading: 'Open the kitchen to the deck',
    lede: 'Crystal 1600 Series vinyl sliding patio doors with Low-E argon glass and a half screen, in two widths, ready for pickup.',
  },
  '/sinks-faucets/kitchen-sinks': {
    heading: 'Big enough for the roasting pan',
    lede: 'Single, double, farmhouse and workstation, sized to our sink cabinets.',
    // Type tiles only on the page (not in the mega menu). Each links to the matching BigCommerce
    // child category once Arun adds it under Kitchen Sinks; until then it searches the category.
    subTitle: 'Shop by type',
    subcategories: [
      ...SINK_TYPE_TILES,
      {
        // Sink-only accessories (grids, strainers, mats). Links to the Sinks & Faucets accessories
        // page until there is an accessories child under Kitchen Sinks.
        name: 'Sink Accessories',
        fallbackHref: '/sinks-faucets/accessories',
        image: tileImage(
          'sinks/accessories',
          'A bottom grid, basket strainer and roll-up drying mat',
        ),
      },
    ],
  },
  '/sinks-faucets/kitchen-faucets': {
    heading: 'Reach every corner of the sink',
    lede: 'Pull-down, pull-out, single and double handle.',
  },
  '/sinks-faucets/accessories': {
    heading: 'Finish the sink',
    lede: 'Strainers, grids, soap dispensers and sprays.',
  },
  '/bath/vanity-tops': {
    heading: 'The top that fits your vanity',
    lede: 'Cultured marble and quartz, sized to our vanities.',
  },
  '/bath/side-splashes': {
    heading: 'Finish the edge',
    lede: 'Sold by the piece to match your top.',
  },
  '/bath/bathroom-sinks': {
    heading: 'Pick your basin',
    lede: 'Vessel, undermount and integrated.',
  },
  '/bath/bathroom-faucets': {
    heading: 'The finishing touch',
    lede: 'Single-hole, centerset and widespread.',
  },
  '/bath/drains-accessories': {
    heading: 'The parts that make it work',
    lede: 'Pop-up drains, traps, supply lines and more.',
  },
  '/cabinet-hardware/tiles': {
    heading: 'Carry the color up the wall',
    lede: 'Ceramic, porcelain, glass and stone, by the square foot.',
  },
  '/cabinet-hardware/accessories': {
    heading: 'Make every drawer earn its keep',
    lede: 'Organizers, trim, fillers and end panels, sized to our cabinets.',
  },
};

// The hero line under each category name: what to expect on the page, in two lines at most on a
// main category and one on a subcategory. Plain ad copy about the products, not about us.
const HERO_LEDES: Record<string, string> = {
  '/countertops':
    'Granite, quartz, laminate and prefabricated tops, measured to your cabinets and quoted to your kitchen.',
  '/countertops/granite': 'Natural stone, every slab unique. From $49.99 a square foot.',
  '/countertops/quartz':
    'Engineered stone, consistent and never needs sealing. From $59.99 a square foot.',
  '/countertops/laminate': 'The budget choice, in the widest range of colors and patterns.',
  '/countertops/prefabricated': 'Granite and quartz in standard lengths with a finished edge.',
  '/countertops/prefabricated/granite-prefabricated':
    'Granite in standard lengths with a finished front edge.',
  '/countertops/prefabricated/quartz-prefabricated':
    'Quartz in standard lengths with a finished front edge.',
  '/countertops/samples': 'Hold the real material in your own light before you decide.',
  '/appliances':
    'Fridges, ranges, hoods, dishwashers and laundry, in stock in Bristol and ready for pickup in two days.',
  '/appliances/fridges-freezers':
    'French door, side-by-side, top and bottom freezer and counter-depth.',
  '/appliances/ranges-cooktops': 'Gas, electric and induction, in 24 and 30 inches.',
  '/appliances/dishwashers': 'Built-in, sized to the standard 24-inch opening.',
  '/appliances/microwaves': 'Countertop, over-the-range and built-in.',
  '/appliances/wall-ovens': 'Single and double, in 24 and 30 inches.',
  '/appliances/range-hoods': 'Under-cabinet, wall-mount and insert, matched to your cooktop.',
  '/appliances/washers-dryers': 'Front-load, top-load and stackable pairs.',
  '/appliances/garbage-disposals': 'Half to one horsepower, sized to your sink.',
  '/appliances/air-conditioning': 'Window and portable units, sized by room.',
  '/appliances/accessories': 'Trim kits, hoses, vents and filters.',
  '/windows':
    'Double hung, sliders and hoppers from stock in Bristol. One price for any replacement size up to 101 united inches.',
  '/windows/replacement': '$179.99 in every size up to 101 united inches.',
  '/windows/replacement/double-hung-windows':
    'Vinyl, Low-E glass, tilt-in sashes. One price for any size.',
  '/windows/replacement/slider-windows':
    'Vinyl, Low-E glass, no cranks or hinges. One price for any size.',
  '/windows/replacement/hopper-windows':
    'Vinyl, Low-E glass, for basements and utility rooms. One price for any size.',
  '/windows/replacement/rep-vinyl-windows':
    'Vinyl replacement windows sized to your existing opening.',
  '/windows/new-construction': 'With a nailing fin, for a brand-new opening.',
  '/windows/sliding-patio-door':
    'White vinyl sliding patio doors with Low-E glass and a half screen.',
  '/windows/accessories': 'Screens, locks, balances and trim for your windows.',
  '/sinks-faucets/kitchen-sinks/single-bowl': 'One wide, deep bowl: the roasting pan fits flat.',
  '/sinks-faucets/kitchen-sinks/double-bowls': 'Wash on one side, rinse or dry on the other.',
  '/sinks-faucets/kitchen-sinks/apron-farmhouse': 'The exposed front that makes the kitchen.',
  '/sinks-faucets/kitchen-sinks/workstation-sinks':
    'A ledge for boards, colanders and racks, so prep stays over the sink.',
  '/sinks-faucets/kitchen-sinks/accessories': 'Grids, strainers and mats made to fit our sinks.',
  '/closets':
    'Two ready-to-assemble systems built from the same 12 pieces: Couture in 12 designer finishes, Viva in white for less. Buy only what your closet needs and put it up in an afternoon.',
  '/bath':
    'Vanity tops, side splashes, sinks, faucets and drains, sized to our vanities and stocked in Bristol.',
  '/bath/vanity-tops': 'Cultured marble and quartz, sized to our vanities.',
  '/bath/side-splashes': 'Sold by the piece to match your top.',
  '/bath/bathroom-sinks': 'Vessel, undermount and integrated.',
  '/bath/bathroom-faucets': 'Single-hole, centerset and widespread.',
  '/bath/drains-accessories': 'Pop-up drains, traps, supply lines and more.',
  '/sinks-faucets':
    'Kitchen sinks sized to our sink bases, faucets to match, and the accessories that finish them.',
  '/sinks-faucets/kitchen-sinks':
    'Single, double, farmhouse and workstation, sized to our sink bases.',
  '/sinks-faucets/kitchen-faucets': 'Pull-down, pull-out, single and double handle.',
  '/sinks-faucets/accessories': 'Strainers, grids, soap dispensers and sprays.',
  '/cabinet-hardware':
    'Handles and knobs, backsplash tile and drawer organizers, in finishes that go with our doors.',
  '/cabinet-hardware/handles-knobs': 'Knobs and pulls in every finish we make doors in.',
  '/cabinet-hardware/tiles': 'Ceramic, porcelain, glass and stone, by the square foot.',
  '/cabinet-hardware/accessories':
    'Organizers, trim, fillers and end panels, sized to our cabinets.',
};

const normalize = (path: string) => `/${path.replace(/^\/+|\/+$/g, '')}`;

// The points row and its small print by family: quoted countertops, pickup-only windows and
// appliances, otherwise whatever the entry says (or the shipped defaults).
function resolvePoints(key: string, base: CategoryContent): CategoryContent {
  // Countertops carry no small print under the points (Arun, 29 Nov 2026); the per-sq-ft note
  // and the quote promise are already in the points themselves.
  if (isQuotedCountertopPath(key) && base.points == null) {
    return { ...base, points: COUNTERTOP_POINTS, fine: base.fine };
  }

  if (isPickupOnlyPath(key)) {
    return { ...base, points: base.points ?? PICKUP_ONLY_POINTS, fine: base.fine };
  }

  if (isHandlesPath(key)) {
    return { ...base, points: base.points ?? HANDLES_POINTS, fine: base.fine ?? '' };
  }

  return base;
}

// What the live catalogue holds per category, unless the entry authors its own rows: appliance
// sub-categories get kinds, widths, finishes and brands (appliance-facets.json); the other
// non-cabinet categories get finishes and brands (category-facets.json). An empty mined row is
// left off rather than rendered empty.
function withCatalogFacets(key: string, base: CategoryContent): CategoryContent {
  const facets = key.startsWith('/appliances/') ? applianceFacetsFor(key) : categoryFacetsFor(key);

  if (!facets) return base;

  const tileGroups = [...(base.tileGroups ?? []), ...facets.tileGroups];
  const chipGroups = base.chipGroups ?? facets.chipGroups;
  const brands = base.brands ?? facets.brands;

  return {
    ...base,
    tileGroups: tileGroups.length > 0 ? tileGroups : undefined,
    chipGroups: chipGroups.length > 0 ? chipGroups : undefined,
    brands: brands.length > 0 ? brands : undefined,
  };
}

export function getCategoryContent(path: string): CategoryContent {
  const key = normalize(path);
  const base = CATEGORY_CONTENT[key] ?? {};
  const content = withCatalogFacets(key, resolvePoints(key, base));
  // The authored lede (client copy, Oct 2026) wins; HERO_LEDES is the older fallback set.
  const lede = content.lede ?? HERO_LEDES[key];

  return lede ? { ...content, lede } : content;
}

// Hero photos by category path (public/images/category/heroes; 1424×640 for a category, 1424×380
// for a subcategory — both 2× of the hero panel). Used when BigCommerce has no category image.
const heroImage = (file: string, alt: string) => ({
  src: `/images/category/heroes/${file}.webp`,
  alt,
});

const HERO_IMAGES: Record<string, { src: string; alt: string }> = {
  '/appliances': heroImage(
    'cat-appliances',
    'A white kitchen with a stainless fridge, range and hood beside an oak island',
  ),
  '/bath': heroImage('cat-bath', 'A vanity with a white top, sink and faucet'),
  '/cabinets': heroImage('cat-cabinets', 'A finished shaker kitchen'),
  '/closets': heroImage('cat-closets', 'A fitted closet with shelves and hanging rails'),
  '/closets/couture-rta': heroImage(
    'sub-closets-couture-rta',
    'A walk-in closet in warm wood with lit shelves, hanging rails and drawers',
  ),
  '/closets/viva-rta': heroImage(
    'sub-closets-viva-rta',
    'A white walk-in closet with hanging rails, shelves and an island with drawers',
  ),
  '/countertops': heroImage('cat-countertops', 'A stone countertop on an island'),
  '/doors': heroImage('cat-doors', 'An interior door in a hallway'),
  '/doors/interior-doors': heroImage('cat-doors', 'An interior door in a hallway'),
  '/doors/interior-doors/slab-doors': heroImage('cat-doors', 'An interior door in a hallway'),
  '/doors/interior-doors/pre-hung-doors': heroImage('cat-doors', 'An interior door in a hallway'),
  '/doors/interior-doors/slab-doors/hollow-core': heroImage(
    'cat-doors',
    'An interior door in a hallway',
  ),
  '/doors/interior-doors/slab-doors/solid-core': heroImage(
    'cat-doors',
    'An interior door in a hallway',
  ),
  '/doors/interior-doors/slab-doors/fire-rated': heroImage(
    'cat-doors',
    'An interior door in a hallway',
  ),
  '/doors/interior-doors/pre-hung-doors/hollow-core': heroImage(
    'cat-doors',
    'An interior door in a hallway',
  ),
  '/doors/interior-doors/pre-hung-doors/solid-core': heroImage(
    'cat-doors',
    'An interior door in a hallway',
  ),
  '/doors/interior-doors/pre-hung-doors/fire-rated': heroImage(
    'cat-doors',
    'An interior door in a hallway',
  ),
  '/siding': heroImage('cat-siding', 'Siding on a house exterior'),
  '/sinks-faucets': heroImage('cat-sinks-faucets', 'A kitchen sink with a pull-down faucet'),
  '/windows': heroImage('cat-windows', 'Windows in a bright room'),
  '/appliances/air-conditioning': heroImage('sub-air-conditioning', 'An air conditioner'),
  '/appliances/accessories': heroImage('sub-appliance-accessories', 'Appliance accessories'),
  '/appliances/dishwashers': heroImage('sub-dishwashers', 'A dishwasher'),
  '/appliances/fridges-freezers': heroImage('sub-fridges-freezers', 'A refrigerator'),
  '/appliances/garbage-disposals': heroImage('sub-garbage-disposals', 'A garbage disposal'),
  '/appliances/microwaves': heroImage('sub-microwaves', 'A microwave'),
  '/appliances/range-hoods': heroImage('sub-range-hoods', 'A range hood'),
  '/appliances/ranges-cooktops': heroImage('sub-ranges-cooktops', 'A range and cooktop'),
  '/appliances/wall-ovens': heroImage('sub-wall-ovens', 'A wall oven'),
  '/appliances/washers-dryers': heroImage('sub-washers-dryers', 'A washer and dryer'),
  '/bath/bathroom-faucets': heroImage('sub-bathroom-faucets', 'A bathroom faucet'),
  '/bath/bathroom-sinks': heroImage('sub-bathroom-sinks', 'A bathroom sink'),
  '/bath/drains-accessories': heroImage('sub-drains-accessories', 'A drain and accessories'),
  '/bath/side-splashes': heroImage('sub-side-splashes', 'A vanity side splash'),
  '/bath/vanity-tops': heroImage('sub-vanity-tops', 'A vanity top'),
  '/cabinet-hardware/accessories': heroImage('sub-cabinet-accessories', 'Cabinet accessories'),
  // The parent has no photo of its own yet; the handles shot stands in until one arrives.
  '/cabinet-hardware': heroImage('sub-handles', 'Brass handles on a navy shaker door'),
  '/cabinet-hardware/handles-knobs': heroImage('sub-handles', 'Cabinet handles'),
  '/cabinet-hardware/handles-knobs/knobs': heroImage(
    'sub-knobs',
    'Round brushed-nickel knobs on white shaker cabinet doors and drawers',
  ),
  '/cabinet-hardware/handles-knobs/pulls': heroImage(
    'sub-pulls',
    'Brushed-brass bar pulls on white shaker drawers',
  ),
  '/cabinet-hardware/tiles': heroImage(
    'sub-backsplash-tiles',
    'A beige stone mosaic backsplash under white shaker cabinets with brass pulls',
  ),
  '/cabinet-hardware/tiles/backsplash-tile': heroImage(
    'sub-backsplash-tiles',
    'A beige stone mosaic backsplash under white shaker cabinets with brass pulls',
  ),
  '/countertops/granite': heroImage('sub-granite', 'A granite countertop'),
  '/countertops/laminate': heroImage('sub-laminate', 'A laminate countertop'),
  '/countertops/prefabricated': heroImage('sub-prefabricated', 'A prefabricated countertop'),
  '/countertops/prefabricated/granite-prefabricated': heroImage(
    'sub-prefab-granite',
    'A speckled white granite countertop with a matching backsplash on white cabinets',
  ),
  '/countertops/prefabricated/quartz-prefabricated': heroImage(
    'sub-prefab-quartz',
    'A white quartz countertop with soft grey veining on white cabinets',
  ),
  '/countertops/quartz': heroImage('sub-quartz', 'A quartz countertop'),
  '/countertops/samples': heroImage(
    'sub-countertop-samples',
    'Five countertop samples standing on a white marble island',
  ),
  '/sinks-faucets/accessories': heroImage('sub-sink-accessories', 'Sink accessories'),
  '/sinks-faucets/kitchen-faucets': heroImage('sub-kitchen-faucets', 'A kitchen faucet'),
  '/sinks-faucets/kitchen-sinks': heroImage('sub-kitchen-sinks', 'A kitchen sink'),
  '/sinks-faucets/kitchen-sinks/single-bowl': heroImage(
    'sub-single-bowl',
    'A single bowl stainless sink with a bottom grid and a plate on it',
  ),
  '/sinks-faucets/kitchen-sinks/double-bowls': heroImage(
    'sub-double-bowls',
    'A double bowl stainless sink in a white kitchen island',
  ),
  '/sinks-faucets/kitchen-sinks/apron-farmhouse': heroImage(
    'sub-apron-farmhouse',
    'A stainless apron-front farmhouse sink with a bowl of lemons beside it',
  ),
  '/sinks-faucets/kitchen-sinks/workstation-sinks': heroImage(
    'sub-workstation-sinks',
    'A workstation sink with a cutting board and colander on its ledge',
  ),
  '/sinks-faucets/kitchen-sinks/accessories': heroImage(
    'sub-kitchen-sink-accessories',
    'A sink with a roll-up drying mat and a bottom grid',
  ),
  '/windows/accessories': heroImage('sub-window-accessories', 'Window accessories'),
  '/windows/new-construction': heroImage(
    'sub-windows-new-construction',
    'A new-construction window',
  ),
  '/windows/replacement': heroImage('sub-windows-replacement', 'A replacement window'),
  '/windows/replacement/double-hung-windows': heroImage(
    'sub-double-hung-windows',
    'Two white double-hung windows in a sage living room, looking onto a garden',
  ),
  '/windows/replacement/slider-windows': heroImage(
    'sub-slider-windows',
    'A white slider window over a kitchen sink with sage green cabinets',
  ),
  '/windows/replacement/hopper-windows': heroImage(
    'sub-hopper-windows',
    'A frosted hopper window tilted open above a bathtub',
  ),
  '/windows/replacement/rep-vinyl-windows': heroImage(
    'sub-rep-vinyl-windows',
    'White vinyl replacement windows either side of a sliding patio door in a bright empty room',
  ),
  '/windows/sliding-patio-door': heroImage(
    'sub-windows-sliding-patio-door',
    'A white sliding patio door opening from a dining room onto a deck',
  ),
};

// "Shop by" tile photos for subcategories that have no image in BigCommerce and no mega-menu
// tile of the same name, keyed by category path.
const SUBCATEGORY_TILE_IMAGES: Record<string, { src: string; alt: string }> = {
  // Closets (10 Dec 2026): EK's renders — Couture in light oak, Viva in white.
  '/closets/couture-rta': tileImage(
    'closets-couture-rta',
    'Couture RTA closet unit in light oak with a hanging rod and shelves',
  ),
  '/closets/viva-rta': tileImage(
    'closets-viva-rta',
    'Viva RTA closet unit in white with a hanging rod and shelves',
  ),
  '/countertops/samples': tileImage(
    'countertop-samples',
    'Five countertop samples fanned out: white marble, cream, grey, speckled granite and charcoal',
  ),
  '/cabinet-hardware/tiles/backsplash-tile': tileImage(
    'backsplash-tile',
    'A white and grey marble mosaic backsplash tile sheet in a geometric lattice pattern',
  ),
  '/countertops/prefabricated/granite-prefabricated': tileImage(
    'prefab-granite',
    'A prefabricated granite countertop slab, speckled white, grey and black',
  ),
  '/countertops/prefabricated/quartz-prefabricated': tileImage(
    'prefab-quartz',
    'A prefabricated quartz countertop slab, white with soft grey veining',
  ),
};

// The "shop by" tile photo for a subcategory path, if one is supplied here.
export function tileImageFor(path: string): { src: string; alt: string } | undefined {
  return SUBCATEGORY_TILE_IMAGES[`/${path.split('/').filter(Boolean).join('/')}`];
}

// The hero photo for a category path ("/bath/", "/countertops/granite"), if one is supplied.
export function heroImageFor(path: string): { src: string; alt: string } | undefined {
  return HERO_IMAGES[`/${path.split('/').filter(Boolean).join('/')}`];
}

// Hero photos for the code-owned pages, keyed the same way.
export const CODE_PAGE_HERO_IMAGES = {
  cabinets: HERO_IMAGES['/cabinets'],
  doors: HERO_IMAGES['/doors'],
  siding: HERO_IMAGES['/siding'],
  quickShip: heroImage('sub-quick-ship', 'Cabinets wrapped on a pallet, ready to ship'),
} as const;
