import { type CabinetFaqData } from '@/vibes/soul/sections/cabinet-faq';
import { type FeatureRow } from '@/vibes/soul/sections/feature-rows';
import { type AccordionStep } from '@/vibes/soul/sections/page-kit/steps-accordion';
import { type ProgramCard } from '@/vibes/soul/sections/program-cards';
import { directionsHref, SHOWROOMS } from '~/lib/pages/showrooms';

// The Building Materials hub (/building-materials): windows, siding and interior doors, sold
// online first and through the Factory Outlet second, on the /cabinets and /mykitchen layout.
// Copy is Arun's brief of 1 Dec 2026. Facts: double hung windows $179.99 in any size up to 101
// united inches; windows are pickup only from Bristol, ready in 2 days; doors in stock at the
// outlet; siding quoted by the square; the outlet offers no financing and no price match.
// Lines the brief marked "(confirm with EK)" are flagged in the page's git commit, not here.

const PHONE = { label: 'Call or text 860-247-1000', href: 'tel:+18602471000' };
const WINDOWS_HREF = '/windows';
const REPLACEMENT_HREF = '/windows/replacement';
const SIDING_QUOTE_HREF = '/siding#quote';
const DOORS_HREF = '/doors';

// The outlet shares the Bristol showroom's address and has its own hours.
const bristol = SHOWROOMS.find((showroom) => showroom.slug === 'bristol');
const OUTLET_ADDRESS = bristol?.address ?? '18 Main Street, Bristol, CT 06010';

export const OUTLET = {
  name: bristol?.outlet?.name ?? 'Express Kitchens Factory Outlet',
  addressLine: '18 Main Street, Bristol',
  hoursLine: 'Mon–Fri 8 AM–6 PM, Sat 8 AM–5 PM',
  directions: { label: 'Get directions', href: directionsHref(OUTLET_ADDRESS) },
};

export const BM_HERO = {
  kicker: 'Building materials',
  title: 'Finish the house, not just the kitchen',
  description:
    'Windows, siding and interior doors, in stock in Bristol at factory-direct prices. Double hung windows are $179.99 in almost any size, ready to pick up in 2 days.',
  actions: [
    { label: 'Shop windows', href: WINDOWS_HREF, primary: true },
    { label: 'Get a siding quote', href: SIDING_QUOTE_HREF },
  ],
  image: {
    src: '/images/category/heroes/cat-siding.webp',
    alt: 'A pale blue clapboard house with new white double hung windows and a wood front door',
  },
  imageLabel: 'A house with new windows and siding',
};

export const BM_POINTS = {
  points: [
    { icon: 'stock' as const, label: 'In stock in Bristol' },
    { icon: 'clock' as const, label: 'Windows ready in 2 days' },
    { icon: 'tag' as const, label: 'Double hung windows $179.99' },
    { icon: 'price' as const, label: 'Siding quoted by the square' },
  ],
  fine: 'Windows and doors are pickup only, from Bristol.',
};

const navTile = (file: string, alt: string) => ({ src: `/images/nav/${file}.webp`, alt });

export const SHOP_SECTION = {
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
      src: '/images/category/heroes/cat-windows.webp',
      alt: 'Three white double hung windows in a bright living room with sheer curtains',
    },
    imageLabel: 'Replacement windows, installed',
    tilesLabel: 'Types',
    tileCtaLabel: 'Shop',
    tiles: [
      {
        name: 'Double hung',
        href: '/windows/replacement/double-hung-windows',
        image: navTile('windows-double-hung', 'White vinyl double hung window'),
      },
      {
        name: 'Hopper',
        href: '/windows/replacement/hopper-windows',
        image: navTile('windows-hopper', 'White vinyl hopper window, tilted open'),
      },
      {
        name: 'Slider',
        href: '/windows/replacement/slider-windows',
        image: navTile('windows-slider', 'White vinyl slider window'),
      },
      {
        name: 'REP vinyl',
        href: '/windows/replacement/rep-vinyl-windows',
        image: navTile('windows-rep-vinyl', 'White REP vinyl replacement window'),
      },
    ],
    action: { label: 'Shop replacement windows', href: REPLACEMENT_HREF },
  },
  {
    kicker: 'New construction and patio doors',
    title: 'Windows and patio doors for new walls',
    description:
      'New construction windows with a nailing fin, sliding patio doors, and the accessories to finish the job.',
    image: {
      src: '/images/pages/windows/patio-door-deck.webp',
      alt: 'A white sliding patio door opening onto a wood deck, with potted olive trees either side',
    },
    imageLabel: 'A sliding patio door',
    tilesLabel: 'Types',
    tileCtaLabel: 'Shop',
    tiles: [
      {
        name: 'New construction',
        href: '/windows/new-construction',
        image: navTile('windows-new-construction', 'New construction window in a framed wall'),
      },
      {
        name: 'Sliding patio door',
        href: '/windows/sliding-patio-door',
        image: navTile('windows-sliding-patio-door', 'A white sliding patio door onto a deck'),
      },
      {
        name: 'Accessories',
        href: '/windows/accessories',
        image: navTile('windows-accessories', 'Window accessories'),
      },
    ],
    action: { label: 'Shop all windows', href: WINDOWS_HREF },
  },
  {
    kicker: 'Siding',
    title: 'Curb appeal, priced by the square',
    description:
      'Vinyl clapboard, Dutch lap, board and batten and shake. Send us the size of the house, and we’ll quote it.',
    image: {
      src: '/images/pages/siding/dutch-lap.jpg',
      alt: 'Dutch lap vinyl siding, close up',
    },
    imageLabel: 'Vinyl siding, close',
    tilesLabel: 'Types',
    tileCtaLabel: 'Get a quote',
    tiles: [
      {
        name: 'Clapboard',
        href: SIDING_QUOTE_HREF,
        image: { src: '/images/pages/siding/clapboard.jpg', alt: 'Clapboard vinyl siding' },
      },
      {
        name: 'Dutch lap',
        href: SIDING_QUOTE_HREF,
        image: { src: '/images/pages/siding/dutch-lap.jpg', alt: 'Dutch lap vinyl siding' },
      },
      {
        name: 'Board and batten',
        href: SIDING_QUOTE_HREF,
        image: {
          src: '/images/pages/siding/board-and-batten.jpg',
          alt: 'Board and batten vinyl siding',
        },
      },
      {
        name: 'Shake',
        href: SIDING_QUOTE_HREF,
        image: { src: '/images/pages/siding/shake.jpg', alt: 'Shake vinyl siding' },
      },
    ],
    action: { label: 'Get a siding quote', href: '/siding' },
  },
  {
    kicker: 'Interior doors',
    title: 'Doors that fit the first time',
    description:
      'Hollow and solid core, 1 to 6 panels, pre-hung or slab, including fire-rated doors. In stock in Bristol.',
    image: {
      src: '/images/category/heroes/cat-doors.webp',
      alt: 'A white interior door in a hallway',
    },
    imageLabel: 'An interior door, hung',
    tilesLabel: 'Types',
    tileCtaLabel: 'Shop',
    tiles: [
      {
        name: 'Hollow core',
        href: DOORS_HREF,
        image: { src: '/images/pages/doors/hollow-core.jpg', alt: 'A hollow core door' },
      },
      {
        name: 'Solid core',
        href: DOORS_HREF,
        image: { src: '/images/pages/doors/solid-core.jpg', alt: 'A solid core door' },
      },
      {
        name: 'Pre-hung',
        href: DOORS_HREF,
        image: { src: '/images/pages/doors/prehung.jpg', alt: 'A pre-hung door unit' },
      },
      {
        name: 'Fire-rated',
        href: DOORS_HREF,
        image: { src: '/images/pages/doors/fire-rated.jpg', alt: 'A fire-rated door' },
      },
    ],
    action: { label: 'Shop doors', href: DOORS_HREF },
  },
];

export const TWO_WAYS_SECTION = { kicker: 'Your project, your way', title: 'Two ways to buy' };

export const TWO_WAYS: ProgramCard[] = [
  {
    title: 'Order online, pick up in Bristol',
    tag: 'Shop online',
    description:
      'Order windows and doors online, and collect them from Bristol. No waiting on a custom order.',
    points: ['Windows ready in 2 days', 'Double hung $179.99', 'Pay online, collect in person'],
    ctaLabel: 'Shop windows',
    href: WINDOWS_HREF,
    image: {
      src: '/images/category/tiles/windows-double-hung.webp',
      alt: 'A white vinyl double hung window',
    },
  },
  {
    title: 'Visit the Factory Outlet',
    tag: 'In person',
    description:
      'See the windows, siding and doors in person, and talk to a team that knows the products. Bring your measurements, and they’ll help you find what fits.',
    points: [OUTLET.addressLine, OUTLET.hoursLine],
    ctaLabel: OUTLET.directions.label,
    href: OUTLET.directions.href,
    image: {
      src: '/images/home/showrooms/bristol.webp',
      alt: 'A design table laid with samples inside the Bristol building',
    },
  },
];

export const STEPS_SECTION = { kicker: 'How it goes', title: 'Measure, order, pick up' };

export const BM_STEPS: AccordionStep[] = [
  {
    title: 'Measure the opening',
    description:
      'Width and height, in inches. For a double hung window, add them together: 101 or less is $179.99.',
    image: {
      src: '/images/category/heroes/cat-windows.webp',
      alt: 'Three white double hung windows in a bright room',
    },
  },
  {
    title: 'Order online',
    description: 'Choose the type and size, and check out.',
    link: { label: 'Shop windows', href: WINDOWS_HREF },
    image: {
      src: '/images/category/tiles/windows-double-hung.webp',
      alt: 'A white vinyl double hung window',
    },
  },
  {
    title: 'Pick up in Bristol',
    description:
      'Windows are usually ready in 2 days. We’ll let you know when your order is ready.',
    link: OUTLET.directions,
    image: {
      src: '/images/home/showrooms/bristol.webp',
      alt: 'Inside the Bristol building, a design table laid with samples',
    },
  },
  {
    title: 'Install',
    description: 'You or your contractor install it.',
    image: {
      src: '/images/pages/windows/patio-door-deck.webp',
      alt: 'A new white sliding patio door, installed and opening onto a deck',
    },
  },
];

export const SIDING_NOTE = {
  text: 'Siding works differently. Send us the size of the house, and we’ll quote it by the square.',
  link: { label: 'Get a siding quote', href: SIDING_QUOTE_HREF },
};

export const TRADE_BAND = {
  kicker: 'For the trade',
  title: 'Buying for more than one house?',
  description:
    'Special pricing on contractor and builder orders. Call or text the trade team any time.',
  actions: [{ label: 'Talk to the trade team', href: '/pro', primary: true }, PHONE],
  image: {
    src: '/images/pro-hero.jpg',
    alt: 'A contractor in a tool belt beside a red pickup loaded with wrapped cabinets',
  },
  imageLabel: 'A contractor and a loaded truck',
};

export const BM_FAQ: CabinetFaqData = {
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
      a: `Tell us the siding type and the size of the house, or the number of squares, and we’ll send you a quote. [Get a siding quote](${SIDING_QUOTE_HREF})`,
    },
    {
      q: 'Do you install windows, siding or doors?',
      a: 'No. You or your contractor install them.',
    },
    {
      q: 'Can I use financing or the price match on building materials?',
      a: 'Financing and the price match are available in our showrooms, on cabinets and countertops. They don’t apply at the Factory Outlet.',
    },
  ],
};

export const BM_CLOSING = {
  title: 'See it before you buy it',
  description:
    'Windows, siding and doors are on display at our Factory Outlet in Bristol. Bring your measurements.',
  primary: OUTLET.directions,
  phone: PHONE,
};
