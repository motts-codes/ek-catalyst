import { brandLogo } from '~/lib/category/brand-logo';

// Logos on file in public/images/brands, keyed by the BigCommerce brand name (the live store's
// uploads plus the brands' own, see docs/brand-logo-sources.csv). One list for the /brands index,
// the category "Shop by brand" rows and the brand pages, so a new file is added once.
export const BRAND_LOGO_FILES: Record<string, string> = {
  Amana: 'amana.svg',
  Amerock: 'amerock.png',
  'Crystal Windows': 'crystal-windows.svg',
  // Our own brand: the site logo, not the picture BigCommerce holds for the brand record.
  'Express Kitchens': '/images/brand/ek-logo-nav.svg',
  'Fine Fixtures': 'fine-fixtures.png',
  Frigidaire: 'frigidaire.svg',
  'GE Appliances': 'ge-appliances.svg',
  Haier: 'haier.svg',
  'Hartson-Kennedy Cabinet Top': 'hartson-kennedy.png',
  'Home Products Source Ltd': 'home-products-source.png',
  'LG Electronics': 'lg.svg',
  'M S International': 'msi.svg',
  Maytag: 'maytag.svg',
  Oakland: 'oakland.png',
  'Rev-a-shelf': 'rev-a-shelf.png',
  Richelieu: 'richelieu.png',
  Samsung: 'samsung.svg',
  'Silver Line Building Products': 'silver-line.png',
  'Star Cabinetry': 'star-cabinetry.png',
  'Star Hardware': 'star-hardware.png',
  'United Windows': 'united-windows.png',
  Whirlpool: 'whirlpool.svg',
  // Trimmed copies of the 120px logos BigCommerce holds for these brands (3 Dec 2026): the
  // originals carried wide white margins and read tiny in the tiles. Replace with the brands'
  // own files when EK has them; these are soft on high-density screens.
  'Ace Hardware': 'ace-hardware.png',
  'Architectural Depot': 'architectural-depot.png',
  'Aristokraft, Inc.': 'aristokraft-inc.png',
  Avanti: 'avanti.png',
  Blomberg: 'blomberg.png',
  Broan: 'broan.png',
  'Connecticut Plywood': 'connecticut-plywood.png',
  Electrolux: 'electrolux.png',
  'Grass America Inc.': 'grass-america-inc.png',
  'Hartford Lumber Co': 'hartford-lumber-co.png',
  Hotpoint: 'hotpoint.png',
  JennAir: 'jennair.png',
  KitchenAid: 'kitchenaid.png',
  'Marble and Granite Inc': 'marble-and-granite-inc.png',
  'PPG Architectural Finishes, Inc.': 'ppg-architectural-finishes-inc.png',
  Summit: 'summit.png',
  Swanstone: 'swanstone.png',
};

// Shorter names for the tiles and headings where BigCommerce's legal name is a mouthful.
export const BRAND_DISPLAY_NAMES: Record<string, string> = {
  'M S International': 'MSI',
  'Home Products Source Ltd': 'Home Products Source',
  'Infinity Design Co. Inc.': 'Infinity Design',
  'Rynone Manufacturing Corp.': 'Rynone',
  'Silver Line Building Products': 'Silver Line',
  'Hartson-Kennedy Cabinet Top': 'Hartson-Kennedy',
  'Rev-a-shelf': 'Rev-A-Shelf',
  'Aristokraft, Inc.': 'Aristokraft',
  'Grass America Inc.': 'Grass America',
  'PPG Architectural Finishes, Inc.': 'PPG Architectural Finishes',
  BOSCH: 'Bosch',
};

export const brandDisplayName = (name: string): string => BRAND_DISPLAY_NAMES[name] ?? name;

// The logo for a brand: the file on disk first, else the picture BigCommerce holds for the brand,
// else nothing (the tile shows the name as a wordmark).
export function brandLogoFor(
  name: string,
  storeImage?: { url: string; altText: string } | null,
): { src: string; alt: string; scale?: number } | undefined {
  const file = BRAND_LOGO_FILES[name];

  if (file) return brandLogo(file, brandDisplayName(name));
  if (storeImage) return { src: storeImage.url, alt: storeImage.altText || `${name} logo` };

  return undefined;
}
