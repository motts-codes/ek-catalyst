import {
  ItemAvailability,
  OfferItemCondition,
  Product as ProductSchemaType,
  WithContext,
} from 'schema-dts';

import { PricingFragment } from '~/client/fragments/pricing';
import { FragmentOf } from '~/client/graphql';
import { JsonLd } from '~/components/seo/json-ld';
import { TaxDisplay } from '~/data-transformers/prices-transformer';
import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';
import { pickPricesForTaxDisplay } from '~/lib/tax-pricing';

import { ProductSchemaFragment } from './fragment';

interface Props {
  product: FragmentOf<typeof ProductSchemaFragment> & FragmentOf<typeof PricingFragment>;
  taxDisplay?: TaxDisplay | null;
  // Countertops are quoted, not carted: no price is shown and nothing can be bought on the page,
  // so the markup carries no Offer (an Offer there would misstate price and availability).
  quoteOnly?: boolean;
}

const ITEM_CONDITION: Record<'NEW' | 'USED' | 'REFURBISHED', OfferItemCondition> = {
  NEW: 'https://schema.org/NewCondition',
  USED: 'https://schema.org/UsedCondition',
  REFURBISHED: 'https://schema.org/RefurbishedCondition',
};

const AVAILABILITY: Record<'Preorder' | 'Unavailable' | 'Available', ItemAvailability> = {
  Preorder: 'https://schema.org/PreOrder',
  Unavailable: 'https://schema.org/OutOfStock',
  Available: 'https://schema.org/InStock',
};

// The buyable product's record: name, image, identifiers, brand, rating and the Offer, every URL
// absolute. The product's id (`<url>#product`) is shared with the review node the reviews section
// emits, so the two merge into one Product.
export const ProductSchema = async ({ product, taxDisplay, quoteOnly = false }: Props) => {
  const base = await getSiteBaseUrl();
  const url = absoluteUrl(base, product.path);

  const image = product.defaultImage
    ? { image: product.defaultImage.url.replace('{:size}', 'original') }
    : null;

  const sku = product.sku ? { sku: product.sku } : null;
  const gtin = product.gtin ? { gtin: product.gtin } : null;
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
  const availability = AVAILABILITY[product.availabilityV2.status];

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

  const productSchema: WithContext<ProductSchemaType> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    url,
    ...(description && { description }),
    ...(brand && { brand }),
    ...(aggregateRating && { aggregateRating }),
    ...image,
    ...sku,
    ...gtin,
    ...mpn,
    ...(quoteOnly
      ? {}
      : { offers: offerFor(product, taxDisplay, url, itemCondition, availability) }),
  };

  return <JsonLd data={productSchema} />;
};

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
  const common = { itemCondition, availability, url };

  if (!prices) return { '@type': 'Offer' as const, ...common };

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
