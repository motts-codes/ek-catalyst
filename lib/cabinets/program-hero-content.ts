import { type HeroPromise } from '@/vibes/soul/sections/category-hero';

// The Assembled / RTA listing heroes. Mounted as the "Cabinets / Program Hero" Makeswift
// component, so every field here is only the starting content: marketing can change the copy,
// photo and promises in the builder.
export interface ProgramHeroDefaults {
  /** The page name, rendered as the h1 pill above the headline. */
  kicker: string;
  title: string;
  description: string;
  image: { src: string; alt: string };
  promises: HeroPromise[];
  promisesAction: { label: string; href: string };
  /** The frosted chip over the photo: text at rest, text on hover, and where it goes. */
  guide: { rest: string; hover: string; href: string };
}

export const PROGRAM_HERO: Record<'assembled' | 'rta', ProgramHeroDefaults> = {
  assembled: {
    kicker: 'Assembled Kitchen Cabinets',
    title: 'The kitchen you pictured, ready to install',
    description:
      'Assembled and finished in our factory. Choose framed or frameless cabinets in shaker, modern and traditional styles, in 100+ colors, stains and finishes. Most collections ship in 3 weeks.',
    image: {
      src: '/images/home/programs/assembled.webp',
      alt: 'A finished kitchen in sage-green shaker cabinets with a white quartz island and black pendants',
    },
    promises: [
      { icon: 'clock', label: 'Save Time' },
      { icon: 'price', label: 'Save Money' },
      { icon: 'thumbs', label: 'Hassle-Free' },
      { icon: 'plywood', label: 'All-Plywood Semi-Custom' },
      { icon: 'shield-house', label: 'CARB2 Compliant' },
    ],
    promisesAction: { label: 'How it’s built', href: '#about-assembled' },
    guide: {
      rest: 'New to Assembled?',
      hover: 'Assembled explained',
      href: '/mykitchen/what-are-assembled-cabinets',
    },
  },
  rta: {
    kicker: 'RTA Kitchen Cabinets',
    title: 'Your dream kitchen, for less',
    description:
      'Quality kitchen cabinets, shipped flat for you to put together and priced lower than assembled. Every one has a plywood box and soft-close doors and drawers, in framed or frameless styles. Star collections ship in 2 weeks.',
    image: { src: '/images/home/programs/rta.webp', alt: 'A kitchen in dark grey shaker cabinets' },
    promises: [
      { icon: 'price', label: 'Save Money' },
      { icon: 'wrench', label: 'Easy to Assemble' },
      { icon: 'plywood', label: 'All-Plywood' },
      { icon: 'shield-house', label: 'CARB2 Compliant' },
      { icon: 'hammer', label: 'DIY Friendly' },
    ],
    promisesAction: { label: 'How it’s built', href: '#about-rta' },
    guide: {
      rest: 'New to RTA?',
      hover: 'RTA explained',
      href: '/mykitchen/what-are-rta-cabinets',
    },
  },
};
