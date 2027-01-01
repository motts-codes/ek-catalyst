import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { createLoader, SearchParams } from 'nuqs/server';
import { cache } from 'react';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import { createCompareLoader } from '@/vibes/soul/primitives/compare-drawer/loader';
import { ASSEMBLY_VIDEOS_ID, CabinetAssembly } from '@/vibes/soul/sections/cabinet-assembly';
import { CabinetCollectionHeader } from '@/vibes/soul/sections/cabinet-collection-header';
import { CabinetFaq } from '@/vibes/soul/sections/cabinet-faq';
import { CollectionFinishScope } from '@/vibes/soul/sections/cabinet-finish/context';
import {
  CabinetSizeFilter,
  type SizeDimension,
  type SizeFilterOptions,
} from '@/vibes/soul/sections/cabinet-size-filter';
import { CabinetSpecs } from '@/vibes/soul/sections/cabinet-specs';
import {
  CABINET_TYPES,
  CabinetTypeFilter,
  type CabinetTypeValue,
} from '@/vibes/soul/sections/cabinet-type-filter';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { ProductsListSection } from '@/vibes/soul/sections/products-list-section';
import { getFilterParsers } from '@/vibes/soul/sections/products-list-section/filter-parsers';
import type { Filter } from '@/vibes/soul/sections/products-list-section/filters-panel';
import { SeoContentSection } from '@/vibes/soul/sections/seo-content';
import { getSessionCustomerAccessToken } from '~/auth';
import { JsonLd } from '~/components/seo/json-ld';
import { VideoListSchema } from '~/components/seo/video-schema';
import { WebPageSchema } from '~/components/seo/web-page-schema';
import { facetsTransformer, withoutFacetCounts } from '~/data-transformers/facets-transformer';
import { productCardTransformer } from '~/data-transformers/product-card-transformer';
import { permanentRedirect, redirect } from '~/i18n/routing';
import {
  cabinetFinishContext,
  cabinetProgramContext,
  cabinetProgramSearchParam,
  collectionPageFinishes,
  getCabinetAssemblyVideos,
  getCabinetCollectionContent,
  getCabinetCollectionFaq,
  getCabinetCollectionHeader,
  getCabinetOffers,
  getRecommendedTypeOrder,
  isCabinetCollection,
} from '~/lib/cabinets/cabinet-collection';
import {
  COLLECTION_ROUTE_HEADER,
  collectionHref,
  collectionProgramPath,
  programListingPath,
} from '~/lib/cabinets/collection-url';
import { getFinishSwatches } from '~/lib/cabinets/finish-swatches';
import {
  type CabinetGridFilters,
  cabinetSizeOptions,
  DEFAULT_TYPE_ORDER,
  fetchCabinetProductsFiltered,
  hasGridFilters,
  hasProductTypeFacet,
  isFallbackCursor,
  RECOMMENDED_SORT,
} from '~/lib/cabinets/type-filter-fallback';
import { applianceTermFilters } from '~/lib/category/appliance-facets';
import { pickFaq } from '~/lib/category/category-faq';
import { parseSeoByProgram, parseSeoContent, parseSeoH1 } from '~/lib/category/category-seo';
import { isCountertopPath, QUOTE_PAGE_HREF } from '~/lib/countertops/quote-form';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { Slot } from '~/lib/makeswift/slot';
import { variantScopeForPath } from '~/lib/products/variant-scope';
import {
  KIND_PARAM,
  sampleKindCategoryIds,
  samplesChildRedirect,
  samplesGridTitle,
  selectedSampleKind,
} from '~/lib/samples/samples-page';
import { absoluteUrl, getMetadataAlternates, getSiteBaseUrl } from '~/lib/seo/canonical';
import { socialMeta } from '~/lib/seo/social';
import { pickPricesForTaxDisplay } from '~/lib/tax-pricing';
import { cardWishlistAction } from '~/lib/wishlist/card-wishlist-action';
import { getSavedItems } from '~/lib/wishlist/saved-items';

import { MAX_COMPARE_LIMIT } from '../../../compare/page-data';
import { getCompareProducts } from '../../fetch-compare-products';
import { fetchFacetedSearch } from '../../fetch-faceted-search';
import {
  DEFAULT_PAGE_SIZE,
  numberedPaginationInfo,
  PAGE_PARAM,
  pageNumber,
  resolvePageCursor,
} from '../../paged-search';
import { productCardAddToCartAction } from '../../product-card-add-to-cart';

import { CategoryBreadcrumbs, CollectionConsult } from './_components/category-header';
import {
  categoryHeaderKind,
  type CategoryHeaderKind,
  CategoryTopHeader,
} from './_components/category-top-header';
import { CategoryViewed } from './_components/category-viewed';
import { PagedListingHeader } from './_components/paged-listing-header';
import { getCategoryPageData } from './page-data';

// The category a listing searches: the page's own category, or, on the samples page, the kind
// children it lists (categoryIn, the search filter, so the door-and-drawer child stays out and a
// collection term still applies). Cached on primitives so every reader gets the same object and
// the faceted-search cache sees one key.
const getCachedScope = cache((categoryId: number, categoryInKey: string) => {
  // Ids as strings: the public search params take them as the URL would and parse them.
  return categoryInKey ? { categoryIn: categoryInKey.split(',') } : { category: categoryId };
});

type SearchScope = ReturnType<typeof getCachedScope>;

const compareLoader = createCompareLoader();

type Program = 'assembled' | 'rta';

const PROGRAM_HEADING = { assembled: 'Assembled', rta: 'RTA' };

// Facets that say nothing on the samples pages: every sample is "TRIM & DECORATIVE" and the few
// with cabinet dimensions are the door-and-drawer sets. The sidebar keeps Price Range, Product
// Finish and Brand there.
const SAMPLES_HIDDEN_FACETS = new Set([
  'Product Type',
  'Cabinets Width',
  'Cabinets Height',
  'Cabinets Depth',
  'Assembled Width',
]);

function hiddenFacet(kind: CategoryHeaderKind, name: string): boolean {
  return kind === 'samples' && SAMPLES_HIDDEN_FACETS.has(name);
}

// The samples page's kind (?kind=) and the search scope key for it: the listed kind children's
// ids, comma-joined (empty = the page's own category, which every other listing uses).
function samplesScope(
  kind: CategoryHeaderKind,
  rawKind: string | string[] | undefined,
  children: ReadonlyArray<{ path: string | null; entityId: number }> | undefined,
): { sampleKind: ReturnType<typeof selectedSampleKind>; scopeKey: string } {
  if (kind !== 'samples') return { sampleKind: null, scopeKey: '' };

  const sampleKind = selectedSampleKind(rawKind);

  return { sampleKind, scopeKey: sampleKindCategoryIds(sampleKind, children ?? []).join(',') };
}

// On a collection page the grid heading names the program being shown, in title case like the
// page's other headings ("Avon Assembled Cabinets"; Arun, 8 Dec 2026); the samples page says
// "Door samples" (or the kind); every other category its own name.
function getGridTitle(
  category: { name: string; path: string },
  kind: CategoryHeaderKind,
  program: Program | null,
  sampleKind: ReturnType<typeof selectedSampleKind>,
) {
  if (kind === 'samples') return samplesGridTitle(sampleKind);
  if (kind !== 'cabinet') return category.name;

  return collectionTitle(category.name, program);
}

// "<collection> Assembled Cabinets" / "<collection> RTA Cabinets" (just "Cabinets" with no program).
function collectionTitle(name: string, program: Program | null): string {
  return program ? `${name} ${PROGRAM_HEADING[program]} Cabinets` : `${name} Cabinets`;
}

// Where a request for a category belongs, and the URL the listing lives at. A collection lives
// at its program path; the bare category path and the old ?program= form redirect there (308);
// a program the collection does not sell redirects to the one it does; a program path on a
// non-collection is nothing. Redirects and the 404 are thrown from here (Next's helpers throw).
function resolveListingPath(args: {
  isCabinet: boolean;
  viaProgramPath: boolean;
  program: Program | undefined;
  programParam: string | string[] | undefined;
  categoryPath: string;
  searchParams: Record<string, string | string[] | undefined>;
  locale: string;
}): string {
  const { isCabinet, viaProgramPath, program, programParam, categoryPath } = args;

  if (!isCabinet) {
    if (viaProgramPath) notFound();

    return categoryPath;
  }

  if (!program) return categoryPath;

  if (!viaProgramPath || programParam !== program) {
    permanentRedirect({
      href: collectionHref(categoryPath, program, args.searchParams),
      locale: args.locale,
    });
  }

  return collectionProgramPath(categoryPath, program);
}

// The same collection in the other program ("Switch to RTA"): its own program path.
function getSwitchHref(categoryPath: string, program: Program) {
  return collectionProgramPath(categoryPath, program === 'rta' ? 'assembled' : 'rta');
}

// The other program's URL for the header's switch, or nothing when this collection sells one.
function switchHrefFor(switchable: boolean, categoryPath: string, program: Program) {
  return switchable ? getSwitchHref(categoryPath, program) : undefined;
}

// Page 2 onwards: the heading is the collection title ("Avon Painted White Assembled Cabinets")
// or the category's keyword h1.
function pagedTitle(
  isCollection: boolean,
  category: { name: string; seoContent: { edges: Parameters<typeof parseSeoH1>[0] } },
  program: Program | null,
): string {
  if (isCollection) return collectionTitle(category.name, program);

  return parseSeoH1(category.seoContent.edges) || category.name;
}

// "Filter by type" on collection pages uses the products' "Product Type" custom field, which is a
// search facet (attr_Product Type) — the same mechanism as the Program facet, so it filters before
// pagination. See docs/CABINET-FACETS.md.
const CABINET_TYPE_PARAM = 'attr_Product Type';

// A search param as a list: absent → [], one value → [value], repeated → all of them.
function listParam(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value;

  return value == null ? [] : [value];
}

function selectedCabinetTypes(value: string | string[] | undefined): CabinetTypeValue[] {
  const raw = listParam(value);

  return CABINET_TYPES.filter((type) => raw.includes(type.value)).map((type) => type.value);
}

// The facet filter for the selected types ({} when none), applied like the Program facet.
function cabinetTypeSearchParam(values: string[]): Record<string, string[]> {
  return values.length > 0 ? { [CABINET_TYPE_PARAM]: values } : {};
}

// Width / height / depth on collection pages: ?width=12&height=34.5&depth=24 (the products' numeric
// "Width" / "Height" custom fields), narrowed in code with the types (type-filter-fallback).
const SIZE_PARAM: Record<SizeDimension, string> = {
  width: 'width',
  height: 'height',
  depth: 'depth',
};

// The grid filters a collection page carries in its URL; other categories carry none.
function cabinetGridFilters(
  isCollection: boolean,
  searchParams: Record<string, string | string[] | undefined>,
): CabinetGridFilters {
  if (!isCollection) return { types: [], widths: [], heights: [], depths: [] };

  return {
    types: selectedCabinetTypes(searchParams[CABINET_TYPE_PARAM]),
    widths: listParam(searchParams[SIZE_PARAM.width]),
    heights: listParam(searchParams[SIZE_PARAM.height]),
    depths: listParam(searchParams[SIZE_PARAM.depth]),
  };
}

// The params a collection walk (lib/cabinets/type-filter-fallback) is keyed and fetched by: the
// URL's search params (minus the in-code "recommended" sort), the parsed facet params and the
// Program and Product Finish facets, scoped to the category. The grid and the size chips must
// build the same object so they share one cached walk.
function collectionWalkParams(
  scope: SearchScope,
  searchParams: Record<string, string | string[] | undefined>,
  parsedSearchParams: Record<string, unknown>,
  programFilter: Record<string, string[]>,
  order: ReturnType<typeof recommendedOrderFor>,
): Record<string, unknown> {
  return {
    ...withoutRecommendedSort(searchParams, order),
    ...parsedSearchParams,
    ...programFilter,
    ...scope,
  };
}

const GRID_FILTER_PARAMS = [
  CABINET_TYPE_PARAM,
  SIZE_PARAM.width,
  SIZE_PARAM.height,
  SIZE_PARAM.depth,
];

// The collection page's grid filters (type, width, height, depth) as the phone drawer's groups:
// the same toggle links the chip rows use, with the applied values marked (Arun, 4 Dec 2026).
function cabinetDrawerFilters(
  sizes: SizeFilterOptions | null,
  selected: CabinetGridFilters,
  hrefFor: (key: string | null, value?: string) => string,
): Filter[] {
  const group = (
    label: string,
    key: string,
    chips: ReadonlyArray<{ value: string; label: string }>,
    picked: string[],
  ): Filter[] =>
    chips.length > 0
      ? [
          {
            type: 'link-group',
            label,
            look: 'pills',
            phoneOnly: true,
            // "Clear" beside the heading drops this group's values only.
            resetHref: picked.length > 0 ? hrefFor(key) : undefined,
            links: chips.map((chip) => ({
              label: chip.label,
              href: hrefFor(key, chip.value),
              active: picked.includes(chip.value),
            })),
          },
        ]
      : [];

  return [
    ...group('Type', CABINET_TYPE_PARAM, CABINET_TYPES, selected.types),
    ...group('Width', SIZE_PARAM.width, sizes?.widths ?? [], selected.widths),
    ...group('Height', SIZE_PARAM.height, sizes?.heights ?? [], selected.heights),
    ...group('Depth', SIZE_PARAM.depth, sizes?.depths ?? [], selected.depths),
  ];
}

// "Clear all filters" for the drawer: the collection with every grid filter removed, when any is on.
function gridClearHref(
  isCollection: boolean,
  selected: CabinetGridFilters,
  hrefFor: (key: string | null) => string,
): string | undefined {
  return isCollection && hasGridFilters(selected) ? hrefFor(null) : undefined;
}

// The grid's own heading ("Northampton RTA cabinets 414") repeats the hero / collection header on
// every category and collection page, so those show the plain "414 products" count instead; only
// the samples pages keep the heading (Arun, 4 Dec 2026).
function hidesGridHeading(kind: CategoryHeaderKind, isCollection: boolean): boolean {
  return kind === 'generic' || isCollection;
}

// Collection pages hand the list their grid filters for the phone drawer; every other category
// hands it the facets.
function listFilters(
  isCollection: boolean,
  cabinet: Streamable<Filter[]>,
  facets: Streamable<Filter[]>,
): Streamable<Filter[]> {
  return isCollection ? cabinet : facets;
}

// The collection URL with one grid-filter value toggled (or, with no key, every grid filter
// cleared), keeping program and finish and starting from page one, anchored to the grid.
function toggleFilterHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  key: string | null,
  value?: string,
) {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([k, raw]) => {
    const dropped = key == null ? GRID_FILTER_PARAMS.includes(k) : k === key;

    if (dropped || k === 'page' || k === 'after' || k === 'before' || raw == null) return;

    listParam(raw).forEach((item) => params.append(k, item));
  });

  if (key != null && value != null) {
    const current = listParam(searchParams[key]);
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];

    next.forEach((item) => params.append(key, item));
  }

  const query = params.toString();

  // "#products": a filter applied from page 2 lands on the (page 1) grid, not the hero.
  return `${query ? `${path}?${query}` : path}#products`;
}

// Multi-finish collections (Prism): ?finish=<slug> selects a finish. Header pricing/photos follow it
// and the grid narrows through the products' "Finish" custom field (a search facet, like Program).
const FINISH_PARAM = 'finish';

// The build features as structured data (schema.org ProductGroup additionalProperty), so search
// and AI see "Box material: Plywood" etc. without the copy sounding technical. Nothing without
// properties.
// The price span of the cabinets a collection page lists: lowest and highest on the page, how
// many the collection holds in all. Null when nothing on the page carries a price.
interface CollectionOffers {
  low: number;
  high: number;
  currency: string;
  count: number;
}

async function CollectionSchema({
  name,
  path,
  content,
  offers,
}: {
  name: string;
  path: string;
  content: { schemaProperties: Array<{ name: string; value: string }> } | null | undefined;
  offers?: CollectionOffers | null;
}) {
  const properties = content?.schemaProperties ?? [];

  if (properties.length === 0) return null;

  const url = absoluteUrl(await getSiteBaseUrl(), path);

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'ProductGroup',
        '@id': `${url}#productgroup`,
        name: `${name} cabinets`,
        url,
        additionalProperty: properties.map((property) => ({
          '@type': 'PropertyValue',
          name: property.name,
          value: property.value,
        })),
        // The door style's cabinets as one AggregateOffer (the SEO check asked for offers here).
        ...(offers
          ? {
              offers: {
                '@type': 'AggregateOffer',
                lowPrice: offers.low,
                highPrice: offers.high,
                priceCurrency: offers.currency,
                offerCount: offers.count,
                url,
              },
            }
          : {}),
      }}
    />
  );
}

// Every listing opens on BigCommerce's Featured order; collection pages add a "Recommended" entry
// (the kitchen-planning order worked out in code) to the sort menu. Opening on Featured keeps the
// default view to one search request: the in-code order needs the whole collection indexed first,
// which on a cold cache is several seconds a visitor would otherwise wait for (Arun, 30 Nov 2026).
const defaultSort = () => 'featured';
const recommendedSortOption = (isCollection: boolean) =>
  isCollection ? [{ value: RECOMMENDED_SORT, label: 'Recommended' }] : [];

// The "Recommended" cabinet order applies when a visitor picks it, and to a grid narrowed by type
// or size under the default Featured sort: that view needs the collection indexed either way, and
// the order-free index (already built for the size chips) is far quicker than walking the
// collection in BigCommerce's order. Featured is the plain catalogue order on this store, so the
// difference is not visible; an explicit price or name sort is still honoured.
function recommendedOrderFor(
  isCollection: boolean,
  sort: string | string[] | undefined,
  narrowed = false,
): typeof RECOMMENDED_SORT | undefined {
  if (!isCollection) return undefined;

  const featured = sort == null || sort === 'featured';

  return sort === RECOMMENDED_SORT || (narrowed && featured) ? RECOMMENDED_SORT : undefined;
}

// "recommended" is not a BigCommerce sort: when it is in force the sort param stays out of the
// search (which sorts its own way; the in-code pass reorders the result).
function withoutRecommendedSort(
  searchParams: Record<string, string | string[] | undefined>,
  order: typeof RECOMMENDED_SORT | undefined,
): Record<string, string | string[] | undefined> {
  if (order == null) return searchParams;

  const { sort, ...rest } = searchParams;

  return rest;
}

// The client's type order from 863, else the built-in one.
async function recommendedTypeOrder(): Promise<string[]> {
  const custom = await getRecommendedTypeOrder();

  return custom.length > 0 ? custom : DEFAULT_TYPE_ORDER;
}

// Every listing uses the compact grid (4 columns beside the filter sidebar, 5 with it hidden) and
// pages 20 at a time, which fills both. Kept as a function so a category can diverge later.
function listingLayout(): { pageSize: number; density: 'compact' } {
  return { pageSize: DEFAULT_PAGE_SIZE, density: 'compact' };
}

// The collection URL with the finish set (or cleared), keeping program and type, dropping the page.
function getFinishHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  slug: string | null,
) {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, raw]) => {
    if (
      key === FINISH_PARAM ||
      key === 'page' ||
      key === 'after' ||
      key === 'before' ||
      raw == null
    )
      return;

    (Array.isArray(raw) ? raw : [raw]).forEach((item) => params.append(key, item));
  });

  if (slug) params.set(FINISH_PARAM, slug);

  const query = params.toString();

  return query ? `${path}?${query}` : path;
}

const createCategorySearchParamsLoader = cache(
  async (scope: SearchScope, customerAccessToken?: string) => {
    const categorySearch = await fetchFacetedSearch(scope, undefined, customerAccessToken);
    const categoryFacets = categorySearch.facets.items.filter(
      (facet) => facet.__typename !== 'CategorySearchFilter',
    );
    const transformedCategoryFacets = await facetsTransformer({
      refinedFacets: categoryFacets,
      allFacets: categoryFacets,
      searchParams: {},
    });
    const categoryFilters = transformedCategoryFacets.filter((facet) => facet != null);
    const filterParsers = getFilterParsers(categoryFilters);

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

// A cabinet collection is one page for both programs (/cabinets/avon?program=rta|assembled); the
// canonical stays the bare path, but the tab title names the program being shown: the title's
// ", RTA & Assembled" tail (set in BigCommerce) becomes ", RTA" or ", Assembled".
const PROGRAM_TITLE_LABEL: Record<string, string | undefined> = {
  rta: 'RTA',
  assembled: 'Assembled',
};

function programTitle(title: string, program: string | string[] | undefined): string {
  const label = typeof program === 'string' ? PROGRAM_TITLE_LABEL[program] : undefined;

  if (!label) return title;

  return /, (RTA & Assembled|Assembled|RTA)(,|$)/.test(title)
    ? title.replace(/, (RTA & Assembled|Assembled|RTA)(?=,|$)/, `, ${label}`)
    : `${label} ${title}`;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const [{ slug, locale }, { program }] = await Promise.all([props.params, props.searchParams]);
  const customerAccessToken = await getSessionCustomerAccessToken();

  const categoryId = Number(slug);

  const { category } = await getCategoryPageData(categoryId, customerAccessToken);

  if (!category) {
    return notFound();
  }

  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: category.path, locale });

  const { pageTitle, metaDescription, metaKeywords } = category.seo;

  const breadcrumbs = removeEdgesAndNodes(category.breadcrumbs);
  const bcPath = breadcrumbs[breadcrumbs.length - 1]?.path;
  // A collection's canonical is its program path; a non-collection's its category path.
  const isCabinet = await isCabinetCollection(categoryId);
  const { program: cabinetProgram } = await cabinetProgramContext(isCabinet, categoryId, program);
  const categoryPath =
    bcPath && isCabinet && cabinetProgram ? collectionProgramPath(bcPath, cabinetProgram) : bcPath;

  // A collection may carry its own title and description per program (seo.title_rta,
  // seo.description_assembled...); otherwise the category's copy serves both programs, with the
  // program prefixed to the title.
  const byProgram =
    isCabinet && cabinetProgram ? parseSeoByProgram(category.seoContent.edges, cabinetProgram) : {};
  const description = makeswiftMetadata?.description || byProgram.description || metaDescription;

  // An authored title (Makeswift, per-program metafield or the BigCommerce page title) is used
  // verbatim: the SEO team's titles are final and the layout's " - Express Kitchens" template
  // would double the brand (19 Dec 2026).
  const authoredTitle =
    makeswiftMetadata?.title ||
    byProgram.title ||
    (pageTitle ? programTitle(pageTitle, program) : undefined);

  return {
    // No authored title: use the keyword h1 (seo.h1 metafield) so five "Accessories"
    // categories do not share one title; the bare category name is the last resort. These keep
    // the template suffix.
    title: authoredTitle
      ? { absolute: authoredTitle }
      : programTitle(parseSeoH1(category.seoContent.edges) || category.name, program),
    ...(description && { description }),
    ...(metaKeywords && { keywords: metaKeywords.split(',') }),
    ...(categoryPath && {
      alternates: await getMetadataAlternates({ path: categoryPath, locale }),
      ...socialMeta({ path: categoryPath }),
    }),
  };
}

// Cabinet collections add the program as a crumb between Cabinets and the collection
// (Home / Cabinets / Assembled / Avon…) so "back" goes to the listing the visitor came from, not
// the Cabinets information page. The program is the one the page is showing.
function programCrumbs(program: Program | undefined) {
  if (program == null) return [];

  return [{ label: program === 'rta' ? 'RTA' : 'Assembled', href: programListingPath(program) }];
}

// Countertops are quoted, not carted: their cards send shoppers to the quote page (with the
// product named), the header points carry the per-square-foot prices (lib/category/category-content),
// and a closing band repeats the quote path for anyone who did not pick a product. Samples too:
// on the live store they are "contact for pricing" like the slabs (lib/countertops/quote-form).
const quoteHrefFor = (path: string) => (isCountertopPath(path) ? QUOTE_PAGE_HREF : undefined);

function CountertopQuoteBand({ path }: { path: string }) {
  if (!isCountertopPath(path)) return null;

  return (
    <ClosingBand
      description="Pick a stone above and the quote form will name it, or start with the size of your kitchen and we'll help you choose."
      kicker="Countertops are quoted, not carted"
      primary={{ label: 'Get a countertop quote', href: QUOTE_PAGE_HREF }}
      title="Ready for a price?"
    />
  );
}

export default async function Category(props: Props) {
  const { slug, locale } = await props.params;
  const customerAccessToken = await getSessionCustomerAccessToken();

  setRequestLocale(locale);

  const t = await getTranslations('Faceted');

  const categoryId = Number(slug);

  // The category record and the "is this a cabinet collection?" lookup are independent: one
  // round trip, not two.
  const [{ category, settings, categoryTree }, isCabinet] = await Promise.all([
    getCategoryPageData(categoryId, customerAccessToken),
    isCabinetCollection(categoryId),
  ]);

  // Cabinet collection pages (Avon, Dover). Two program notions:
  //  - cabinetProgram: always concrete (defaults to Assembled) — drives the header/pricing/FAQ,
  //    which must show something.
  //  - selectedProgram: the EXPLICIT ?program= selection, or null when absent — drives the GRID
  //    filter, so a bare /cabinets/avon (no ?program) shows ALL products (both programs).
  const searchParamsForLinks = await props.searchParams;
  // A search term (typed, or from a "Shop by" tile) that leaves the grid empty: name it.
  const emptyTerm =
    typeof searchParamsForLinks.term === 'string' ? searchParamsForLinks.term.trim() : '';
  const programParam = searchParamsForLinks.program;
  // A collection sold in one program only (Prism, Euro Value, Rochelle…) ignores a request for the
  // other: header, pricing, FAQ and grid all fall back to the program it actually has.
  // ?finish= → the finish name (null when absent/unknown) and the grid filter for it: the
  // "Product Finish" facet (attr_Product Finish), enabled on the channel, so a per-finish (Prism)
  // collection searches one colour at a time instead of the whole line.
  const [
    { program: cabinetProgram, selected: selectedProgram, switchable: programSwitchable },
    { name: selectedFinish, filter: finishFilter },
  ] = await Promise.all([
    cabinetProgramContext(isCabinet, categoryId, programParam),
    cabinetFinishContext(isCabinet, categoryId, searchParamsForLinks[FINISH_PARAM]),
  ]);
  const { pageSize, density } = listingLayout();
  const gridFilters = cabinetGridFilters(isCabinet, searchParamsForLinks);

  if (!category) {
    return notFound();
  }

  // Which header opens the page: cabinet collections draw their own below; the /samples pages
  // (Samples + its kind children) get the samples hero and keep the grid heading; the rest the
  // Makeswift-editable category header.
  const headerKind = categoryHeaderKind(isCabinet, category.path);

  // A collection lives at its program path (/cabinets/rta-cabinets/avon); every link the page
  // builds on itself (filters, finish, switch, schema ids) uses the path it lives at.
  const listingPath = resolveListingPath({
    isCabinet,
    viaProgramPath: (await headers()).get(COLLECTION_ROUTE_HEADER) === 'program',
    program: cabinetProgram,
    programParam,
    categoryPath: category.path,
    searchParams: searchParamsForLinks,
    locale,
  });
  // The program is in the path now, so links the page builds on itself must not repeat it as
  // ?program= (the proxy adds that parameter for the page's own use only).
  const { program: _programParam, ...linkParams } = searchParamsForLinks;
  // Page 2 onwards is shopping only: no hero, tiles, collection header or long-form content.
  const currentPage = pageNumber(searchParamsForLinks[PAGE_PARAM]);
  const pagedView = currentPage > 1;

  // The samples page filters by kind in place (?kind=); its kind children redirect here so their
  // URLs keep working, and the grid searches the listed children (never the door-and-drawer one).
  const childRedirect = samplesChildRedirect(category.path);

  if (childRedirect) return redirect({ href: childRedirect, locale });

  const { sampleKind, scopeKey } = samplesScope(
    headerKind,
    searchParamsForLinks[KIND_PARAM],
    categoryTree[0]?.children,
  );
  const searchScope = getCachedScope(categoryId, scopeKey);

  // Home / <category trail>, matching the PDP. Prepending Home means top-level categories
  // (whose own trail is a single crumb) still render a breadcrumb. Consecutive duplicate labels
  // are collapsed — the category data can repeat the current category (e.g. "Windows / Windows").
  const categoryCrumbs = removeEdgesAndNodes(category.breadcrumbs)
    .map(({ name, path }) => ({ label: name, href: path ?? '#' }))
    .filter((crumb, index, all) => index === 0 || crumb.label !== all[index - 1]?.label);
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    ...categoryCrumbs.slice(0, -1),
    ...programCrumbs(cabinetProgram),
    // The current page's crumb names the URL the listing lives at.
    ...categoryCrumbs.slice(-1).map((crumb) => ({ ...crumb, href: listingPath })),
  ];

  const showRating = Boolean(settings?.reviews.enabled && settings.display.showProductRating);

  const productComparisonsEnabled =
    settings?.storefront.catalog?.productComparisonsEnabled ?? false;

  const taxDisplay = settings?.tax?.plp;

  const streamableFacetedSearch = Streamable.from(async () => {
    const searchParams = await props.searchParams;
    const currencyCode = await getPreferredCurrencyCode();

    const loadSearchParams = await createCategorySearchParamsLoader(
      searchScope,
      customerAccessToken,
    );
    const parsedSearchParams = loadSearchParams?.(searchParams) ?? {};

    // Scope the grid to the program via the Program facet (attr_Program=Assembled/RTA) ONLY when a
    // program is explicitly selected via ?program=. A bare /cabinets/avon (selectedProgram null)
    // shows all products. See docs/CABINET-FACETS.md.
    const programFilter = selectedProgram ? cabinetProgramSearchParam(selectedProgram) : {};
    const typeFilter = cabinetTypeSearchParam(gridFilters.types);

    // The in-code type fallback (below) pages with plain page-number cursors ("p2"), which
    // BigCommerce would reject; real cursors are opaque encoded strings. Keep those away from it.
    const fallbackCursors =
      isFallbackCursor(searchParams.after) || isFallbackCursor(searchParams.before);
    // Collection pages default to the "recommended" cabinet order, applied in code (it is not a
    // BigCommerce sort), so that value never reaches the search.
    const order = recommendedOrderFor(isCabinet, searchParams.sort, hasGridFilters(gridFilters));
    const walkParams = collectionWalkParams(
      searchScope,
      searchParams,
      parsedSearchParams,
      { ...programFilter, ...finishFilter },
      order,
    );
    const baseParams = { ...walkParams, ...typeFilter, limit: pageSize };
    // The in-code pass (below) pages the collection index itself; it only needs the first page of
    // the real search, for the sidebar facets. Resolving ?page=N to a BigCommerce cursor
    // (paged-search.ts, a cursor walk of its own) is for the plain search path.
    const inCode = order != null || hasGridFilters(gridFilters);
    const page = pageNumber(searchParams[PAGE_PARAM]);
    const cursorFor = async () => {
      if (inCode || page <= 1) return undefined;

      const { after } = await resolvePageCursor(baseParams, page, {
        currencyCode,
        customerAccessToken,
      });

      return after;
    };
    const pageCursor = await cursorFor();
    const search = await fetchFacetedSearch(
      {
        ...baseParams,
        ...(page > 1 || fallbackCursors ? { after: pageCursor, before: undefined } : {}),
      },
      currencyCode,
      customerAccessToken,
    );

    // Until BigCommerce indexes the Product Type facet, the attribute filter above is ignored and
    // the grid would show every type. Narrow in code instead (see lib/cabinets/type-filter-fallback).
    if (inCode && !hasProductTypeFacet(search)) {
      return fetchCabinetProductsFiltered({
        searchParams: walkParams,
        filters: gridFilters,
        order,
        typeOrder: await recommendedTypeOrder(),
        search,
        currencyCode,
        customerAccessToken,
        pageSize,
      });
    }

    return search;
  });

  // Width / height chips (collection pages): distinct values over the collection's products in
  // this program / finish, counted against the other active filters.
  // Built on the same walk params as the product grid, so both read one cached collection walk.
  const streamableSizeOptions = Streamable.from(async () => {
    if (!isCabinet) return null;

    const searchParams = await props.searchParams;
    const loadSearchParams = await createCategorySearchParamsLoader(
      searchScope,
      customerAccessToken,
    );
    const parsedSearchParams = loadSearchParams?.(searchParams) ?? {};
    const programFilter = selectedProgram ? cabinetProgramSearchParam(selectedProgram) : {};
    const order = recommendedOrderFor(isCabinet, searchParams.sort, hasGridFilters(gridFilters));

    return cabinetSizeOptions({
      searchParams: collectionWalkParams(
        searchScope,
        searchParams,
        parsedSearchParams,
        { ...programFilter, ...finishFilter },
        order,
      ),
      filters: gridFilters,
    });
  });

  const streamableProducts = Streamable.from(async () => {
    const format = await getFormatter();

    const search = await streamableFacetedSearch;
    const products = search.products.items;

    // Program (Assembled/RTA) filtering is applied via the Program facet, injected into the faceted
    // search above (attr_Program). This filters BEFORE pagination — the correct, complete result —
    // once the "Program" facet is configured in BigCommerce (custom field on products + Faceted
    // Search filter enabled). Until then it's inert and the grid shows all products. Name-based
    // filtering was deliberately removed because it can't paginate correctly. See docs/CABINET-FACETS.md.

    const { defaultOutOfStockMessage, showOutOfStockMessage, showBackorderMessage } =
      settings?.inventory ?? {};

    return productCardTransformer(
      products,
      format,
      showOutOfStockMessage ? defaultOutOfStockMessage : undefined,
      showBackorderMessage,
      taxDisplay,
      undefined,
      // A core page of the interior doors prices and links each card for that core.
      variantScopeForPath(category.path),
      await getFinishSwatches(),
    );
  });

  // Lowest and highest cabinet price on the page, for the collection's AggregateOffer.
  const streamableCollectionOffers = Streamable.from(async (): Promise<CollectionOffers | null> => {
    const search = await streamableFacetedSearch;
    const priced = search.products.items
      .map((product) => pickPricesForTaxDisplay(product, taxDisplay))
      .filter((prices) => prices != null);
    const values = priced.map((prices) => prices.price.value);

    if (values.length === 0) return null;

    return {
      low: Math.min(...values),
      high: Math.max(...values),
      currency: priced[0]?.price.currencyCode ?? 'USD',
      count: search.products.collectionInfo?.totalItems ?? values.length,
    };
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
      pageSize,
    );
  });

  // Collection pages: the phone drawer carries the grid filters instead of the facets.
  const streamableCabinetDrawerFilters = Streamable.from(async () =>
    cabinetDrawerFilters(await streamableSizeOptions, gridFilters, (key, value) =>
      toggleFilterHref(listingPath, linkParams, key, value),
    ),
  );

  const streamableFilters = Streamable.from(async () => {
    const searchParams = await props.searchParams;

    const loadSearchParams = await createCategorySearchParamsLoader(
      searchScope,
      customerAccessToken,
    );
    const parsedSearchParams = loadSearchParams?.(searchParams) ?? {};
    const categorySearch = await fetchFacetedSearch(searchScope, undefined, customerAccessToken);
    const refinedSearch = await streamableFacetedSearch;

    const keep = (facet: { __typename: string; displayName: string }) =>
      facet.__typename !== 'CategorySearchFilter' && !hiddenFacet(headerKind, facet.displayName);
    const allFacets = categorySearch.facets.items.filter(keep);
    const refinedFacets = refinedSearch.facets.items.filter(keep);

    // NOTE: Subcategory product counts are intentionally NOT shown. BigCommerce does not return a
    // CategorySearchFilter facet when inside this category, and per-subcategory count queries return
    // 0 because the products aren't associated with the subcategories in the search index. Showing
    // "(0)" everywhere would be worse than no count. Revisit once subcategory associations are
    // indexed (then source counts from the category facet by entityId, like brand/attribute facets).

    const transformedFacets = await facetsTransformer({
      refinedFacets,
      allFacets,
      searchParams: { ...searchParams, ...parsedSearchParams },
    });

    // A listing narrowed by a search term (the appliance finish / type links): no counts on the
    // facets, since BigCommerce's figures do not follow the term and read as nonsense next to
    // the grid (QA REG-04).
    const term = typeof searchParams.term === 'string' ? searchParams.term.trim() : '';
    const filters = transformedFacets
      .filter((facet) => facet != null)
      .map((facet) => (term !== '' ? withoutFacetCounts(facet) : facet));

    const tree = categoryTree[0];
    // The samples pages list their kinds as chips above the grid, so no second list here.
    const subCategoriesFilters =
      tree == null || tree.children.length === 0 || headerKind === 'samples'
        ? []
        : [
            {
              type: 'link-group' as const,
              // Use the current category's own name as the heading (e.g. "Appliances") with its
              // subcategories listed (indented) beneath, instead of a generic "Categories" label.
              label: tree.name,
              links: tree.children.map((child) => ({
                label: child.name,
                href: child.path,
              })),
            },
          ];

    // Appliance pages: type / finish / width search terms as groups after the subcategories,
    // since BigCommerce returns no facets for them.
    return [...subCategoriesFilters, ...applianceTermFilters(category.path, term), ...filters];
  });

  const streamableCompareProducts = Streamable.from(async () => {
    const searchParams = await props.searchParams;

    if (!productComparisonsEnabled) {
      return [];
    }

    const { compare } = compareLoader(searchParams);

    const compareIds = { entityIds: compare ? compare.map((id: string) => Number(id)) : [] };

    const products = await getCompareProducts(compareIds, customerAccessToken);

    return products.map((product) => ({
      id: product.entityId.toString(),
      title: product.name,
      image: product.defaultImage
        ? { src: product.defaultImage.url, alt: product.defaultImage.altText }
        : undefined,
      href: product.path,
    }));
  });

  // Cabinet collections (Avon, Dover) show a metafield-driven collection header above the grid,
  // scoped to the same program (Assembled / RTA) the visitor arrived with.
  // The header, offers, FAQ, assembly videos and content are five independent metafield reads:
  // one round trip together, not five in a row.
  const cabinetScoped = isCabinet && cabinetProgram;
  const [cabinetHeader, cabinetOffers, cabinetFaq, cabinetAssembly, cabinetContent] =
    await Promise.all([
      cabinetScoped ? getCabinetCollectionHeader(categoryId, cabinetProgram, selectedFinish) : null,
      getCabinetOffers(categoryId, cabinetProgram),
      // Per-collection FAQ (Avon's Assembled FAQ, etc.), shown below the grid. Program-aware; null
      // when this collection has no FAQ authored for the current program.
      cabinetScoped ? getCabinetCollectionFaq(categoryId, cabinetProgram) : null,
      // Assembly-instruction videos + specifications are PER-PROGRAM — scoped to the current
      // program (defaults to Assembled via cabinetProgram, matching the header/pricing).
      cabinetScoped ? getCabinetAssemblyVideos(categoryId, cabinetProgram) : [],
      cabinetScoped ? getCabinetCollectionContent(categoryId, cabinetProgram) : null,
    ]);

  // Every other category: the generic FAQ authored as the `faq.list` metafield (seeded by
  // scripts/seed-categories-and-faqs.py). Same accordion as the cabinet pages.
  const faq = pickFaq(cabinetFaq, category.faq.edges);
  const seoContent = parseSeoContent(category.seoContent.edges);

  // A multi-colour collection whose products keep colour as an option (Euro Max / Euro Value):
  // the page holds one finish for the header chips and every card (?finish=, else the first
  // colour), so each card prices and adds that colour's variant. Per-finish lines (Prism)
  // narrow the grid by URL instead and get no provider.
  const pageFinish = collectionPageFinishes(cabinetHeader, selectedFinish);

  // Empty Makeswift slot for temporary content (a promo, a notice). Placed by header kind below.
  const topSlot = (
    <Slot
      label={`${category.name} top content`}
      snapshotId={`category-${categoryId}-top-content`}
    />
  );

  const content = (
    <>
      <CategoryBreadcrumbs breadcrumbs={breadcrumbs} linkCurrent={pagedView} />
      {/* CollectionPage + the page of products as an ItemList, in the order the grid shows them. */}
      <Stream fallback={null} value={streamableProducts}>
        {(products) => (
          <WebPageSchema
            items={products.map((product) => ({ name: product.title, path: product.href }))}
            name={category.name}
            path={listingPath}
            type="CollectionPage"
          />
        )}
      </Stream>
      {pagedView ? (
        <PagedListingHeader
          pagination={streamablePagination}
          title={pagedTitle(isCabinet, category, selectedProgram)}
        />
      ) : (
        <>
          <CategoryTopHeader
            category={{ ...category, h1: parseSeoH1(category.seoContent.edges) }}
            categoryId={categoryId}
            kind={headerKind}
            sampleKind={sampleKind}
            seoIntro={seoContent?.blocks.find((block) => block.type === 'p')?.text}
            subcategories={categoryTree[0]?.children}
            term={emptyTerm}
            topSlot={topSlot}
          />
          {cabinetHeader != null && cabinetProgram != null && (
            <>
              <CabinetCollectionHeader
                assemblyVideosHref={assemblyAnchor(cabinetAssembly.length)}
                data={cabinetHeader}
                finishHrefFor={(finishSlug) => getFinishHref(listingPath, linkParams, finishSlug)}
                howBuilt={cabinetContent?.howBuilt}
                offers={cabinetOffers}
                orderSampleAction={productCardAddToCartAction}
                program={cabinetProgram}
                specRows={cabinetContent?.specRows}
                specifications={cabinetContent?.specifications}
                switchHref={switchHrefFor(programSwitchable, category.path, cabinetProgram)}
              />
              <Stream fallback={null} value={streamableCollectionOffers}>
                {(offers) => (
                  <CollectionSchema
                    content={cabinetContent}
                    name={category.name}
                    offers={offers}
                    path={listingPath}
                  />
                )}
              </Stream>
              {/* The program's assembly videos (RTA pages) as VideoObjects. */}
              <VideoListSchema
                path={listingPath}
                videos={cabinetAssembly.flatMap((video) =>
                  video.youtubeId ? [{ title: video.name, youtubeId: video.youtubeId }] : [],
                )}
              />
            </>
          )}
          {/* Cabinet collections: the empty "top content" slot sits under the collection header
              (the other kinds place it between the points row and the tiles). */}
          {headerKind === 'cabinet' && topSlot}
        </>
      )}
      {/* The type tiles and size dropdowns are filters, so they stay on every page. */}
      {isCabinet && (
        <>
          <CabinetTypeFilter
            className="pb-5 max-sm:hidden"
            hrefFor={(value) =>
              toggleFilterHref(listingPath, linkParams, CABINET_TYPE_PARAM, value)
            }
            selected={gridFilters.types}
          />
          <CabinetSizeFilter
            className="pb-8 @4xl:pb-10 max-sm:hidden"
            hrefFor={(dimension, value) =>
              toggleFilterHref(listingPath, linkParams, SIZE_PARAM[dimension], value)
            }
            options={streamableSizeOptions}
            resetHref={
              hasGridFilters(gridFilters)
                ? toggleFilterHref(listingPath, linkParams, null)
                : undefined
            }
            selected={gridFilters}
          />
        </>
      )}
      <div>
        <ProductsListSection
          // The breadcrumb and the category header sit above; only collection pages keep a grid
          // heading ("Avon assembled cabinets" + count). Elsewhere the sort control moves left.
          addToCartAction={productCardAddToCartAction}
          compareLabel={t('Compare.compare')}
          compareProducts={streamableCompareProducts}
          countLabel={streamableCountLabel}
          density={density}
          emptyStateSubtitle={
            emptyTerm ? 'Clear the search above or try another word.' : t('Category.Empty.subtitle')
          }
          emptyStateTitle={
            emptyTerm ? `No products match “${emptyTerm}” here.` : t('Category.Empty.title')
          }
          filterLabel={t('FacetedSearch.filters')}
          filters={listFilters(isCabinet, streamableCabinetDrawerFilters, streamableFilters)}
          filtersPanelTitle={t('FacetedSearch.filters')}
          headingLevel={2}
          hideFilters={isCabinet}
          hideHeader={hidesGridHeading(headerKind, isCabinet)}
          hideSearch={headerKind === 'samples'}
          maxCompareLimitMessage={t('Compare.maxCompareLimit')}
          maxItems={MAX_COMPARE_LIMIT}
          pagination={streamablePagination}
          phoneFilters={isCabinet}
          products={streamableProducts}
          quoteHref={quoteHrefFor(category.path)}
          rangeFilterApplyLabel={t('FacetedSearch.Range.apply')}
          removeLabel={t('Compare.remove')}
          resetFiltersHref={gridClearHref(isCabinet, gridFilters, (key) =>
            toggleFilterHref(listingPath, linkParams, key),
          )}
          resetFiltersLabel={t('FacetedSearch.resetFilters')}
          savedItems={Streamable.from(async () =>
            getSavedItems(await getSessionCustomerAccessToken()),
          )}
          showCompare={productComparisonsEnabled}
          showRating={showRating}
          sortDefaultValue={defaultSort()}
          sortLabel={t('SortBy.sortBy')}
          sortOptions={[
            ...recommendedSortOption(isCabinet),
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
          title={getGridTitle(category, headerKind, selectedProgram, sampleKind)}
          totalCount={streamableTotalCount}
          wishlistAction={cardWishlistAction}
        />
      </div>
      <CountertopQuoteBand path={category.path} />
      <BelowGridContent
        cabinetAssembly={cabinetAssembly}
        categoryId={categoryId}
        categoryName={category.name}
        disclaimer={cabinetContent?.disclaimer}
        faq={faq}
        isCollection={isCabinet}
        paged={pagedView}
        seoContent={seoContent}
      />
      <Stream value={streamableFacetedSearch}>
        {(search) => (
          <CategoryViewed
            category={category}
            products={search.products.items}
            taxDisplay={taxDisplay}
          />
        )}
      </Stream>
    </>
  );

  return <CollectionFinishScope setup={pageFinish}>{content}</CollectionFinishScope>;
}

// The "View assembly videos" link in the collection header, only when the page has videos.
function assemblyAnchor(videoCount: number): string | undefined {
  return videoCount > 0 ? `#${ASSEMBLY_VIDEOS_ID}` : undefined;
}

// Everything under the grid that is reading rather than shopping: page 1 only (page 2 onwards
// is a continuation of the grid).
function BelowGridContent({
  paged,
  categoryId,
  categoryName,
  cabinetAssembly,
  faq,
  seoContent,
  disclaimer,
  isCollection,
}: {
  paged: boolean;
  categoryId: number;
  categoryName: string;
  cabinetAssembly: Parameters<typeof CabinetAssembly>[0]['videos'];
  faq: Parameters<typeof CabinetFaq>[0]['data'] | null;
  seoContent: Parameters<typeof SeoContentSection>[0]['content'];
  disclaimer: string | null | undefined;
  isCollection: boolean;
}) {
  if (paged) return null;

  return (
    <>
      {cabinetAssembly.length > 0 && <CabinetAssembly videos={cabinetAssembly} />}
      {/* Empty Makeswift slot for temporary content, just above the FAQ (else the SEO copy). */}
      <Slot
        label={`${categoryName} bottom content`}
        snapshotId={`category-${categoryId}-bottom-content`}
      />
      {faq && <CabinetFaq data={faq} />}
      <SeoContentSection content={seoContent} kicker={`About ${categoryName.toLowerCase()}`} />
      {Boolean(disclaimer) && <CabinetSpecs disclaimer={disclaimer ?? undefined} />}
      <CollectionConsult name={categoryName} show={isCollection} />
    </>
  );
}
