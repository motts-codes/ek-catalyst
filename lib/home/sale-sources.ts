// Where the home page's "On sale" tab looks for discounted products.
//
// BigCommerce has no "on sale" search filter, so the tab pulls a few best sellers from each of
// these categories and keeps the ones whose guest price sits below the base price (a sale price,
// or a customer-group rule). Group rules apply per channel tree; since 8 Dec 2026 the Retail /
// Guest groups' rules are mirrored onto tree 3 ("EK Catalyst Live"), so every department
// discounts: 14.35% on most categories, 30% on Northampton. The sources are interleaved so one
// department never fills the row; `take` is how many each contributes before the price check, and
// `minPrice` keeps best-selling fillers, door samples and sink grids out of the row.
export interface SaleSource {
  categoryId: number;
  take: number;
  minPrice?: number;
  note: string;
}

export const SALE_SOURCES: SaleSource[] = [
  { categoryId: 844, take: 3, minPrice: 150, note: 'Northampton cabinets (30% off)' },
  { categoryId: 809, take: 2, minPrice: 150, note: 'Avon cabinets' },
  { categoryId: 819, take: 2, minPrice: 150, note: 'Euro Max Eden cabinets' },
  { categoryId: 805, take: 2, note: 'Closets' },
  { categoryId: 838, take: 2, minPrice: 150, note: 'Kitchen sinks' },
  { categoryId: 859, take: 2, minPrice: 100, note: 'Kitchen faucets' },
  { categoryId: 837, take: 2, note: 'Handles & knobs' },
  { categoryId: 802, take: 2, minPrice: 100, note: 'Bath' },
];

// How many cards the tab shows after the price check.
export const SALE_TAB_MAX = 12;

// Round-robin merge: first of every source, then second of every source, and so on.
export const interleave = <T>(lists: T[][]): T[] => {
  const longest = Math.max(0, ...lists.map((list) => list.length));

  return Array.from({ length: longest }, (_, index) => lists.map((list) => list[index]))
    .flat()
    .filter((item): item is T => item !== undefined);
};
