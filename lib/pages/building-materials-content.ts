import { MapPin } from 'lucide-react';

import { type CabinetFaqData } from '@/vibes/soul/sections/cabinet-faq';
import { type FeatureRow } from '@/vibes/soul/sections/feature-rows';
import { type AccordionStep } from '@/vibes/soul/sections/page-kit/steps-accordion';
import { type ProgramCard } from '@/vibes/soul/sections/program-cards';

// Content for /building-materials, the hub behind the "Building Materials" nav item, on the
// /cabinets and /mykitchen layout. Arun's brief of 29 Nov 2026: sells online first and the Factory
// Outlet second, written as outcomes for homeowners and contractors. Facts: double hung windows are
// $179.99 up to 101 united inches; windows are pickup only from Bristol, ready in 2 days; interior
// doors are in stock at the Factory Outlet; siding is quoted by the square. Lines marked
// "to confirm" in the brief are flagged in the page's commit note, not in the copy.

// Every "Get directions" opens the Google Maps pin for the Bristol Factory Outlet (Arun, 29 Nov 2026).
export const OUTLET_HREF = 'https://maps.app.goo.gl/Dz9zDFQE82skBsw66';
export const OUTLET_ADDRESS = '18 Main Street, Bristol';
export const OUTLET_HOURS = 'Mon–Fri 8 AM–6 PM, Sat 8 AM–5 PM';
export const PHONE_ACTION = { label: 'Call or text 860-247-1000', href: 'tel:8602471000' };

const nav = (file: string, alt: string) => ({ src: `/images/nav/${file}.webp`, alt });
const page = (file: string, alt: string) => ({ src: `/images/pages/${file}`, alt });
// The 4:3 cards shared with the category pages (public/images/category/tiles).
const tile = (file: string, alt: string) => ({ src: `/images/category/tiles/${file}.webp`, alt });

export const BUILDING_HERO = {
  // The kicker is the page's h1 (SEO sheet "Meta tags for new pages", 27 Dec 2026).
  kicker: 'Windows, Siding and Interior Doors',
  title: 'Finish the house, not just the kitchen',
  description:
    'Windows, siding and interior doors, in stock in Bristol at factory-direct prices. Double hung windows are $179.99 in almost any size, ready to pick up in 2 days.',
  actions: [
    { label: 'Shop windows', href: '/windows', primary: true },
    { label: 'Get a siding quote', href: '/siding#quote' },
  ],
  image: {
    // The siding page's hero house (public/images/category/heroes).
    src: '/images/category/heroes/cat-siding.webp',
    alt: 'A light blue clapboard house with new white double hung windows',
  },
  imageLabel: 'A clapboard house with new windows',
};

export const BUILDING_POINTS = {
  points: [
    { icon: 'stock' as const, label: 'In stock in Bristol' },
    { icon: 'zap' as const, label: 'Windows ready in 2 days' },
    { icon: 'price' as const, label: 'Double hung windows $179.99' },
    { icon: 'tag' as const, label: 'Siding $99.99 per square' },
  ],
  fine: 'Windows and doors are pickup only, from Bristol.',
};

export const CATEGORIES_SECTION = {
  kicker: 'What you need',
  title: 'Everything for the outside, and the doors in between',
};

export const CATEGORY_ROWS: FeatureRow[] = [
  {
    kicker: 'Replacement windows',
    title: 'New windows without reframing the wall',
    description:
      'Made to fit your existing opening. Double hung windows are $179.99 in any size up to 101 united inches. Measure, order online and pick up in 2 days.',
    image: {
      src: '/images/home/categories/windows.webp',
      alt: 'A white double hung window with sheer curtains, open to a garden',
    },
    tilesLabel: 'Shop by',
    tileCtaLabel: 'Shop',
    tiles: [
      {
        name: 'Double hung',
        href: '/windows/replacement/double-hung-windows',
        image: nav('windows-double-hung', 'White vinyl double-hung window'),
      },
      {
        name: 'Hopper',
        href: '/windows/replacement/hopper-windows',
        image: nav('windows-hopper', 'White vinyl hopper window, tilted open'),
      },
      {
        name: 'Slider',
        href: '/windows/replacement/slider-windows',
        image: nav('windows-slider', 'White vinyl slider window'),
      },
      {
        name: 'REP vinyl',
        href: '/windows/replacement/rep-vinyl-windows',
        image: nav('windows-rep-vinyl', 'White REP vinyl replacement window'),
      },
    ],
    action: { label: 'Shop replacement windows', href: '/windows/replacement' },
  },
  {
    kicker: 'New construction and patio doors',
    title: 'Windows and patio doors for new walls',
    description:
      'New construction windows with a nailing fin, sliding patio doors, and the accessories to finish the job.',
    image: page(
      'windows/patio-door-deck.webp',
      'A white sliding patio door opening onto a deck with potted olive trees and hydrangeas',
    ),
    tilesLabel: 'Shop by',
    tileCtaLabel: 'Shop',
    tiles: [
      {
        name: 'New construction',
        href: '/windows/new-construction',
        image: nav('windows-new-construction', 'New-construction window in a framed wall'),
      },
      {
        name: 'Sliding patio door',
        href: '/windows/sliding-patio-door',
        image: nav(
          'windows-sliding-patio-door-2',
          'A white two-panel sliding patio door with a slim handle, seen straight on',
        ),
      },
      {
        name: 'Accessories',
        href: '/windows/accessories',
        image: nav('windows-accessories', 'Window accessories'),
      },
    ],
    action: { label: 'Shop all windows', href: '/windows' },
  },
  {
    kicker: 'Siding',
    title: 'In stock in Bristol, or to order in 26 colors',
    description:
      'Concord D4 lap siding is on the shelf in three colors at $99.99 per square, ready to pick up within 48 hours. Six more lines, 26 colors and Evolve stone veneer come to order.',
    image: {
      src: '/images/home/categories/siding.webp',
      alt: 'Gray clapboard siding and white trim around a front door',
    },
    tilesLabel: 'Siding',
    tileCtaLabel: 'See',
    tiles: [
      {
        name: 'In stock: Concord D4',
        href: '/siding#in-stock',
        image: page(
          'siding/stock-snow-white.webp',
          'Concord D4 lap siding in Snow White, close up',
        ),
      },
      {
        name: 'Special-order colors',
        href: '/siding#special-order',
        image: page(
          'siding/special-order-coastal-blue.webp',
          'Lap siding in Coastal Blue, close up',
        ),
      },
      {
        name: 'Evolve stone veneer',
        href: '/siding#stone',
        image: page('siding/stone-georgetown-run.webp', 'Georgetown Run stone veneer, close up'),
      },
      {
        name: 'How much do you need',
        href: '/siding#quote',
        image: page('siding/stock-sage.webp', 'Concord D4 lap siding in Sage, close up'),
      },
    ],
    action: { label: 'Shop siding', href: '/siding' },
  },
  {
    kicker: 'Interior doors',
    title: 'Doors that fit the first time',
    description:
      'Hollow and solid core, 1 to 6 panels, pre-hung or slab, including fire-rated doors. In stock in Bristol.',
    image: {
      src: '/images/home/categories/doors.webp',
      alt: 'A white interior door in a bright hallway',
    },
    tilesLabel: 'Shop by',
    tileCtaLabel: 'Shop',
    tiles: [
      {
        name: 'Hollow core',
        href: '/doors',
        image: tile('doors-card-hollow-core', 'A white door slab with its honeycomb core cut away'),
      },
      {
        name: 'Solid core',
        href: '/doors',
        image: tile('doors-card-solid-core', 'A white door slab with its solid core cut away'),
      },
      {
        name: 'Pre-hung',
        href: '/doors/pre-hung-doors',
        image: tile('doors-card-pre-hung', 'A white two-panel door ajar in its jamb'),
      },
      {
        name: 'Fire-rated',
        href: '/doors/slab-doors/fire-rated',
        image: tile('doors-card-fire-rated', 'A white door slab with its fire-rated core cut away'),
      },
    ],
    action: { label: 'Shop doors', href: '/doors' },
  },
];

export const TWO_WAYS_SECTION = { kicker: 'Your project, your way', title: 'Two ways to buy' };

// Online first, then the outlet.
export const TWO_WAYS: ProgramCard[] = [
  {
    title: 'Order online, pick up in Bristol',
    tag: 'Shop online',
    description:
      'Order windows and doors online, and collect them from Bristol. No waiting on a custom order.',
    points: ['Windows ready in 2 days', 'Double hung $179.99', 'Pay online, collect in person'],
    ctaLabel: 'Shop windows',
    href: '/windows',
    image: page(
      'shipping/loading-dock-pickup.jpg',
      'A customer loading boxed windows from the Bristol loading dock',
    ),
  },
  {
    title: 'Visit the Factory Outlet',
    tag: 'In person',
    description:
      'See the windows, siding and doors in person, and talk to a team that knows the products. Bring your measurements, and they’ll help you find what fits.',
    points: [OUTLET_ADDRESS, OUTLET_HOURS],
    ctaLabel: 'Get directions',
    href: OUTLET_HREF,
    image: page(
      'contact/bristol-factory-exterior.jpg',
      'The Express Kitchens factory and outlet in Bristol, Connecticut',
    ),
  },
];

export const STEPS_SECTION = { kicker: 'How it goes', title: 'Measure, order, pick up' };

export const BUILDING_STEPS: AccordionStep[] = [
  {
    title: 'Measure the opening',
    description:
      'Width and height, in inches. For a double hung window, add them together: 101 or less is $179.99.',
    image: page('measuring/tape-across-wall.jpg', 'A tape measure stretched across a wall'),
  },
  {
    title: 'Order online',
    description: 'Choose the type and size, and check out.',
    link: { label: 'Shop windows', href: '/windows' },
    image: {
      src: '/images/home/ways/estimator.webp',
      alt: 'A couple at their kitchen island, ordering on a phone',
    },
  },
  {
    title: 'Pick up in Bristol',
    description:
      'Windows are usually ready in 2 days. We’ll let you know when your order is ready.',
    link: { label: 'Get directions', href: OUTLET_HREF },
    image: page(
      'pro/contractor-will-call.jpg',
      'A contractor collecting an order at the Bristol will-call counter',
    ),
  },
  {
    title: 'Install',
    description: 'You or your contractor install it.',
    link: { label: 'Find an installer', href: '/find-a-pro' },
    image: page(
      'find-a-pro/installer-levelling.jpg',
      'An installer checking a level against a frame',
    ),
  },
];

export const SIDING_NOTE = {
  text: 'Siding works differently. Send us the size of the house, and we’ll quote it by the square.',
  link: { label: 'Get a siding quote', href: '/siding#quote' },
};

export const TRADE_BAND = {
  kicker: 'For the trade',
  title: 'Buying for more than one house?',
  description:
    'Special pricing on contractor and builder orders. Call or text the trade team any time.',
  actions: [{ label: 'Talk to the trade team', href: '/pro', primary: true }, PHONE_ACTION],
  image: page('pro/windows-on-pallet.jpg', 'New white vinyl windows stacked on a pallet'),
  imageLabel: 'Windows on a pallet, ready for a job',
};

export const BUILDING_FAQ: CabinetFaqData = {
  headline: 'Questions about building materials',
  items: [
    {
      q: 'Do you deliver windows?',
      a: 'Windows are pickup only, from our Bristol location, and usually ready in 2 days.',
    },
    {
      q: 'What does “up to 101 united inches” mean?',
      a: 'Measure the window’s width and height in inches, and add them together. If the total is 101 or less, a double hung window is $179.99.',
    },
    {
      q: 'How do I get a siding price?',
      a: 'Tell us the siding type and the size of the house, or the number of squares, and we’ll send you a quote. [Start a siding quote](/siding#quote)',
    },
    {
      q: 'Do you install windows, siding or doors?',
      a: 'No. You or your contractor install them. [Find an installer](/find-a-pro)',
    },
    {
      q: 'Can I use financing or the price match on building materials?',
      a: 'Financing is available in our showrooms, and the price match applies to Star cabinets and countertops in our showrooms. Neither applies to building materials or at the Factory Outlet.',
    },
  ],
};

export const BUILDING_CLOSING = {
  title: 'See it before you buy it',
  description:
    'Windows, siding and doors are on display at our Factory Outlet in Bristol. Bring your measurements.',
  primary: { label: 'Get directions', href: OUTLET_HREF, icon: MapPin },
};
