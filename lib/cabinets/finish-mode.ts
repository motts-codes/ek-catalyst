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
