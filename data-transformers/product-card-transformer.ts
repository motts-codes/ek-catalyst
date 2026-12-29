// Builds the ProductCard `Product` (presentation shape) from a BigCommerce product. Used by the
// faceted grids (category/brand/search), the PDP related carousel, wishlist, etc. Derives the
// marketing badges (from __is_* custom fields) and `requiresOptions` (drives the card CTA) — both
// require the fragment to fetch customFields + productOptions. See docs/PRODUCT-CARD.md.
import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { ResultOf } from 'gql.tada';
import { getFormatter } from 'next-intl/server';

import { type Price } from '@/vibes/soul/primitives/price-label';
import {
  type CardVariants,
  Product,
  type RequiredOption,
} from '@/vibes/soul/primitives/product-card';
import { ExistingResultType } from '~/client/util';
import { ProductCardFragment } from '~/components/product-card/fragment';
import { WishlistItemProductFragment } from '~/components/wishlist/fragment';
import { finishSwatchFor, FinishSwatchMap } from '~/lib/cabinets/finish-swatches';
import {
  COUNTERTOP_PRICE_UNIT,
  isQuotedCountertop,
  materialFromCategoryPaths,
} from '~/lib/countertops/quote-form';
import { deliveryMessageFor } from '~/lib/delivery/delivery-message';
import { cardDefaultColorForPaths } from '~/lib/products/card-default-color';
import { hiddenVariantSkus } from '~/lib/products/hidden-variants';
import { type VariantScope } from '~/lib/products/variant-scope';

import { pricesTransformer, TaxDisplay } from './prices-transformer';

const getInventoryMessage = (
  product: ResultOf<typeof ProductCardFragment>,
  outOfStockMessage?: string,
  showBackorderMessage?: boolean,
) => {
  if (!product.inventory.isInStock) {
    return outOfStockMessage;
  }

  if (!showBackorderMessage || product.inventory.hasVariantInventory) {
    return undefined;
  }

  const { availableForBackorder, unlimitedBackorder, availableOnHand } =
    product.inventory.aggregated ?? {};

  if (availableOnHand) {
    return undefined;
  }

  const hasBackorderAvailablity = !!availableForBackorder || unlimitedBackorder;

  if (!hasBackorderAvailablity) {
    return undefined;
  }

  const baseVariant = removeEdgesAndNodes(product.variants).at(0);

  if (!baseVariant?.inventory?.byLocation) {
    return undefined;
  }

  const inventoryByLocation = removeEdgesAndNodes(baseVariant.inventory.byLocation).at(0);

  return inventoryByLocation?.backorderMessage ?? undefined;
};

// Marketing pills shown on the card, driven by the __is_* custom fields (value "yes"). Order:
// New, Bestseller, Trending. Colors reuse the PDP pill CSS variables so cards match the PDP.
// The pill for a free-text __badge value, or undefined for one not worth a pill: "Ships next
// day" already reads on the delivery line, and "Pick up in 48 hours" is the appliances' 2-day
// pickup, said elsewhere on the page (Arun, 29 Dec 2026). "Clearance" shows in the badge colour.
const SKIPPED_BADGES = [/^ships next day$/i, /^pick ?up in 48 hours$/i];

export const customBadgeStyle = (
  label: string,
): { label: string; color: string; textColor?: string } | undefined =>
  SKIPPED_BADGES.some((pattern) => pattern.test(label.trim()))
    ? undefined
    : { label, color: 'var(--pill-badge-background)' };

// Sale percentage from the __sale custom field. Returns a positive number, or undefined when the
// field is absent / empty / non-positive (so the card shows nothing).
const getSalePercent = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): number | undefined => {
  if (!('customFields' in product)) {
    return undefined;
  }

  const raw = removeEdgesAndNodes(product.customFields)
    .find((f) => f.name === '__sale')
    ?.value.replace('%', '')
    .trim();

  if (raw == null || raw === '') {
    return undefined;
  }

  const pct = Number(raw);

  return Number.isFinite(pct) && pct > 0 ? pct : undefined;
};

const getCardBadges = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): Array<{ label: string; color: string; textColor?: string }> => {
  if (!('customFields' in product)) {
    return [];
  }

  const fields = removeEdgesAndNodes(product.customFields);
  const isYes = (name: string) =>
    fields
      .find((f) => f.name === name)
      ?.value.trim()
      .toLowerCase() === 'yes';
  // A product is "on sale" when __sale holds a positive percentage.
  const onSale = getSalePercent(product) != null;
  const customBadge = fields.find((f) => f.name === '__badge')?.value.trim() || undefined;

  return [
    // Sale first (most prominent) — solid red pill with white text, unlike the pastel badges.
    onSale && {
      label: 'Sale',
      color: 'var(--pill-sale-background)',
      textColor: 'var(--pill-sale-text)',
    },
    isYes('__is_new') && { label: 'New', color: 'var(--pill-new-background)' },
    isYes('__is_bestseller') && { label: 'Bestseller', color: 'var(--pill-bestseller-background)' },
    isYes('__is_trending') && { label: 'Trending', color: 'var(--pill-trending-background)' },
    // Free-text pill from the __badge custom field ("SHIPS NEXT DAY" on the vanity tops);
    // "Clearance" reads black with white text (Arun, 29 Dec 2026).
    customBadge != null && customBadgeStyle(customBadge),
  ].filter((b): b is { label: string; color: string; textColor?: string } => Boolean(b));
};

// The photo shown while the card is hovered: the first gallery image that is not the default one.
const getHoverImage = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): { src: string; alt: string } | undefined => {
  if (!('images' in product)) {
    return undefined;
  }

  const defaultUrl = product.defaultImage?.url;
  const next = removeEdgesAndNodes(product.images).find(
    (image) => !image.isDefault && image.url !== defaultUrl,
  );

  return next ? { src: next.url, alt: next.altText || product.name } : undefined;
};

// A trimmed custom-field value, or undefined when absent/empty.
const getCustomFieldValue = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
  name: string,
): string | undefined => {
  if (!('customFields' in product)) {
    return undefined;
  }

  const value = removeEdgesAndNodes(product.customFields)
    .find((f) => f.name === name)
    ?.value.trim();

  return value !== undefined && value !== '' ? value : undefined;
};

const categoryPaths = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): string[] =>
  'categories' in product ? removeEdgesAndNodes(product.categories).map((c) => c.path) : [];

// Cabinet cards carry their SKU code in a pill: contractors quote "B12 (RT1)", and on most
// lines the product name doesn't contain it ("Avon Assembled 12 in. W x …"). Store SKUs are
// "<code> - <LINE>" ("B12 (RT1) - EM MANHATTAN HG"); the pill shows the code, the tooltip the
// whole SKU. Only for products in the Cabinets tree: other departments' SKUs are manufacturer
// part numbers the name already carries.
const CABINETS_PATH_PREFIX = '/cabinets/';

const getCabinetSku = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): Product['sku'] => {
  const sku = 'sku' in product && typeof product.sku === 'string' ? product.sku.trim() : '';

  if (sku === '' || !categoryPaths(product).some((path) => path.startsWith(CABINETS_PATH_PREFIX))) {
    return undefined;
  }

  const code = sku.split(' - ')[0]?.trim() ?? sku;

  return { code: code === '' ? sku : code, full: sku };
};

const isQuoteOnly = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): boolean =>
  isQuotedCountertop(categoryPaths(product), getCustomFieldValue(product, '__quote_only'));

// Delivery/pickup message shown on the card after the price: the store's "Shipping" custom field
// (e.g. "Ships Next Day"), else the category default (Appliances/Windows: "2 Day Pickup"), else nothing.
const getDeliveryMessage = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): string | undefined =>
  deliveryMessageFor(
    categoryPaths(product),
    'customFields' in product ? removeEdgesAndNodes(product.customFields) : [],
  );

const plural = (noun: string, count: number): string => {
  if (count === 1) return noun;

  return noun.endsWith('f') ? `${noun.slice(0, -1)}ves` : `${noun}s`;
};

// The cabinets' door_shelf_drawer custom field ("2 Door |1 Shelf | 1 Drawer") as a tidy line:
// "2 doors · 1 shelf · 1 drawer". Zero counts are left out; absent → nothing shown.
const getSpecLine = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
): string | undefined => {
  const raw = getCustomFieldValue(product, 'door_shelf_drawer');

  if (!raw) return undefined;

  const parts = raw
    .split('|')
    .map((part) => /^\s*(\d+)\s*([A-Za-z]+)/.exec(part))
    .filter((m): m is RegExpExecArray => m != null)
    .map((m) => ({ count: Number(m[1]), noun: (m[2] ?? '').toLowerCase() }))
    .filter(({ count }) => count > 0)
    .map(({ count, noun }) => `${count} ${plural(noun, count)}`);

  return parts.length > 0 ? parts.join(' · ') : undefined;
};

// The product's required options, with swatch colours where BigCommerce has them. The card
// shows swatches for a single small swatch option and names the choice in the CTA otherwise.
const getRequiredOptions = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
  // Master-list swatch photos by colour name, for values BigCommerce holds only a hex for.
  finishSwatches?: FinishSwatchMap,
): RequiredOption[] | undefined => {
  if (!('productOptions' in product)) {
    return undefined;
  }

  return removeEdgesAndNodes(product.productOptions)
    .filter((option) => option.isRequired)
    .map((option) => {
      const values =
        'values' in option && option.displayStyle === 'Swatch'
          ? removeEdgesAndNodes(option.values)
          : [];
      const swatches = values.flatMap((value) =>
        '__typename' in value && value.__typename === 'SwatchOptionValue'
          ? [
              {
                id: value.entityId,
                label: value.label,
                color: value.hexColors[0] ?? undefined,
                image: value.imageUrl ?? finishSwatchFor(finishSwatches, value.label)?.image,
                isDefault: value.isDefault,
              },
            ]
          : [],
      );

      return {
        id: option.entityId,
        name: option.displayName,
        swatches: swatches.length > 0 ? swatches : undefined,
      };
    });
};

// Money for a variant's price block, formatted like the product's.
const variantMoney = (
  inc: { value: number; currencyCode: string },
  ex: { value: number; currencyCode: string },
  format: ExistingResultType<typeof getFormatter>,
) => ({
  inc: format.number(inc.value, { style: 'currency', currency: inc.currencyCode }),
  ex: format.number(ex.value, { style: 'currency', currency: ex.currencyCode }),
});

// For the card's swatch option: each option value -> its variant's photo, price and
// purchasability, so choosing a swatch swaps the card to that variant.
const getCardVariants = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
  optionId: number | undefined,
  format: ExistingResultType<typeof getFormatter>,
): CardVariants | undefined => {
  if (optionId == null || !('variants' in product)) {
    return undefined;
  }

  const entries = removeEdgesAndNodes(product.variants).flatMap((variant) => {
    if (!('options' in variant)) return [];

    const option = removeEdgesAndNodes(variant.options).find((o) => o.entityId === optionId);
    const valueId = option ? removeEdgesAndNodes(option.values)[0]?.entityId : undefined;

    if (valueId == null) return [];

    const inc = variant.variantPricesIncludingTax;
    const ex = variant.variantPricesExcludingTax;
    let price: Price | undefined;

    if (inc?.price && ex?.price) {
      const current = variantMoney(inc.price, ex.price, format);
      const onSale =
        inc.basePrice && ex.basePrice && inc.salePrice && inc.price.value < inc.basePrice.value;

      price =
        onSale && inc.basePrice && ex.basePrice
          ? { type: 'sale', previous: variantMoney(inc.basePrice, ex.basePrice, format), current }
          : { type: 'plain', money: current };
    }

    return [
      [
        String(valueId),
        {
          image: variant.defaultImage
            ? { src: variant.defaultImage.url, alt: variant.defaultImage.altText || product.name }
            : undefined,
          price,
          purchasable: variant.isPurchasable,
        },
      ] as const,
    ];
  });

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

const normaliseLabel = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');

// The variant whose colour value is labelled `color` (a listing's preferred card colour,
// lib/products/card-default-color.ts): its photo for the card and the option/value pair for the
// product link, so the product page opens on the same colour. Undefined when the product has no
// such value or no variant with a photo for it among the first 50; the card then keeps its
// default photo and plain link.
const preferredColorVariant = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
  color: string | undefined,
): { image: { src: string; alt: string }; href: string; valueId: number } | undefined => {
  if (color == null || !('productOptions' in product) || !('variants' in product)) return undefined;

  const wanted = normaliseLabel(color);
  const match = removeEdgesAndNodes(product.productOptions)
    .filter((option) => /colou?r/i.test(option.displayName) && 'values' in option)
    .flatMap((option) =>
      'values' in option
        ? removeEdgesAndNodes(option.values).map((value) => ({ option, value }))
        : [],
    )
    .find(({ value }) => normaliseLabel(value.label) === wanted);

  if (match == null) return undefined;

  const variant = removeEdgesAndNodes(product.variants).find(
    (v) =>
      'options' in v &&
      v.defaultImage != null &&
      removeEdgesAndNodes(v.options).some((o) =>
        removeEdgesAndNodes(o.values).some((value) => value.entityId === match.value.entityId),
      ),
  );

  if (variant?.defaultImage == null) return undefined;

  return {
    image: { src: variant.defaultImage.url, alt: variant.defaultImage.altText || product.name },
    href: `${product.path}?${match.option.entityId}=${match.value.entityId}`,
    valueId: match.value.entityId,
  };
};

// The card's swatch row starts on the listing's preferred colour: that value becomes the
// option's default for the card (the product's own default stays as BigCommerce has it).
const withPreferredDefault = (
  options: RequiredOption[] | undefined,
  valueId: number | undefined,
): RequiredOption[] | undefined =>
  valueId == null
    ? options
    : options?.map((option) =>
        option.swatches?.some((swatch) => swatch.id === valueId)
          ? {
              ...option,
              swatches: option.swatches.map((swatch) => ({
                ...swatch,
                isDefault: swatch.id === valueId,
              })),
            }
          : option,
      );

// A listing's variant scope (lib/products/variant-scope.ts) resolved to this product's option and
// value ids; undefined when the product has no such option or value.
interface ScopedValue {
  optionId: number;
  valueId: number;
}

const resolveScope = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
  scope: VariantScope | undefined,
): ScopedValue | undefined => {
  if (!scope || !('productOptions' in product)) return undefined;

  const option = removeEdgesAndNodes(product.productOptions).find(
    (candidate) => candidate.displayName === scope.option,
  );

  if (!option || !('values' in option)) return undefined;

  const value = removeEdgesAndNodes(option.values).find((v) => v.label === scope.value);

  return value ? { optionId: option.entityId, valueId: value.entityId } : undefined;
};

// Whether a card-fragment variant is composed with the scoped option value.
const variantHasValue = (
  variant: {
    options: {
      edges: Array<{
        node: { entityId: number; values: { edges: Array<{ node: { entityId: number } }> | null } };
      }> | null;
    };
  },
  scoped: ScopedValue,
) =>
  removeEdgesAndNodes(variant.options).some(
    (option) =>
      option.entityId === scoped.optionId &&
      removeEdgesAndNodes(option.values).some((value) => value.entityId === scoped.valueId),
  );

// The card price. A product with variants this storefront does not sell
// (lib/products/hidden-variants.ts), or a listing scoped to one option value, is priced from the
// variants that remain, so a hidden cheaper size or the other core does not set the "from" price.
const cardPrice = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
  format: ExistingResultType<typeof getFormatter>,
  taxDisplay: TaxDisplay | null | undefined,
  scoped: ScopedValue | undefined,
): Price | undefined => {
  const hidden = hiddenVariantSkus(product.entityId);
  const inc = product.pricesIncludingTax;
  const ex = product.pricesExcludingTax;

  if ((hidden.size === 0 && !scoped) || !('variants' in product) || !inc || !ex) {
    return pricesTransformer(product, format, taxDisplay);
  }

  const priced = removeEdgesAndNodes(product.variants).flatMap((variant) => {
    const vInc = variant.variantPricesIncludingTax;
    const vEx = variant.variantPricesExcludingTax;
    const inScope = !scoped || variantHasValue(variant, scoped);

    return inScope && !hidden.has(variant.sku) && vInc && vEx ? [{ inc: vInc, ex: vEx }] : [];
  });

  if (priced.length === 0) return pricesTransformer(product, format, taxDisplay);

  const byPrice = [...priced].sort((a, b) => a.inc.price.value - b.inc.price.value);
  const low = byPrice[0];
  const high = byPrice[byPrice.length - 1];

  if (!low || !high) return pricesTransformer(product, format, taxDisplay);

  return pricesTransformer(
    {
      pricesIncludingTax: {
        ...inc,
        price: low.inc.price,
        basePrice: low.inc.basePrice,
        salePrice: low.inc.salePrice,
        priceRange: { min: low.inc.price, max: high.inc.price },
      },
      pricesExcludingTax: {
        ...ex,
        price: low.ex.price,
        basePrice: low.ex.basePrice,
        salePrice: low.ex.salePrice,
        priceRange: { min: low.ex.price, max: high.ex.price },
      },
    },
    format,
    taxDisplay,
  );
};

export const singleProductCardTransformer = (
  product: ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>,
  format: ExistingResultType<typeof getFormatter>,
  outOfStockMessage?: string,
  showBackorderMessage?: boolean,
  taxDisplay?: TaxDisplay | null,
  preferredColor?: string,
  scope?: VariantScope,
  /** Cabinet colour swatch photos by name (lib/cabinets/finish-swatches). */
  swatches?: FinishSwatchMap,
): Product => {
  const preferred = preferredColorVariant(
    product,
    preferredColor ?? cardDefaultColorForPaths(categoryPaths(product)),
  );
  const scoped = resolveScope(product, scope);
  // The PDP reads `?<optionId>=<valueId>` as a preselection, so the scoped card opens on its core.
  const scopedHref = scoped ? `${product.path}?${scoped.optionId}=${scoped.valueId}` : undefined;

  return {
    id: product.entityId.toString(),
    title: product.name,
    href: preferred?.href ?? scopedHref ?? product.path,
    image:
      preferred?.image ??
      (product.defaultImage
        ? { src: product.defaultImage.url, alt: product.defaultImage.altText || product.name }
        : undefined),
    hoverImage: getHoverImage(product),
    price: cardPrice(product, format, taxDisplay, scoped),
    subtitle: product.brand?.name ?? undefined,
    sku: getCabinetSku(product),
    badges: getCardBadges(product),
    salePercent: getSalePercent(product),
    deliveryMessage: getDeliveryMessage(product),
    specLine: getSpecLine(product),
    // Quote-only products (countertops, by category; __quote_only overrides): "Request a quote"
    // replaces the cart CTA and the delivery line is hidden; the price reads per sq. ft. unless
    // __price_unit says otherwise.
    quoteOnly: isQuoteOnly(product),
    quoteMaterial: isQuoteOnly(product)
      ? materialFromCategoryPaths(categoryPaths(product))
      : undefined,
    priceUnit:
      getCustomFieldValue(product, '__price_unit') ??
      (isQuoteOnly(product) ? COUNTERTOP_PRICE_UNIT : undefined),
    requiresOptions:
      'productOptions' in product
        ? removeEdgesAndNodes(product.productOptions).some((o) => o.isRequired)
        : undefined,
    requiredOptions: withPreferredDefault(
      getRequiredOptions(product, swatches),
      preferred?.valueId ?? scoped?.valueId,
    ),
    cardVariants: getCardVariants(
      product,
      getRequiredOptions(product, swatches)?.find((option) => option.swatches != null)?.id,
      format,
    ),
    rating: product.reviewSummary.averageRating,
    numberOfReviews: product.reviewSummary.numberOfReviews,
    // BigCommerce's verdict (tracked stock at zero, or unavailable): the card then offers a call
    // instead of an add that the API would refuse.
    outOfStock: 'inventory' in product ? !product.inventory.isInStock : undefined,
    inventoryMessage:
      'variants' in product
        ? getInventoryMessage(product, outOfStockMessage, showBackorderMessage)
        : undefined,
  };
};

export const productCardTransformer = (
  products: Array<ResultOf<typeof ProductCardFragment | typeof WishlistItemProductFragment>>,
  format: ExistingResultType<typeof getFormatter>,
  outOfStockMessage?: string,
  showBackorderMessage?: boolean,
  taxDisplay?: TaxDisplay | null,
  /** A colour every card should show when the product has it; by default the product's own
   *  category decides (lib/products/card-default-color.ts). */
  preferredColor?: string,
  /** The one option value this listing stands for (lib/products/variant-scope.ts). */
  scope?: VariantScope,
  /** Cabinet colour swatch photos by name (lib/cabinets/finish-swatches). */
  swatches?: FinishSwatchMap,
): Product[] => {
  return products.map((product) =>
    singleProductCardTransformer(
      product,
      format,
      outOfStockMessage,
      showBackorderMessage,
      taxDisplay,
      preferredColor,
      scope,
      swatches,
    ),
  );
};
