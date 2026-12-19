import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import * as z from 'zod';

import { Streamable } from '@/vibes/soul/lib/streamable';
import { CompareSection } from '@/vibes/soul/sections/compare-section';
import { getSessionCustomerAccessToken } from '~/auth';
import { singleProductCardTransformer } from '~/data-transformers/product-card-transformer';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { getMetadataAlternates } from '~/lib/seo/canonical';
import { pickPricesForTaxDisplay } from '~/lib/tax-pricing';

import { productCardAddToCartAction } from '../(faceted)/product-card-add-to-cart';

import { addToCart } from './_actions/add-to-cart';
import { CompareAnalyticsProvider } from './_components/compare-analytics-provider';
import { getComparedProducts } from './page-data';

const CompareParamsSchema = z.object({
  ids: z
    .union([z.string(), z.array(z.string()), z.undefined()])
    .transform((value) => {
      if (Array.isArray(value)) {
        return value;
      }

      if (typeof value === 'string') {
        return [...value.split(',')];
      }

      return undefined;
    })
    .transform((value) => value?.map((id) => parseInt(id, 10))),
});

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    ids?: string | string[];
  }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const t = await getTranslations({ locale, namespace: 'Compare' });
  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: '/compare', locale });

  return {
    title: makeswiftMetadata?.title || t('title'),
    ...(makeswiftMetadata?.description && { description: makeswiftMetadata.description }),
    alternates: await getMetadataAlternates({ path: '/compare', locale }),
    // Same as /search: the ?ids= combinations are endless and thin.
    robots: { index: false, follow: true },
  };
}

export default async function Compare(props: Props) {
  const { locale } = await props.params;

  setRequestLocale(locale);

  const t = await getTranslations('Compare');

  const streamableProducts = Streamable.from(async () => {
    const customerAccessToken = await getSessionCustomerAccessToken();
    const currencyCode = await getPreferredCurrencyCode();

    const searchParams = await props.searchParams;
    const parsed = CompareParamsSchema.parse(searchParams);
    const productIds = parsed.ids?.filter((id) => !Number.isNaN(id));

    const { products, taxDisplay } = await getComparedProducts(
      productIds,
      currencyCode,
      customerAccessToken,
    );
    const format = await getFormatter();

    // The card itself (badges, "Add to Cart" vs "Choose <option>", quote-only, stock) is built by
    // the shared card transformer so compare matches the category and search grids; only the
    // comparison rows below the card are compare-specific.
    return products.map((product) => ({
      ...singleProductCardTransformer(product, format, undefined, undefined, taxDisplay),
      description:
        product.description.trim() !== '' ? (
          <div dangerouslySetInnerHTML={{ __html: product.description }} />
        ) : undefined,
      customFields: [
        { name: t('sku'), value: product.sku },
        { name: t('weight'), value: `${product.weight?.value} ${product.weight?.unit}` },
        // `__*` custom fields are storefront flags (badges, delivery, quote-only), not specs.
        ...removeEdgesAndNodes(product.customFields)
          .filter(({ name }) => !name.startsWith('__'))
          .map(({ name, value }) => ({ name, value })),
      ],
      hasVariants: removeEdgesAndNodes(product.productOptions).some((option) => option.isRequired),
      isPreorder: product.availabilityV2.status === 'Preorder',
      disabled: product.availabilityV2.status === 'Unavailable' || !product.inventory.isInStock,
    }));
  });

  const streamableAnalyticsData = Streamable.from(async () => {
    const customerAccessToken = await getSessionCustomerAccessToken();
    const currencyCode = await getPreferredCurrencyCode();

    const searchParams = await props.searchParams;
    const parsed = CompareParamsSchema.parse(searchParams);
    const productIds = parsed.ids?.filter((id) => !Number.isNaN(id));

    const { products, taxDisplay } = await getComparedProducts(
      productIds,
      currencyCode,
      customerAccessToken,
    );

    return products.map((product) => {
      const prices = pickPricesForTaxDisplay(product, taxDisplay);

      return {
        id: product.entityId,
        name: product.name,
        sku: product.sku,
        brand: product.brand?.name ?? '',
        price: prices?.price.value ?? 0,
        currency: prices?.price.currencyCode ?? '',
      };
    });
  });

  return (
    <CompareAnalyticsProvider data={streamableAnalyticsData}>
      <CompareSection
        addToCartAction={addToCart}
        addToCartLabel={t('addToCart')}
        cardAddToCartAction={productCardAddToCartAction}
        descriptionLabel={t('description')}
        emptyStateTitle={t('noProductsToCompare')}
        nextLabel={t('next')}
        noDescriptionLabel={t('noDescription')}
        noOtherDetailsLabel={t('noOtherDetails')}
        noRatingsLabel={t('noRatings')}
        otherDetailsLabel={t('otherDetails')}
        previousLabel={t('previous')}
        products={streamableProducts}
        ratingLabel={t('rating')}
        showLessLabel={t('showLess')}
        showMoreLabel={t('showMore')}
        title={t('title')}
        viewOptionsLabel={t('viewOptions')}
      />
    </CompareAnalyticsProvider>
  );
}
