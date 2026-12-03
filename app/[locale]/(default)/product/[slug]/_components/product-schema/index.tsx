import {
  ItemAvailability,
  OfferItemCondition,
  ProductGroup,
  Product as ProductSchemaType,
  WithContext,
} from 'schema-dts';

import { PricingFragment } from '~/client/fragments/pricing';
import { FragmentOf } from '~/client/graphql';
import { JsonLd } from '~/components/seo/json-ld';
import { TaxDisplay } from '~/data-transformers/prices-transformer';
import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';
import { SALE_PRICE_VALID_UNTIL } from '~/lib/seo/schema';
import { pickPricesForTaxDisplay } from '~/lib/tax-pricing';

import type { SchemaVariant } from '../../page-data';

import { ProductSchemaFragment } from './fragment';

interface Props {
  product: FragmentOf<typeof ProductSchemaFragment> & FragmentOf<typeof PricingFragment>;
  taxDisplay?: TaxDisplay | null;
  // Countertops are quoted, not carted: no price is shown and nothing can be bought on the page,
  // so the markup carries no Offer (an Offer there would misstate price and availability).
  quoteOnly?: boolean;
  // The product's variants when it has more than one (closets by size and colour, windows by
  // width and height…): the record then becomes a ProductGroup with one Product per variant.
  variants?: SchemaVariant[];
}

const ITEM_CONDITION: Record<'NEW' | 'USED' | 'REFURBISHED', OfferItemCondition> = {
  NEW: 'https://schema.org/NewCondition',
  USED: 'https://schema.org/UsedCondition',
  REFURBISHED: 'https://schema.org/RefurbishedCondition',
};

const IN_STOCK: ItemAvailability = 'https://schema.org/InStock';
const OUT_OF_STOCK: ItemAvailability = 'https://schema.org/OutOfStock';
const PRE_ORDER: ItemAvailability = 'https://schema.org/PreOrder';
const BACK_ORDER: ItemAvailability = 'https://schema.org/BackOrder';

interface AvailabilitySource {
  availabilityV2: { status: 'Available' | 'Preorder' | 'Unavailable' };
  inventory: {
    isInStock: boolean;
    aggregated: { availableForBackorder: number | null; unlimitedBackorder: boolean } | null;
  };
}

// BigCommerce's availability says whether a product may be sold at all; its inventory says
// whether it is on the shelf today. The PDP shows "Out of stock" from the inventory, so the
// schema follows the same source (the old mapping said InStock for anything sellable).
function schemaAvailability(product: AvailabilitySource): ItemAvailability {
  const { status } = product.availabilityV2;

  if (status === 'Preorder') return PRE_ORDER;
  if (status === 'Unavailable') return OUT_OF_STOCK;
  if (product.inventory.isInStock) return IN_STOCK;

  const aggregated = product.inventory.aggregated;
  const backorderable =
    (aggregated?.unlimitedBackorder ?? false) || (aggregated?.availableForBackorder ?? 0) > 0;

  return backorderable ? BACK_ORDER : OUT_OF_STOCK;
}

// Which schema.org variant property an option stands for, by the option's name on this store
// ("Color", "Size", "Width Size", "Height"…). Anything else is kept as a named property.
function variesBy(optionName: string): 'color' | 'size' | null {
  const name = optionName.toLowerCase();

  if (/colou?r|finish/.test(name)) return 'color';
  if (/size|width|height|depth|length/.test(name)) return 'size';

  return null;
}

// GTIN-8 / -12 / -13 / -14 (UPC, EAN, ISBN-13 included): digits only, and the GS1 mod-10 check
// digit must hold. Dashes and spaces around the digits are tolerated.
function isValidGtin(raw: string): boolean {
  const digits = raw.replace(/[\s-]/g, '');

  if (!/^\d+$/.test(digits) || ![8, 12, 13, 14].includes(digits.length)) return false;

  const body = digits.slice(0, -1);
  const check = Number(digits.at(-1));
  const sum = Array.from(body, Number)
    .reverse()
    .reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);

  return (10 - (sum % 10)) % 10 === check;
}

// The product's record: name, image, identifiers, brand, rating and the Offer, every URL
// absolute. The id (`<url>#product`) is shared with the review node the reviews section emits, so
// the two merge into one record. With variants it is a ProductGroup: the family's shared details
// here, each variant below with its own sku, price, stock and URL (the option values as the same
// query string the page's option picker writes).
export const ProductSchema = async ({
  product,
  taxDisplay,
  quoteOnly = false,
  variants = [],
}: Props) => {
  const base = await getSiteBaseUrl();
  const url = absoluteUrl(base, product.path);

  const productImage = product.defaultImage
    ? product.defaultImage.url.replace('{:size}', 'original')
    : null;
  const image = productImage ? { image: productImage } : null;

  const sku = product.sku ? { sku: product.sku } : null;
  // A GTIN that fails its check digit is a data-entry slip; Google rejects the whole product
  // record for it, so it is left out rather than published.
  const gtin = product.gtin && isValidGtin(product.gtin) ? { gtin: product.gtin } : null;
  const mpn = product.mpn ? { mpn: product.mpn } : null;

  const brand = product.brand
    ? {
        '@type': 'Brand' as const,
        url: absoluteUrl(base, product.brand.path),
        name: product.brand.name,
      }
    : null;

  const aggregateRating =
    product.reviewSummary.numberOfReviews > 0
      ? {
          '@type': 'AggregateRating' as const,
          ratingValue: product.reviewSummary.averageRating,
          reviewCount: product.reviewSummary.numberOfReviews,
        }
      : null;

  const itemCondition = ITEM_CONDITION[product.condition ?? 'NEW'];
  const availability = schemaAvailability(product);

  // The live countertop descriptions end with "Please call 860-247-1000 for pricing"; the PDP
  // hides that line (the quote / call buttons say it), so the schema does too. The
  // "Specifications:" block EK writes into descriptions is the PDP's Product Specs table
  // (lib/products/description-specs), so the schema description stops before it and reads as
  // prose; its "About this item:" label goes too (the bullets stand on their own).
  const description = product.plainTextDescription
    .replace(/\s*Please call[^.]*?for pricing\.?/gi, '')
    .replace(/\s*Specifications\s*:[\s\S]*$/i, '')
    .replace(/\s*About this item\s*:\s*/i, ' ')
    .replace(/\s*•\s*/g, ' • ')
    .replace(/\s+/g, ' ')
    .trim();

  const shared = {
    '@id': `${url}#product`,
    name: product.name,
    url,
    ...(description && { description }),
    ...(brand && { brand }),
    ...(aggregateRating && { aggregateRating }),
    ...image,
  };

  if (variants.length > 1) {
    const optionNames = [...new Set(variants.flatMap((v) => v.options.map((o) => o.optionName)))];
    const productGroup: WithContext<ProductGroup> = {
      '@context': 'https://schema.org',
      '@type': 'ProductGroup',
      ...shared,
      productGroupID: product.sku || product.path,
      variesBy: optionNames.map((name) => {
        const kind = variesBy(name);

        return kind ? `https://schema.org/${kind}` : name;
      }),
      hasVariant: variants.map((variant) =>
        variantNode(variant, {
          url,
          name: product.name,
          image: productImage,
          itemCondition,
          quoteOnly,
        }),
      ),
    };

    return <JsonLd data={productGroup} />;
  }

  const productSchema: WithContext<ProductSchemaType> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    ...shared,
    ...sku,
    ...gtin,
    ...mpn,
    ...(quoteOnly
      ? {}
      : { offers: offerFor(product, taxDisplay, url, itemCondition, availability) }),
  };

  return <JsonLd data={productSchema} />;
};

// One variant of the family: "<product> – 18 in., White Frozen Wood", its own sku, image, price
// and stock, at the URL that opens the page on that variant.
function variantNode(
  variant: SchemaVariant,
  family: {
    url: string;
    name: string;
    image: string | null;
    itemCondition: OfferItemCondition;
    quoteOnly: boolean;
  },
) {
  const query = variant.options.map((o) => `${o.optionId}=${o.valueId}`).join('&');
  const variantUrl = query ? `${family.url}?${query}` : family.url;
  const labels = variant.options.map((o) => o.label);
  const image = variant.image?.replace('{:size}', 'original') ?? family.image;
  const inStock = variant.inStock ?? variant.isPurchasable;

  const properties: Record<string, string> = {};
  const extra: Array<{ '@type': 'PropertyValue'; name: string; value: string }> = [];

  variant.options.forEach((option) => {
    const kind = variesBy(option.optionName);

    if (kind && !(kind in properties)) properties[kind] = option.label;
    else extra.push({ '@type': 'PropertyValue', name: option.optionName, value: option.label });
  });

  return {
    '@type': 'Product' as const,
    '@id': `${variantUrl}#variant`,
    name: labels.length > 0 ? `${family.name} – ${labels.join(', ')}` : family.name,
    sku: variant.sku,
    url: variantUrl,
    ...(image && { image }),
    ...properties,
    ...(extra.length > 0 && { additionalProperty: extra }),
    ...(family.quoteOnly || !variant.price
      ? {}
      : {
          offers: {
            '@type': 'Offer' as const,
            price: variant.price.value,
            priceCurrency: variant.price.currencyCode,
            availability: inStock ? IN_STOCK : OUT_OF_STOCK,
            itemCondition: family.itemCondition,
            url: variantUrl,
            ...(variant.onSale ? { priceValidUntil: SALE_PRICE_VALID_UNTIL } : {}),
          },
        }),
  };
}

// A single price is an Offer with `price`; a price range (variant prices differ) is an
// AggregateOffer with low and high, which is how Google reads a range.
function offerFor(
  product: Props['product'],
  taxDisplay: TaxDisplay | null | undefined,
  url: string,
  itemCondition: OfferItemCondition,
  availability: ItemAvailability,
) {
  const prices = pickPricesForTaxDisplay(product, taxDisplay);

  if (!prices) return { '@type': 'Offer' as const, itemCondition, availability, url };

  // A sale price (lower than the base price) is good until the end of the promotional period.
  const onSale =
    prices.salePrice != null ||
    (prices.basePrice != null && prices.price.value < prices.basePrice.value);
  const common = {
    itemCondition,
    availability,
    url,
    ...(onSale ? { priceValidUntil: SALE_PRICE_VALID_UNTIL } : {}),
  };

  const { min, max } = prices.priceRange;

  if (min.value !== max.value) {
    return {
      '@type': 'AggregateOffer' as const,
      lowPrice: min.value,
      highPrice: max.value,
      priceCurrency: prices.price.currencyCode,
      ...common,
    };
  }

  return {
    '@type': 'Offer' as const,
    price: prices.price.value,
    priceCurrency: prices.price.currencyCode,
    ...common,
  };
}
