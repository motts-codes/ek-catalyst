import { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { createLoader, SearchParams } from 'nuqs/server';
import { cache } from 'react';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import { createCompareLoader } from '@/vibes/soul/primitives/compare-drawer/loader';
import { ProductsListSection } from '@/vibes/soul/sections/products-list-section';
import { getFilterParsers } from '@/vibes/soul/sections/products-list-section/filter-parsers';
import { SearchMatches, type SearchMatchesData } from '@/vibes/soul/sections/search-matches';
import { getSessionCustomerAccessToken } from '~/auth';
import { facetsTransformer } from '~/data-transformers/facets-transformer';
import { productCardTransformer } from '~/data-transformers/product-card-transformer';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';
import { getFinishSwatches } from '~/lib/cabinets/finish-swatches';
import { QUOTE_PAGE_HREF } from '~/lib/countertops/quote-form';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import {
  hasSiteMatches,
  matchCollections,
  matchFaq,
  matchPages,
  mentionsCabinets,
  searchTokens,
} from '~/lib/search/site-matches';
import { pageMeta } from '~/lib/seo/page-meta';
import { cardWishlistAction } from '~/lib/wishlist/card-wishlist-action';
import { getSavedItems } from '~/lib/wishlist/saved-items';

import { MAX_COMPARE_LIMIT } from '../../compare/page-data';
import { getCompareProducts as getCompareProductsData } from '../fetch-compare-products';
import { fetchFacetedSearch } from '../fetch-faceted-search';
import { numberedPaginationInfo, PAGE_PARAM, pageNumber, resolvePageCursor } from '../paged-search';
import { productCardAddToCartAction } from '../product-card-add-to-cart';

import { getSearchPageData } from './page-data';

const compareLoader = createCompareLoader();

// Our own matches for the term (collections by door style / finish, code pages, FAQ). Cached per
// request so the strip, the product scope and the empty state share one computation.
const getSiteMatches = cache(async (searchTerm: string): Promise<SearchMatchesData> => {
  const tokens = searchTokens(searchTerm);

  if (tokens.length === 0) return { collections: [], pages: [], faq: [] };

  const [assembled, rta] = await Promise.all([
    getCabinetLines('assembled').catch(() => []),
    getCabinetLines('rta').catch(() => []),
  ]);

  return {
    collections: matchCollections(tokens, assembled, rta),
    pages: matchPages(tokens),
    faq: matchFaq(tokens),
  };
});

const termOf = (searchParams: SearchParams) =>
  typeof searchParams.term === 'string' ? searchParams.term : '';

// A term of two or more meaningful words, or one that says "cabinets", that names collections
// ("white shaker", "grey rta", "black cabinets") narrows the product grid to those collections: BigCommerce matches any word, so left alone the
// grid fills with countertop colours called "White". `all=1` lifts the scope (the strip links it).
const collectionScope = cache(async (searchParams: SearchParams): Promise<number[]> => {
  const term = termOf(searchParams);

  const narrowEnough = searchTokens(term).length >= 2 || mentionsCabinets(term);

  if (searchParams.all === '1' || !narrowEnough) return [];

  const { collections } = await getSiteMatches(term);

  return collections.map((line) => line.entityId);
});

const scopedSearchParams = cache(async (searchParams: SearchParams): Promise<SearchParams> => {
  const scope = await collectionScope(searchParams);

  return scope.length > 0 ? { ...searchParams, categoryIn: scope.map(String) } : searchParams;
});

const createSearchSearchParamsLoader = cache(
  async (searchParams: SearchParams, customerAccessToken?: string) => {
    const searchTerm = typeof searchParams.term === 'string' ? searchParams.term : '';

    if (!searchTerm) {
      return null;
    }

    const search = await fetchFacetedSearch(
      await scopedSearchParams(searchParams),
      undefined,
      customerAccessToken,
    );
    const searchFacets = search.facets.items;
    const transformedSearchFacets = await facetsTransformer({
      refinedFacets: searchFacets,
      allFacets: searchFacets,
      searchParams: {},
    });
    const searchFilters = transformedSearchFacets.filter((facet) => facet != null);
    const filterParsers = getFilterParsers(searchFilters);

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
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: '/search', locale });
  const seo = pageMeta('/search');

  return {
    title: makeswiftMetadata?.title ? { absolute: makeswiftMetadata.title } : seo.title,
    description: makeswiftMetadata?.description || seo.description,
    // Every query makes its own thin, paginated URL set; keep them out of the index but let the
    // product links through. (robots.txt must not block /search, or crawlers never see this.)
    robots: { index: false, follow: true },
  };
}

export default async function Search(props: Props) {
  const { locale } = await props.params;

  setRequestLocale(locale);

  const t = await getTranslations('Faceted');

  const { settings } = await getSearchPageData();

  const showRating = Boolean(settings?.reviews.enabled && settings.display.showProductRating);

  const productComparisonsEnabled =
    settings?.storefront.catalog?.productComparisonsEnabled ?? false;

  const taxDisplay = settings?.tax?.plp;

  const streamableFacetedSearch = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const customerAccessToken = await getSessionCustomerAccessToken();
    const currencyCode = await getPreferredCurrencyCode();

    const loadSearchParams = await createSearchSearchParamsLoader(
      searchParams,
      customerAccessToken,
    );
    const parsedSearchParams = loadSearchParams?.(searchParams) ?? {};

    const baseParams = { ...(await scopedSearchParams(searchParams)), ...parsedSearchParams };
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

    const searchParams = await props.searchParams;
    const searchTerm = typeof searchParams.term === 'string' ? searchParams.term : '';

    if (!searchTerm) {
      return [];
    }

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
      undefined,
      undefined,
      await getFinishSwatches(),
    );
  });

  const streamableTitle = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const searchTerm = typeof searchParams.term === 'string' ? searchParams.term : '';

    return `${t('Search.searchResults')} "${searchTerm}"`;
  });

  const streamableTotalCount = Streamable.from(async () => {
    const format = await getFormatter();
    const searchParams = await props.searchParams;
    const searchTerm = typeof searchParams.term === 'string' ? searchParams.term : '';

    if (!searchTerm) {
      return format.number(0);
    }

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
    const searchTerm = typeof searchParams.term === 'string' ? searchParams.term : '';

    if (!searchTerm) return numberedPaginationInfo(0, 1);

    const search = await streamableFacetedSearch;

    return numberedPaginationInfo(
      search.products.collectionInfo?.totalItems ?? 0,
      pageNumber(searchParams[PAGE_PARAM]),
    );
  });

  const streamableFilters = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const searchTerm = typeof searchParams.term === 'string' ? searchParams.term : '';
    const customerAccessToken = await getSessionCustomerAccessToken();

    if (!searchTerm) {
      return [];
    }

    const loadSearchParams = await createSearchSearchParamsLoader(
      searchParams,
      customerAccessToken,
    );
    const parsedSearchParams = loadSearchParams?.(searchParams) ?? {};
    // The full facet list is the term's own result set (with any collection scope), not the whole
    // catalog: otherwise every product type in the store showed, greyed, with store-wide counts
    // beside the few that applied (Arun, 20 Dec 2026).
    const baseParams: SearchParams = { term: searchTerm };

    if (searchParams.all === '1') baseParams.all = '1';

    const categorySearch = await fetchFacetedSearch(
      await scopedSearchParams(baseParams),
      undefined,
      customerAccessToken,
    );
    const refinedSearch = await streamableFacetedSearch;

    const allFacets = categorySearch.facets.items.filter(
      (facet) => facet.__typename !== 'CategorySearchFilter',
    );
    const refinedFacets = refinedSearch.facets.items.filter(
      (facet) => facet.__typename !== 'CategorySearchFilter',
    );

    const transformedFacets = await facetsTransformer({
      refinedFacets,
      allFacets,
      searchParams: { ...searchParams, ...parsedSearchParams },
    });

    // No counts on search facets: BigCommerce's figures do not follow the term, so they read as
    // nonsense next to the result total.
    return transformedFacets
      .filter((facet) => facet != null)
      .map((facet) =>
        facet.type === 'toggle-group'
          ? {
              ...facet,
              options: facet.options.map((option) => ({
                label: option.label,
                value: option.value,
                disabled: option.disabled,
              })),
            }
          : facet,
      );
  });

  const streamableSiteMatches = Streamable.from(async () =>
    getSiteMatches(termOf(await props.searchParams)),
  );

  // When the grid is narrowed to the matched collections, the strip says so and links the full
  // any-word results.
  const streamableScopeNote = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const scope = await collectionScope(searchParams);

    if (scope.length === 0) return null;

    return { allHref: `/search?term=${encodeURIComponent(termOf(searchParams))}&all=1` };
  });

  const streamableSearchTerm = Streamable.from(async () => {
    const searchParams = await props.searchParams;

    return typeof searchParams.term === 'string' ? searchParams.term : '';
  });

  // With site matches above an empty grid, point at them instead of "check the spelling".
  const streamableEmptySubtitle = Streamable.from(async () =>
    hasSiteMatches(await streamableSiteMatches)
      ? t('Search.Empty.subtitleWithMatches')
      : t('Search.Empty.subtitle'),
  );

  const streamableCompareProducts = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const customerAccessToken = await getSessionCustomerAccessToken();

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

  return (
    <>
      <Stream fallback={null} value={streamableSearchTerm}>
        {(term) =>
          term !== '' && (
            <SearchMatches
              matches={streamableSiteMatches}
              scopeNote={streamableScopeNote}
              term={term}
            />
          )
        }
      </Stream>
      <ProductsListSection
        // Context-aware card CTA (Add to Cart / Choose size / Request a quote), as on category pages.
        addToCartAction={productCardAddToCartAction}
        breadcrumbs={[
          { label: t('Search.Breadcrumbs.home'), href: '/' },
          { label: t('Search.Breadcrumbs.search'), href: `#` },
        ]}
        compareLabel={t('Compare.compare')}
        compareProducts={streamableCompareProducts}
        countLabel={streamableCountLabel}
        density="compact"
        emptyStateSubtitle={streamableEmptySubtitle}
        emptyStateTitle={t('Search.Empty.title')}
        filterLabel={t('FacetedSearch.filters')}
        filters={streamableFilters}
        filtersPanelTitle={t('FacetedSearch.filters')}
        // Filters start closed on search results: the sidebar used to appear, then vanish for
        // facet-less result sets, and the grid jumped with it. "Show filters" opens it
        // (Arun, 20 Dec 2026). Category pages keep theirs open.
        filtersStartHidden
        hideActiveTerm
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
        sortLabel={t('SortBy.sortBy')}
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
        title={streamableTitle}
        totalCount={streamableTotalCount}
        wishlistAction={cardWishlistAction}
      />
    </>
  );
}
