// The colour a product's card opens on, by the category the product sits in, where its own
// default colour would make two lines look alike: Couture RTA and Viva RTA closets both default
// to a white, so Couture cards show Light Vicenza Oak instead (Arun, 14 Dec 2026). Decided per
// product from its category paths, so it holds on the Closets page, in search and on the home
// page as well as on the Couture listing. The card picks the variant whose "Color" value carries
// that label; a product without one keeps its default photo.
const CARD_DEFAULT_COLOR_BY_CATEGORY_PATH: Array<{ pathPrefix: string; color: string }> = [
  { pathPrefix: '/closets/couture-rta', color: 'Light Vicenza Oak' },
];

export function cardDefaultColorForPaths(categoryPaths: string[]): string | undefined {
  return CARD_DEFAULT_COLOR_BY_CATEGORY_PATH.find(({ pathPrefix }) =>
    categoryPaths.some((path) => path === pathPrefix || path.startsWith(`${pathPrefix}/`)),
  )?.color;
}
