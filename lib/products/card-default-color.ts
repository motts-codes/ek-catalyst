// The colour a listing's product cards open on, per category, where the products' own default
// colour would make two lines look alike: Couture RTA and Viva RTA closets both default to a
// white, so Couture cards show White Casella Oak instead (Arun, 14 Dec 2026). The card picks the
// variant whose "Color" value carries that label; a product without one keeps its default photo.
// Category ids are the live store's (Catalyst tree 3).
const CARD_DEFAULT_COLOR_BY_CATEGORY: Record<number, string> = {
  897: 'White Casella Oak', // Closets > Couture RTA
};

export function cardDefaultColorFor(categoryId: number | undefined): string | undefined {
  return categoryId == null ? undefined : CARD_DEFAULT_COLOR_BY_CATEGORY[categoryId];
}
