import type { CabinetMapImage } from '@/vibes/soul/sections/cabinet-map';
import type { PageAction } from '@/vibes/soul/sections/page-kit';
import { dollars, type EstimatorRow, LINES } from '~/lib/estimator/ten-by-ten';
import { TEN_BY_TEN_LINEAR_FEET } from '~/lib/estimator/ten-by-ten-constants';
import { ESTIMATOR_HREF, FREE_DESIGN_HREF } from '~/lib/home/home-content';

// /resources/ten-by-ten-kitchen: Arun's copy of 25 Oct 2026. The cabinet list and every price
// come from the estimator's data (lib/estimator), so this page and the estimator can't drift.

export const TEN_BY_TEN_PAGE_HREF = '/resources/ten-by-ten-kitchen';
export const PRICES_AS_OF = 'October 16, 2026';

export const TEN_BY_TEN_META = {
  title: 'What is a 10×10 kitchen?',
  description:
    'A 10×10 is the standard sample kitchen for comparing cabinet prices: two 10-foot walls in an L, 13 cabinets. See what is in it and how to scale it to your room.',
};

export const TEN_BY_TEN_HERO = {
  kicker: 'What is a 10×10 kitchen?',
  title: 'The kitchen behind every price',
  description:
    'When you see a kitchen cabinet price, it’s almost always for the same sample room: two 10-foot walls in an L shape, about 20 feet of cabinets. It’s called a 10×10, and the whole industry uses it to compare prices. Every 10×10 price on our site is that kitchen, cabinets only, in that collection. Ours has 13 cabinets.',
  image: {
    src: '/images/estimator/ten-by-ten-hero.jpg',
    alt: 'A bright white shaker kitchen with an island, pendant lights and a built-in fridge',
  },
  imageLabel: 'A white shaker kitchen',
  actions: [
    { label: 'Price my kitchen', href: ESTIMATOR_HREF, primary: true },
    { label: 'Browse collections', href: '/cabinets/assembled-cabinets', style: 'outline' },
  ] satisfies PageAction[],
};

export const TEN_BY_TEN_LIST = {
  kicker: 'What’s in it',
  title: 'The 13 cabinets in our 10×10',
  description:
    'The same 13 cabinets, priced in every door style, so the only thing that changes is the door and the line. Hover a number to see the cabinet.',
};

// The numbers on the renders. Two 21" walls share the number 7, so 12 lines make 13 cabinets.
export const TEN_BY_TEN_MAP_ITEMS = [
  { n: 1, label: '12" base cabinet' },
  { n: 2, label: '15" base cabinet' },
  { n: 3, label: '18" base cabinet' },
  { n: 4, label: '36" sink base cabinet' },
  { n: 5, label: 'Blind corner base cabinet' },
  { n: 6, label: '12" wall cabinet' },
  { n: 7, label: '21" wall cabinet (two of them)' },
  { n: 8, label: '39" wall cabinet' },
  { n: 9, label: 'Diagonal corner wall cabinet' },
  { n: 10, label: 'Bridge cabinet over the range hood' },
  { n: 11, label: 'Bridge cabinet over the fridge' },
  { n: 12, label: '3" base filler' },
];

// Marker positions, percent of each render's width and height. Approximate: the renders are
// illustrations, not to-scale plans. Nudge here when a number sits off its cabinet.
// Where the numbers sit on EK's two numbered renders, as percent of width and height. The single
// wall has no corner pieces (5 and 9), so those two numbers appear on the L only.
export const TEN_BY_TEN_MAP_IMAGES: [CabinetMapImage, CabinetMapImage] = [
  {
    src: '/images/estimator/l-shaped-numbered.jpg',
    name: 'L-Shaped',
    alt: 'The 10×10 kitchen as an L, each cabinet numbered',
    width: 2352,
    height: 1760,
    markers: [
      { n: 11, x: 29.3, y: 29.7 },
      { n: 7, x: 37.1, y: 30.7 },
      { n: 10, x: 43.2, y: 25 },
      { n: 6, x: 49.3, y: 26.2 },
      { n: 9, x: 55, y: 25.2 },
      { n: 7, x: 62.3, y: 27.9 },
      { n: 8, x: 72.2, y: 32.8 },
      { n: 3, x: 39.2, y: 53.1 },
      { n: 1, x: 50, y: 49.5 },
      { n: 5, x: 52.7, y: 44.5 },
      { n: 12, x: 55.5, y: 49.7 },
      { n: 4, x: 60, y: 50.1 },
      { n: 2, x: 71.4, y: 58.2 },
    ],
  },
  {
    src: '/images/estimator/single-wall-numbered.jpg',
    name: 'Straight',
    offsetY: 50,
    alt: 'The same cabinets along a single wall, each cabinet numbered',
    width: 2720,
    height: 1536,
    markers: [
      { n: 11, x: 15.4, y: 21.1 },
      { n: 6, x: 30.7, y: 33.7 },
      { n: 8, x: 46, y: 30 },
      { n: 7, x: 62.2, y: 33.7 },
      { n: 10, x: 74.2, y: 23.5 },
      { n: 7, x: 86.1, y: 33.7 },
      { n: 12, x: 25.9, y: 82.8 },
      { n: 1, x: 31, y: 82.8 },
      { n: 4, x: 45.9, y: 84 },
      { n: 3, x: 62.2, y: 84 },
      { n: 2, x: 88.5, y: 84 },
    ],
  },
];

export const TEN_BY_TEN_COVERS = {
  title: 'What the price covers',
  included: {
    title: 'Included',
    body: 'The 13 cabinets above, in the door style, color and line you choose. Every cabinet comes with soft-close hinges and dovetail drawer boxes. Assembled prices include factory assembly.',
  },
  excluded: {
    title: 'Not included',
    body: 'Countertops, appliances, the sink, knobs and pulls, crown molding and other trim, finished end panels, extra fillers, organizers and pull-outs, delivery, tax and installation.',
    note: 'In Connecticut, installation is available on showroom orders.',
  },
};

const EXAMPLE_FEET = 30;
const roughly = (n: number) => dollars(Math.round(n / 100) * 100);

// The worked example under the "How to use" steps: an assembled Avon 10×10 at today's price, its
// per-foot rate, and a 30-foot kitchen. `rows` is the live price table (lib/estimator/live-prices.ts).
export function tenByTenHowFootnote(rows: EstimatorRow[]): string {
  const avon = rows.find((r) => r.program === 'Framed Star Assembled' && r.door === 'Avon');
  const price = avon?.current ?? 0;
  const perFoot = price / TEN_BY_TEN_LINEAR_FEET;

  return `* An assembled Avon 10×10 is ${dollars(price)}, or about ${dollars(perFoot)} per foot. For a kitchen with ${EXAMPLE_FEET} feet of cabinets, that’s roughly ${roughly(perFoot * EXAMPLE_FEET)} in cabinets.`;
}

export const TEN_BY_TEN_HOW = {
  title: 'How to use a 10×10 price',
  steps: [
    {
      icon: 'compare',
      title: 'Compare styles.',
      body: 'Every door style is priced on the same 13 cabinets, so a higher 10×10 price means a pricier door or line, not more cabinets.',
    },
    {
      icon: 'scale',
      title: 'Scale it to your room.',
      body: `Cabinet cost follows the length of your cabinet run. Divide the 10×10 price by ${TEN_BY_TEN_LINEAR_FEET} for a price per foot, then multiply it by your own run. The estimator does this for you.*`,
    },
    {
      icon: 'quote',
      title: 'Get the real number.',
      body: 'An island, a pantry or extra trim changes the total. A designer prices your exact layout for free.',
    },
  ],
  actions: [
    { label: 'Price my kitchen', href: ESTIMATOR_HREF, primary: true },
    { label: 'Book a free design consult', href: FREE_DESIGN_HREF, primary: false },
  ],
} as const;

// The lowest 10×10 price in a program, as "$2,370"; "n/a" when the program isn't sold.
function fromPrice(rows: EstimatorRow[], program: string): string {
  const prices = rows.filter((r) => r.program === program).map((r) => r.current);

  return prices.length > 0 ? dollars(Math.min(...prices)) : 'n/a';
}

// The lines table, priced from the live table (today's prices, sale prices where active).
export function tenByTenLines(rows: EstimatorRow[]) {
  const from = (program: string) => fromPrice(rows, program);

  return {
    title: 'The 10×10, priced across the lines',
    description:
      'These are the lowest 10×10 prices in each line. Every collection shows its own 10×10 price.',
    columns: ['Line', 'Construction', 'RTA, from', 'Assembled, from'],
    rows: [
      ['!Star', 'Framed, plywood box', from('Framed Star RTA'), from('Framed Star Assembled')],
      ['!Prism', 'Framed, painted in 10 colors', from('Framed Prism RTA'), from('Framed Prism')],
      [
        '!Euro Max',
        'Frameless, plywood box',
        from('Frameless Euro Max RTA'),
        from('Frameless Euro Max'),
      ],
      [
        '!Euro Value',
        'Frameless, engineered board box',
        from('Frameless Euro Value RTA'),
        from('Frameless Euro Value'),
      ],
    ],
    footnote: 'Today’s catalog prices, cabinets only.',
    /** Where each line's "Browse" goes, for anyone who wants the collections. */
    lineHrefs: Object.fromEntries(LINES.map((l) => [l.label, l.href])),
  };
}

export const TEN_BY_TEN_FAQ = {
  headline: 'Questions about the 10×10',
  items: [
    {
      q: 'Is a 10×10 kitchen small?',
      a: 'It’s about average. Most kitchens are between 8×10 and 12×14. The 10×10 is a way of pricing, not a floor plan, so use the price per foot to scale it to your room.',
    },
    {
      q: 'Does the shape of my kitchen change the price?',
      a: 'No. L-shape, U-shape, galley or single wall, the estimator uses the same 13 cabinets. What changes the price is the length of your cabinet run, and the cabinets your designer picks for your layout.',
    },
    {
      q: 'Why do other sites’ 10×10 prices look different?',
      a: 'Every company uses its own cabinet list. Some count fewer cabinets, or smaller ones. Compare the cabinet list, not just the number.',
    },
    {
      q: 'Can I buy the 10×10 kitchen as shown?',
      a: 'Yes, in any collection, RTA or assembled. Most people change a few cabinets to fit their room, and a designer does that with you for free.',
    },
    {
      q: 'Does the price include the countertop?',
      a: 'No. Countertops are quoted separately. See the Countertops page or call us.',
    },
    {
      q: 'Can I finance it?',
      a: 'Yes, in our showrooms, through GreenSky. The estimator shows a monthly figure based on 11.99% APR over 180 months. Financing isn’t available online or at our Factory Outlet.',
    },
  ],
};

export const TEN_BY_TEN_CLOSING = {
  title: 'Now price yours',
  description:
    'Pick a style in the estimator for a ballpark, or measure your kitchen and a designer will price it exactly.',
  primary: { label: 'Price my kitchen', href: ESTIMATOR_HREF },
  secondary: { label: 'Measuring guide', href: '/resources/measuring-guide' },
};
