// Whether a collection is sold one finish at a time (Prism): finishes.by_finish prices at least
// one finish. Entries that only carry photos (the Euro lines' kitchen render per colour) do not
// count — those collections keep colour as a product option and the page picker holds it.
export function isPerFinish(
  byFinish: Record<
    string,
    { assembled?: { price?: string }; rta?: { price?: string } } | undefined
  >,
): boolean {
  return Object.values(byFinish).some((f) =>
    (['assembled', 'rta'] as const).some((p) => {
      const price = f?.[p]?.price;

      return price != null && price !== '';
    }),
  );
}

// The colour every per-finish (Prism) card shows on a listing, in order of preference: the first
// of these that the collection has photos for. One colour across the seven door styles, so the
// row reads as door styles (what it is) rather than as colour options (what visitors took the
// mixed colours for, Arun, 14 Dec 2026). Chantilly and Painted White are on every Prism line.
export const LISTING_FINISHES = ['Chantilly', 'Painted White', 'Painted Stratus'];
