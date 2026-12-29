import { cache } from 'react';

import { getCabinetPalette } from './cabinet-collection';

// Swatch photos for cabinet colour option values, by name, from the cabinet colour master list
// (attributes.colors on the Cabinets parent). BigCommerce holds only a hex per Euro decor
// ("F416 ST10 Beige Textile"), so the product page and the cards drew 30 flat dots for Tribeca A;
// the master list carries the Egger swatch scans the collection pages already show, so the same
// scans now back the product option swatches (QA BUG-059 / REG-02, 29 Dec 2026). Values the list
// does not name keep BigCommerce's hex.
export interface FinishSwatch {
  image?: string;
  hex?: string;
}

export type FinishSwatchMap = Map<string, FinishSwatch>;

const swatchKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/** The master list keyed by normalised colour name; one fetch per request, cached hourly. */
export const getFinishSwatches = cache(async (): Promise<FinishSwatchMap> => {
  try {
    const palette = await getCabinetPalette();

    return new Map(
      palette
        .filter((color) => color.image || color.hex)
        .map((color) => [swatchKey(color.name), { image: color.image, hex: color.hex }]),
    );
  } catch {
    // A failed metafield read must not take a listing down: the cards fall back to hex dots.
    return new Map();
  }
});

// The master-list swatch for an option value's label, if the list names that colour.
export function finishSwatchFor(
  swatches: FinishSwatchMap | undefined,
  label: string,
): FinishSwatch | undefined {
  return swatches?.get(swatchKey(label));
}
