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
