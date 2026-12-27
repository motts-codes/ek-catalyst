import { brandDisplayName } from './brand-logos';

// The h1 of each brand page, from the SEO team's "Meta tags for new pages" sheet (H1 column,
// 27 Dec 2026), keyed by the brand's storefront path. Brands not listed fall back to their
// display name. Edit here when the sheet changes.
const BRAND_H1: Record<string, string> = {
  '/american-bolt-screw': 'American Bolt & Screw',
  '/amerock': 'Amerock Cabinet Pulls and Knobs',
  '/aristokraft-inc': 'Aristokraft',
  '/blomberg': 'Blomberg Appliances',
  '/bosch': 'Bosch Kitchen Appliances',
  '/broan': 'Broan Range Hoods',
  '/cafe': 'Café Appliances',
  '/connecticut-plywood': 'Connecticut Plywood Birch Plywood',
  '/danby': 'Danby Appliances',
  '/euro-max': 'Euro Max Frameless Kitchen Cabinets, RTA and Assembled',
  '/euro-value': 'Euro Value Frameless Kitchen Cabinets, Fully Assembled',
  '/everyday-basics': 'Everyday Basics',
  '/faber': 'Faber Range Hoods',
  '/ge-appliances': 'GE and GE Profile Appliances',
  '/haier': 'Haier Appliances',
  '/hardware-resources': 'Hardware Resources Cabinet Pulls',
  '/kbp': 'KBP',
  '/maytag': 'Maytag Top-Freezer Refrigerators',
  '/nova': 'Nova Pro Wall Mount Convertible Range Hood by Faber',
  '/oakland': 'Oakland Kitchen and Bathroom Sinks',
  '/ongoing-further-group-llc': 'Ongoing Further Group',
  '/p-c-richard-son-builder-division': 'P.C. Richard & Son Builder Division',
  '/rev-a-shelf': 'Rev-A-Shelf Cabinet Organizers and Pullouts',
  '/rynone-manufacturing-corp': 'Rynone Bathroom Vanity Tops',
  '/samsung': 'Samsung Appliances',
  '/sharp': 'Sharp Built-In Microwave Drawer',
  '/silver-line-building-products': 'Silverline V1 Series Vinyl Sliding Windows',
  '/united-windows-and-doors': 'United Windows Vinyl Hopper and Sliding Windows',
};

export function brandHeading(path: string, name: string): string {
  const key = path.replace(/\/+$/, '');

  return BRAND_H1[key] ?? brandDisplayName(name);
}
