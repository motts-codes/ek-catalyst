// The pieces of a collection's finishes.by_finish that the admin's client-side editor also needs.
// Kept apart from collection-shape.ts, which imports the server-only metafields API: a client
// component importing a value from there drags 'server-only' into the browser bundle and
// Turbopack then fails every route in dev (1 Dec 2026).

export interface ProgramPricing {
  price: string;
  strike_price: string;
  emi_text: string;
}

// One finish (colour) of a collection in finishes.by_finish. Prism prices each finish (the page
// then shows one finish at a time); the Euro lines only photograph each colour (kitchen_image per
// colour, picked up by the page's colour picker) and keep the 10×10 price above.
export interface FinishEntry {
  assembled: ProgramPricing;
  rta: ProgramPricing;
  /** Harvested photos from the import ([door, kitchen] by convention). */
  images: string[];
  /** The named photo slots (win over `images`). */
  door_image: string;
  kitchen_image: string;
}

export const emptyFinishEntry = (): FinishEntry => ({
  assembled: { price: '', strike_price: '', emi_text: '' },
  rta: { price: '', strike_price: '', emi_text: '' },
  images: [],
  door_image: '',
  kitchen_image: '',
});

// True when the entry carries nothing worth storing.
export function isEmptyFinishEntry(entry: FinishEntry): boolean {
  const priced = (p: ProgramPricing) => p.price || p.strike_price || p.emi_text;

  return (
    !priced(entry.assembled) &&
    !priced(entry.rta) &&
    entry.images.filter((u) => u !== '').length === 0 &&
    entry.door_image.trim() === '' &&
    entry.kitchen_image.trim() === ''
  );
}
