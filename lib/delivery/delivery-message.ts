// The short delivery/pickup label shown under a card's price and as the first trust-block row on
// the product page. A product's `__delivery` custom field always wins; without one, pickup-only
// categories get the two-day pickup label so it doesn't have to be added to every product.

// The client's wording for collected-only goods (15 Nov 2026); the category hero uses it too.
export const PICKUP_LABEL = '2 Day Pickup';

// Windows and appliances are collected from Bristol, never shipped.
const PICKUP_ONLY_PREFIXES = ['/appliances', '/windows'];

const underPrefix = (path: string | null | undefined, prefix: string) =>
  path != null && (path === prefix || path.startsWith(`${prefix}/`));

// True for a category path in a pickup-only tree (the hero swaps its shipping point for pickup).
export const isPickupOnlyPath = (path: string | null | undefined): boolean =>
  PICKUP_ONLY_PREFIXES.some((prefix) => underPrefix(path, prefix));

const trimmed = (value: string | null | undefined) => {
  const text = value?.trim();

  return text != null && text !== '' ? text : undefined;
};

// The label for a product, from its `__delivery` field or its category paths; undefined when neither applies.
export function deliveryMessageFor(
  categoryPaths: ReadonlyArray<string | null | undefined>,
  customFieldValue: string | null | undefined,
): string | undefined {
  return (
    trimmed(customFieldValue) ?? (categoryPaths.some(isPickupOnlyPath) ? PICKUP_LABEL : undefined)
  );
}

/**
 * Which glyph goes with a delivery label, read from its wording: pickup gets the wireframe's
 * hand-holding-a-package, made-to-measure the pencil-and-ruler, a quote line the speech bubble,
 * anything shipped the truck. The card line and the PDP trust row share the mapping (DeliveryIcon).
 */
export type DeliveryIconKind = 'pickup' | 'custom' | 'quote' | 'truck';

export function deliveryIconKind(message: string): DeliveryIconKind {
  if (/pick\s*-?\s*up|collect/i.test(message)) return 'pickup';
  if (/custom|made to (measure|order)/i.test(message)) return 'custom';
  if (/quote/i.test(message)) return 'quote';

  return 'truck';
}
