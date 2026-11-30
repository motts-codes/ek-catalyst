// Where the home page's "On sale" tab looks for discounted products.
//
// BigCommerce has no "on sale" search filter, so the tab pulls products from these categories
// and keeps the ones whose guest price sits below the base price (a sale price, or a customer-
// group rule). Group rules apply per channel tree: on the Catalyst channel only categories of
// tree 3 ("EK Catalyst Live") that carry a rule discount anything. As of 30 Nov 2026 that is
// Closets alone (the Retail / Guest groups' 14.35% and 30% rules all sit on tree-1 categories and
// still have to be mirrored onto tree 3). Add categories here as rules are added.
export const SALE_SOURCE_CATEGORY_IDS: number[] = [
  805, // Closets (14.35% for Retail Customer / Guest Customer)
];

// How many products to fetch per source pass before the price check; the tab shows up to 12.
export const SALE_SOURCE_FETCH_LIMIT = 24;
