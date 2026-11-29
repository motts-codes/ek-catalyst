// The short delivery/pickup label shown under a card's price and as the first trust-block row on
// the product page. A product's `__delivery` custom field always wins; without one, products in
// these categories get a default so the label doesn't have to be added to every product.
const CATEGORY_DEFAULTS: Array<{ prefix: string; message: string }> = [
  { prefix: '/appliances', message: '2-Day Pickup' },
  { prefix: '/windows', message: '2-Day Pickup' },
];

const trimmed = (value: string | null | undefined) => {
  const text = value?.trim();

  return text != null && text !== '' ? text : undefined;
};

// The label for a product, from its `__delivery` field or its category paths; undefined when neither applies.
export function deliveryMessageFor(
  categoryPaths: ReadonlyArray<string | null | undefined>,
  customFieldValue: string | null | undefined,
): string | undefined {
  const override = trimmed(customFieldValue);

  if (override != null) return override;

  return CATEGORY_DEFAULTS.find(({ prefix }) =>
    categoryPaths.some(
      (path) => path != null && (path === prefix || path.startsWith(`${prefix}/`)),
    ),
  )?.message;
}
