import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { createLoader, SearchParams } from 'nuqs/server';
import { cache } from 'react';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import { createCompareLoader } from '@/vibes/soul/primitives/compare-drawer/loader';
import { ProductsListSection } from '@/vibes/soul/sections/products-list-section';
import { getFilterParsers } from '@/vibes/soul/sections/products-list-section/filter-parsers';
import { getSessionCustomerAccessToken } from '~/auth';
import { Image } from '~/components/image';
import { BreadcrumbSchema } from '~/components/seo/breadcrumb-schema';
import { WebPageSchema } from '~/components/seo/web-page-schema';
import { facetsTransformer } from '~/data-transformers/facets-transformer';
import { productCardTransformer } from '~/data-transformers/product-card-transformer';
import { brandHeading } from '~/lib/brands/brand-h1';
import { brandDisplayName, brandLogoFor } from '~/lib/brands/brand-logos';
import { QUOTE_PAGE_HREF } from '~/lib/countertops/quote-form';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { getMetadataAlternates } from '~/lib/seo/canonical';
import { socialMeta } from '~/lib/seo/social';
import { cardWishlistAction } from '~/lib/wishlist/card-wishlist-action';
import { getSavedItems } from '~/lib/wishlist/saved-items';

import { MAX_COMPARE_LIMIT } from '../../../compare/page-data';
import { getCompareProducts as getCompareProductsData } from '../../fetch-compare-products';
import { fetchFacetedSearch } from '../../fetch-faceted-search';
import {
  numberedPaginationInfo,
  PAGE_PARAM,
  pageNumber,
  resolvePageCursor,
} from '../../paged-search';
import { productCardAddToCartAction } from '../../product-card-add-to-cart';

import { getBrandPageData } from './page-data';

const getCachedBrand = cache((brandId: string) => {
  return {
    brand: [brandId],
  };
});

const compareLoader = createCompareLoader();

const createBrandSearchParamsLoader = cache(
  async (brandId: string, customerAccessToken?: string) => {
    const cachedBrand = getCachedBrand(brandId);
    const brandSearch = await fetchFacetedSearch(cachedBrand, undefined, customerAccessToken);
    const brandFacets = brandSearch.facets.items.filter(
      (facet) => facet.__typename !== 'BrandSearchFilter',
    );
    const transformedBrandFacets = await facetsTransformer({
      refinedFacets: brandFacets,
      allFacets: brandFacets,
      searchParams: {},
    });
    const brandFilters = transformedBrandFacets.filter((facet) => facet != null);
    const filterParsers = getFilterParsers(brandFilters);

    // If there are no filters, return `null`, since calling `createLoader` with an empty
    // object will throw the following cryptic error:
    //
    // ```
    // Error: [nuqs] Empty search params cache. Search params can't be accessed in Layouts.
    //   See https://err.47ng.com/NUQS-500
    // ```
    if (Object.keys(filterParsers).length === 0) {
      return null;
    }

    return createLoader(filterParsers);
  },
);

interface Props {
  params: Promise<{
    slug: string;
    locale: string;
  }>;
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, locale } = await props.params;
  const customerAccessToken = await getSessionCustomerAccessToken();

  const brandId = Number(slug);

  const { brand } = await getBrandPageData(brandId, customerAccessToken);

  if (!brand) {
    return notFound();
  }

  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: brand.path, locale });

  const { pageTitle, metaDescription, metaKeywords } = brand.seo;

  // An authored title is final (SEO sheet, 19 Dec 2026); only the bare brand name takes the
  // layout's " - Express Kitchens" template.
  const authoredTitle = makeswiftMetadata?.title || pageTitle;

  return {
    title: authoredTitle ? { absolute: authoredTitle } : brand.name,
    ...((makeswiftMetadata?.description || metaDescription) && {
      description: makeswiftMetadata?.description || metaDescription,
    }),
    ...(metaKeywords && { keywords: metaKeywords.split(',') }),
    ...(brand.path && {
      alternates: await getMetadataAlternates({ path: brand.path, locale }),
      ...socialMeta({ path: brand.path }),
    }),
  };
}

export default async function Brand(props: Props) {
  const { locale, slug } = await props.params;
  const customerAccessToken = await getSessionCustomerAccessToken();

  setRequestLocale(locale);

  const t = await getTranslations('Faceted');

  const brandId = Number(slug);

  const { brand, settings } = await getBrandPageData(brandId, customerAccessToken);

  if (!brand) {
    return notFound();
  }

  const showRating = Boolean(settings?.reviews.enabled && settings.display.showProductRating);

  const productComparisonsEnabled =
    settings?.storefront.catalog?.productComparisonsEnabled ?? false;

  const taxDisplay = settings?.tax?.plp;

  const streamableFacetedSearch = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const currencyCode = await getPreferredCurrencyCode();

    const loadSearchParams = await createBrandSearchParamsLoader(slug, customerAccessToken);
    const parsedSearchParams = loadSearchParams?.(searchParams) ?? {};
    const sort = typeof searchParams.sort === 'string' ? searchParams.sort : 'featured';

    const baseParams = { ...searchParams, ...parsedSearchParams, brand: [slug], sort };
    const page = pageNumber(searchParams[PAGE_PARAM]);
    const { after } = await resolvePageCursor(baseParams, page, {
      currencyCode,
      customerAccessToken,
    });
    const search = await fetchFacetedSearch(
      { ...baseParams, ...(page > 1 ? { after, before: undefined } : {}) },
      currencyCode,
      customerAccessToken,
    );

    return search;
  });

  const streamableProducts = Streamable.from(async () => {
    const format = await getFormatter();

    const search = await streamableFacetedSearch;
    const products = search.products.items;

    const { defaultOutOfStockMessage, showOutOfStockMessage, showBackorderMessage } =
      settings?.inventory ?? {};

    return productCardTransformer(
      products,
      format,
      showOutOfStockMessage ? defaultOutOfStockMessage : undefined,
      showBackorderMessage,
      taxDisplay,
    );
  });

  const streamableTotalCount = Streamable.from(async () => {
    const format = await getFormatter();
    const search = await streamableFacetedSearch;

    return format.number(search.products.collectionInfo?.totalItems ?? 0);
  });

  const streamableCountLabel = Streamable.from(async () => {
    const search = await streamableFacetedSearch;

    return t('FacetedSearch.productsCount', {
      count: search.products.collectionInfo?.totalItems ?? 0,
    });
  });

  const streamablePagination = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const search = await streamableFacetedSearch;

    return numberedPaginationInfo(
      search.products.collectionInfo?.totalItems ?? 0,
      pageNumber(searchParams[PAGE_PARAM]),
    );
  });

  const streamableFilters = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const loadSearchParams = await createBrandSearchParamsLoader(slug, customerAccessToken);
    const parsedSearchParams = loadSearchParams?.(searchParams) ?? {};
    const cachedBrand = getCachedBrand(slug);
    const categorySearch = await fetchFacetedSearch(cachedBrand, undefined, customerAccessToken);
    const refinedSearch = await streamableFacetedSearch;

    const allFacets = categorySearch.facets.items.filter(
      (facet) => facet.__typename !== 'BrandSearchFilter',
    );
    const refinedFacets = refinedSearch.facets.items.filter(
      (facet) => facet.__typename !== 'BrandSearchFilter',
    );

    const transformedFacets = await facetsTransformer({
      refinedFacets,
      allFacets,
      searchParams: { ...searchParams, ...parsedSearchParams },
    });

    return transformedFacets.filter((facet) => facet != null);
  });

  const streamableCompareProducts = Streamable.from(async () => {
    const searchParams = await props.searchParams;

    if (!productComparisonsEnabled) {
      return [];
    }

    const { compare } = compareLoader(searchParams);

    const compareIds = { entityIds: compare ? compare.map((id: string) => Number(id)) : [] };

    const products = await getCompareProductsData(compareIds, customerAccessToken);

    return products.map((product) => ({
      id: product.entityId.toString(),
      title: product.name,
      image: product.defaultImage
        ? { src: product.defaultImage.url, alt: product.defaultImage.altText }
        : undefined,
      href: product.path,
    }));
  });

  const logo = brandLogoFor(brand.name, brand.defaultImage);
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Brands', href: '/brands' },
    { label: brandDisplayName(brand.name), href: brand.path },
  ];

  return (
    <>
      {/* Home > Brands > brand, and the page as a CollectionPage listing the products it shows. */}
      <BreadcrumbSchema breadcrumbs={breadcrumbs} />
      <Stream fallback={null} value={streamableProducts}>
        {(products) => (
          <WebPageSchema
            items={products.map((product) => ({ name: product.title, path: product.href }))}
            name={brandDisplayName(brand.name)}
            path={brand.path}
            type="CollectionPage"
          />
        )}
      </Stream>
      {/* The brand's logo, centred at the top of the page; the listing (breadcrumb, name,
          products) follows. Per Arun, 3 Dec 2026, after the old site's brand pages. */}
      {logo && (
        <div className="flex justify-center px-6 pb-10 pt-8 @xl:pb-14 @xl:pt-10">
          <span className="relative block h-16 w-48 @xl:h-20 @xl:w-64">
            <Image
              alt={logo.alt}
              className="object-contain"
              fetchPriority="high"
              fill
              preload
              sizes="256px"
              src={logo.src}
              unoptimized
            />
          </span>
        </div>
      )}
      <ProductsListSection
        // Context-aware card CTA (Add to Cart / Choose size / Request a quote), as on category pages.
        addToCartAction={productCardAddToCartAction}
        breadcrumbs={breadcrumbs}
        compareLabel={t('Compare.compare')}
        compareProducts={streamableCompareProducts}
        countLabel={streamableCountLabel}
        density="compact"
        emptyStateSubtitle={t('Brand.Empty.subtitle')}
        emptyStateTitle={t('Brand.Empty.title')}
        filterLabel={t('FacetedSearch.filters')}
        filters={streamableFilters}
        filtersPanelTitle={t('FacetedSearch.filters')}
        maxCompareLimitMessage={t('Compare.maxCompareLimit')}
        maxItems={MAX_COMPARE_LIMIT}
        pagination={streamablePagination}
        products={streamableProducts}
        quoteHref={QUOTE_PAGE_HREF}
        rangeFilterApplyLabel={t('FacetedSearch.Range.apply')}
        removeLabel={t('Compare.remove')}
        resetFiltersLabel={t('FacetedSearch.resetFilters')}
        savedItems={Streamable.from(async () =>
          getSavedItems(await getSessionCustomerAccessToken()),
        )}
        showCompare={productComparisonsEnabled}
        showRating={showRating}
        sortDefaultValue="featured"
        sortLabel={t('Search.title')}
        sortOptions={[
          { value: 'featured', label: t('SortBy.featuredItems') },
          { value: 'newest', label: t('SortBy.newestItems') },
          { value: 'best_selling', label: t('SortBy.bestSellingItems') },
          { value: 'a_to_z', label: t('SortBy.aToZ') },
          { value: 'z_to_a', label: t('SortBy.zToA') },
          { value: 'best_reviewed', label: t('SortBy.byReview') },
          { value: 'lowest_price', label: t('SortBy.priceAscending') },
          { value: 'highest_price', label: t('SortBy.priceDescending') },
          { value: 'relevance', label: t('SortBy.relevance') },
        ]}
        sortParamName="sort"
        title={brandHeading(brand.path, brand.name)}
        totalCount={streamableTotalCount}
        wishlistAction={cardWishlistAction}
      />
    </>
  );
}
