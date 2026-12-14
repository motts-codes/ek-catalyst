// Server-safe helpers for the card's options CTA (the swatch picker itself is a client component).

export interface RequiredOption {
  id: number;
  name: string;
  /** Present when BigCommerce shows this option as colour/image swatches. */
  swatches?: Array<{
    id: number;
    label: string;
    color?: string;
    image?: string;
    isDefault: boolean;
  }>;
}

// A swatch row scrolls sideways past the card's width (SwatchRow), so any number of colours
// fits on a card (Arun, 14 Dec 2026: show the colours, scroll when there are many).

const SIZE_WORDS = /\b(width|height|size|length|depth)\b/i;

// "Choose size" / "Choose finish" / "Choose color": the CTA names the one thing the shopper has
// to pick, from the product's own required option names. Several options -> "Choose options".
export function optionsCtaLabel(options: RequiredOption[] | undefined): string {
  if (options == null || options.length === 0) return 'Choose options';

  const names = options.map((option) => option.name.trim());

  if (names.every((candidate) => SIZE_WORDS.test(candidate))) return 'Choose size';

  const only = names.length === 1 ? names[0] : undefined;

  if (only == null) return 'Choose options';
  if (/colou?r/i.test(only)) return 'Choose color';
  if (/finish/i.test(only)) return 'Choose finish';

  return only.length <= 14 ? `Choose ${only.toLowerCase()}` : 'Choose options';
}

// A single swatch option can be chosen on the card itself: the swatches sit above
// "Add to Cart", the first (or default) one preselected, so a colour pick is one click and the
// add is the next, with no product page in between.
export function cardSwatchOption(options: RequiredOption[] | undefined): RequiredOption | null {
  if (options?.length !== 1) return null;

  const [option] = options;

  return option != null && (option.swatches?.length ?? 0) >= 2 ? option : null;
}

// The one swatch option of a product that also needs other choices (a closet unit's Size and
// Color): its colours still show on the card, a pick swaps the photo, and "Choose options"
// opens the product page on that colour. Null when there is no, or more than one, swatch option.
export function cardColorOption(options: RequiredOption[] | undefined): RequiredOption | null {
  if (options == null || options.length < 2) return null;

  const swatchOptions = options.filter((option) => (option.swatches?.length ?? 0) >= 2);

  return swatchOptions.length === 1 ? (swatchOptions[0] ?? null) : null;
}

// What the card's variant provider starts from: the small-swatch option's default (or first)
// value, and the option whose value a product-page link should carry (the small-swatch option,
// else the colour option a collection page's finish picks).
export function cardVariantSetup(options: RequiredOption[] | undefined): {
  initial: number | undefined;
  optionId: number | undefined;
  finishOption: RequiredOption | undefined;
} {
  const small = cardSwatchOption(options);
  const color = colorSwatchOption(options);
  const onCard = small ?? cardColorOption(options);

  return {
    initial: onCard?.swatches?.find((s) => s.isDefault)?.id ?? onCard?.swatches?.[0]?.id,
    optionId: (onCard ?? color)?.id,
    finishOption: color ?? undefined,
  };
}

// The product's one required option when it is a swatch (any number of values): the cabinet
// lines' "Color". A collection page with a page-level finish chooses its value for every card.
export function colorSwatchOption(options: RequiredOption[] | undefined): RequiredOption | null {
  if (options?.length !== 1) return null;

  const [option] = options;

  return option != null && (option.swatches?.length ?? 0) >= 2 ? option : null;
}
