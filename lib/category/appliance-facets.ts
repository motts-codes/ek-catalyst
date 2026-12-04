import facets from './appliance-facets.json' with { type: 'json' };
import { brandLogo } from './brand-logo';
import type { BrandTile, ChipGroup, SubcategoryOverride, TileGroupLook } from './category-content';

// What the live appliance catalogue actually contains per sub-category, mined from product names
// and brands by scripts/appliances/build-appliance-facets.py (see the JSON's `_source`). Rendered
// as "Shop by type" tiles, width / finish chips and a brand row on each appliance sub-category
// page. Links narrow the same listing: kinds, widths and finishes by search term, brands by id.

interface FacetKind {
  label: string;
  term: string;
  count: number;
  image?: string;
  imageAlt?: string;
}

interface FacetChip {
  label: string;
  term: string;
  count: number;
  swatch?: string;
  image?: string;
}

interface FacetBrand {
  name: string;
  entityId: number;
  count: number;
  logo?: string;
}

interface FacetEntry {
  count: number;
  kinds: FacetKind[];
  widths: FacetChip[];
  finishes: FacetChip[];
  brands: FacetBrand[];
}

const CATEGORIES: Record<string, FacetEntry | undefined> = facets.categories;

export interface ApplianceFacets {
  tileGroups: Array<{ title: string; items: SubcategoryOverride[]; look?: TileGroupLook }>;
  chipGroups: ChipGroup[];
  brands: BrandTile[];
}

// Anchored to the grid so a type / finish / width pick from the drawer (or page 2) lands on the
// results rather than the hero.
const termHref = (path: string, term: string) =>
  `${path}?term=${encodeURIComponent(term)}#products`;

// Disposals' second chip row is horsepower, not width.
const chipTitle = (path: string) =>
  path.endsWith('/garbage-disposals') ? 'Shop by horsepower' : 'Shop by width';

// The finish row as a sidebar filter group. Appliance finish is a search term, not a BigCommerce
// facet (the products carry no "Product Finish" field), so the links are the same ?term= searches
// the hero tiles use; the group sits in the filter drawer so phones, where the tile row is hidden,
// still offer it (Arun, 4 Dec 2026).
// The department page's own finish row (category-content.ts builds its tiles from this list).
export const APPLIANCE_DEPARTMENT_FINISHES: Array<{ label: string; term: string; file: string }> = [
  { label: 'Stainless Steel', term: 'stainless steel', file: 'stainless-steel' },
  {
    label: 'Fingerprint Resistant',
    term: 'fingerprint resistant',
    file: 'fingerprint-resistant-stainless',
  },
  { label: 'White', term: 'white', file: 'white' },
  { label: 'Black', term: 'black', file: 'black' },
];

export interface TermFilterLink {
  label: string;
  href: string;
  swatch?: { image?: string; color?: string };
}

export interface TermFilterGroup {
  type: 'link-group';
  label: string;
  // Type and width are phone-drawer only; desktop keeps the hero tiles and chips for them.
  phoneOnly?: boolean;
  // Widths read as a single row of pills rather than a two-column list.
  look?: 'pills';
  links: TermFilterLink[];
}

// The hero's "shop by" rows as sidebar groups: Type, Finish and Width (horsepower for disposals).
// Appliance type, finish and width are search terms, not BigCommerce facets (the products carry
// none of these fields), so the links are the same ?term= searches the hero tiles use. Phones hide
// the tile rows and shop from the drawer (Arun, 4 Dec 2026).
export function applianceTermFilters(path: string): TermFilterGroup[] {
  // BigCommerce category paths end in a slash ("/appliances/"); the keys here do not.
  const key = `/${path.replace(/^\/+|\/+$/g, '')}`;

  if (key === '/appliances') {
    return [
      {
        type: 'link-group',
        label: 'Finish',
        links: APPLIANCE_DEPARTMENT_FINISHES.map((finish) => ({
          label: finish.label,
          href: termHref(key, finish.term),
          swatch: { image: `/images/category/tiles/finishes/${finish.file}.webp` },
        })),
      },
    ];
  }

  const entry = CATEGORIES[key];

  if (!entry) return [];

  const groups: TermFilterGroup[] = [];

  if (entry.kinds.length > 0) {
    groups.push({
      type: 'link-group',
      label: 'Type',
      phoneOnly: true,
      // Text only: the type photos are too small to read at swatch size (Arun, 4 Dec 2026).
      links: entry.kinds.map((kind) => ({ label: kind.label, href: termHref(key, kind.term) })),
    });
  }

  if (entry.finishes.length > 0) {
    groups.push({
      type: 'link-group',
      label: 'Finish',
      links: entry.finishes.map((finish) => ({
        label: finish.label,
        href: termHref(key, finish.term),
        // The small square beside the link: the swatch photo, or the finish's flat colour.
        swatch: { image: finish.image, color: finish.image ? undefined : finish.swatch },
      })),
    });
  }

  if (entry.widths.length > 0) {
    groups.push({
      type: 'link-group',
      phoneOnly: true,
      look: 'pills',
      label: chipTitle(key)
        .replace('Shop by ', '')
        .replace(/^\w/, (c) => c.toUpperCase()),
      links: entry.widths.map((chip) => ({ label: chip.label, href: termHref(key, chip.term) })),
    });
  }

  return groups;
}

export function applianceFacetsFor(path: string): ApplianceFacets | null {
  const entry = CATEGORIES[path];

  if (!entry) return null;

  const kinds = entry.kinds.map((kind) => ({
    name: kind.label,
    fallbackHref: termHref(path, kind.term),
    image: { src: kind.image ?? '', alt: kind.imageAlt ?? kind.label },
  }));

  const chipGroups: ChipGroup[] = [];

  if (entry.widths.length > 0) {
    const title = chipTitle(path);

    chipGroups.push({
      title,
      items: entry.widths.map((chip) => ({ label: chip.label, href: termHref(path, chip.term) })),
      // Widths are drawn as a measurement (|<- 24 in ->|); horsepower stays a plain pill.
      look: title === 'Shop by width' ? 'dimension' : 'pill',
    });
  }

  // Finishes are cards like the kinds: the client's swatch photo, or a flat panel in the finish's
  // colour for the few without one.
  const finishes = entry.finishes.map((finish) => ({
    name: finish.label,
    fallbackHref: termHref(path, finish.term),
    image: finish.image ? { src: finish.image, alt: `${finish.label} finish` } : undefined,
    color: finish.image ? undefined : finish.swatch,
  }));

  const tileGroups = [
    ...(kinds.length > 0 ? [{ title: 'Shop by type', items: kinds }] : []),
    ...(finishes.length > 0
      ? [{ title: 'Shop by finish', items: finishes, look: 'swatch' as const }]
      : []),
  ];

  return {
    tileGroups,
    chipGroups,
    brands: entry.brands.map((brand) => ({
      name: brand.name,
      href: `${path}?brand=${brand.entityId}`,
      logo: brand.logo ? brandLogo(brand.logo, brand.name) : undefined,
    })),
  };
}
