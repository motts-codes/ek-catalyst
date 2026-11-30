import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';

import {
  fetchFacetedSearch,
  PublicToPrivateParams,
} from '~/app/[locale]/(default)/(faceted)/fetch-faceted-search';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { type CurrencyCode } from '~/components/header/fragment';
import { ProductCardFragment } from '~/components/product-card/fragment';

type FacetedSearch = Awaited<ReturnType<typeof fetchFacetedSearch>>;
type SearchItem = FacetedSearch['products']['items'][number];

const PAGE_SIZE = 20;
// The in-memory index lives as long as the data-cached pages behind it (DEFAULT_REVALIDATE_TARGET).
const TTL_MS = revalidate * 1000;

// The "Filter by type" tiles and the width / height / depth dropdowns on a cabinet collection are
// meant to narrow through search facets on the products' custom fields. Those facets are not
// enabled on the channel (BigCommerce allows 12 per channel and the slots are taken), so the
// narrowing — and the "recommended" cabinet order, which is not a BigCommerce sort — happens in
// code over an INDEX of the collection: every product's id, name and custom fields, nothing else.
//
// The index is walked 50 products per request (BigCommerce's page cap) with a query light enough
// to answer in well under a second (the full product-card query took over a second a page; Prism Mero is 4,000 products).
// Each page is data-cached, so a cold server replays the walk from cache in milliseconds, and the
// finished list is also kept in memory. Only the 20 products on the requested page are then fetched
// in full (prices, images, options), with the shopper's currency and customer group.
//
// The finish on a per-finish (Prism) collection is a real facet (`attr_Product Finish`, enabled on
// the channel) and travels in the search params, so a walk covers one colour, not the whole line.
const indexCache = new Map<string, { at: number; items: Promise<IndexItem[]> }>();

const CabinetCollectionIndexQuery = graphql(`
  query CabinetCollectionIndexQuery(
    $after: String
    $filters: SearchProductsFiltersInput!
    $sort: SearchProductsSortInput
  ) {
    site {
      search {
        searchProducts(filters: $filters, sort: $sort) {
          products(first: 50, after: $after) {
            pageInfo {
              hasNextPage
              endCursor
            }
            edges {
              node {
                entityId
                name
                customFields(first: 50) {
                  edges {
                    node {
                      name
                      value
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

const CabinetCollectionPageQuery = graphql(
  `
    query CabinetCollectionPageQuery($entityIds: [Int!], $currencyCode: currencyCode) {
      site {
        products(entityIds: $entityIds, first: 50) {
          edges {
            node {
              ...ProductCardFragment
            }
          }
        }
      }
    }
  `,
  [ProductCardFragment],
);

/** One product in the collection index: just what the in-code filters and sort read. */
interface IndexItem {
  entityId: number;
  name: string;
  /** Custom field name → trimmed value (the last one wins when a name repeats). */
  fields: Record<string, string>;
}

/** The in-code selection: any number of types, widths, heights and depths (each empty = no
 *  narrowing). */
export interface CabinetGridFilters {
  types: string[];
  widths: string[];
  heights: string[];
  depths: string[];
}

export interface SizeOption {
  /** The value as it appears in the URL and the custom field ("34.5"). */
  value: string;
  /** Shown on the chip ('34½"' style is left to the component; this is '34.5"'). */
  label: string;
  /** Products with this value, given the other active filters. */
  count: number;
}

export interface CabinetSizeOptions {
  widths: SizeOption[];
  heights: SizeOption[];
  depths: SizeOption[];
}

type PrivateSearch = ReturnType<typeof PublicToPrivateParams.parse>;

// An order-free walk is split into price bands that run in parallel (the price filter is a
// built-in one that always applies and is inclusive at both ends; ids are deduplicated in case a
// product sits exactly on a boundary). Sized so a typical collection has at most two or three
// pages per band: Avon and the Prism colours spread 350-400 products across these.
const PRICE_BANDS: Array<{ minPrice: number; maxPrice?: number }> = [
  { minPrice: 0, maxPrice: 100 },
  { minPrice: 100, maxPrice: 200 },
  { minPrice: 200, maxPrice: 300 },
  { minPrice: 300, maxPrice: 450 },
  { minPrice: 450, maxPrice: 650 },
  { minPrice: 650, maxPrice: 850 },
  { minPrice: 850, maxPrice: 1100 },
  { minPrice: 1100 },
];

// The index is built as a guest: it lists products, not prices, and the catalogue is the same for
// every customer group here. That keeps every page cacheable and shared by all visitors.
async function walkIndex(
  { sort, filters }: Pick<PrivateSearch, 'sort' | 'filters'>,
  ordered: boolean,
): Promise<IndexItem[]> {
  // A price sort can be banded too: each band comes back in price order and the bands are
  // disjoint price ranges, so concatenating them (reversed for highest-first) is the full order.
  const byPrice = sort === 'LOWEST_PRICE' || sort === 'HIGHEST_PRICE';

  if ((!ordered || byPrice) && filters.price == null) {
    const order = sort === 'HIGHEST_PRICE' ? [...PRICE_BANDS].reverse() : PRICE_BANDS;

    try {
      const bands = await Promise.all(
        order.map((price) =>
          walkPages({ sort: ordered ? sort : undefined, filters: { ...filters, price } }),
        ),
      );
      const seen = new Set<number>();

      return bands.flat().filter((item) => {
        if (seen.has(item.entityId)) return false;

        seen.add(item.entityId);

        return true;
      });
    } catch (error) {
      // BigCommerce's search occasionally errors on one shape of request (seen right after a bulk
      // category change); the plain walk is a different request and usually fine.
      console.warn('[cabinet index] banded walk failed, walking plainly:', error);
    }
  }

  return walkPages({ sort, filters });
}

// One index page. A GraphQL-level error comes back as HTTP 200, which Next's data cache stores
// like any other response, so a passing hiccup would otherwise be served for the whole revalidate
// window; the retry bypasses the cache.
async function fetchIndexPage(variables: {
  after: string | undefined;
  filters: PrivateSearch['filters'];
  sort: PrivateSearch['sort'];
}) {
  try {
    return await client.fetch({
      document: CabinetCollectionIndexQuery,
      variables,
      fetchOptions: { next: { revalidate } },
    });
  } catch {
    return client.fetch({
      document: CabinetCollectionIndexQuery,
      variables,
      fetchOptions: { cache: 'no-store' },
    });
  }
}

async function walkPages({
  sort,
  filters,
}: Pick<PrivateSearch, 'sort' | 'filters'>): Promise<IndexItem[]> {
  const items: IndexItem[] = [];
  let after: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    // Sequential by nature: BigCommerce cursors are keyset cursors, so each request's end cursor
    // is the next request's start.
    // eslint-disable-next-line no-await-in-loop
    const { data } = await fetchIndexPage({ after, filters, sort });

    const { products } = data.site.search.searchProducts;
    const edges = products.edges ?? [];

    items.push(
      ...edges.map(({ node }) => ({
        entityId: node.entityId,
        name: node.name,
        fields: Object.fromEntries(
          removeEdgesAndNodes(node.customFields).map((field) => [field.name, field.value.trim()]),
        ),
      })),
    );
    hasNextPage =
      edges.length > 0 && products.pageInfo.hasNextPage && products.pageInfo.endCursor != null;
    after = products.pageInfo.endCursor ?? undefined;
  }

  return items;
}

// The products on one page, in full, in the order asked for. Products the storefront no longer
// returns (hidden since the index was built) are simply left out.
async function fetchCards(
  entityIds: number[],
  currencyCode?: CurrencyCode,
  customerAccessToken?: string,
): Promise<SearchItem[]> {
  if (entityIds.length === 0) return [];

  const { data } = await client.fetch({
    document: CabinetCollectionPageQuery,
    variables: { entityIds, currencyCode },
    customerAccessToken,
    fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
  });
  const byId = new Map(removeEdgesAndNodes(data.site.products).map((p) => [p.entityId, p]));

  return entityIds.flatMap((id) => {
    const product = byId.get(id);

    return product ? [product] : [];
  });
}

const customField = (item: IndexItem, name: string): string | undefined => item.fields[name];

const productTypeOf = (item: IndexItem) => customField(item, 'Product Type')?.toUpperCase();

// A dimension as the URL and chips carry it: "34.5", "12" (no unit, no trailing zero).
function inches(raw: string | undefined): string | undefined {
  const n = Number.parseFloat((raw ?? '').replace(/[^\d.]/g, ''));

  return Number.isFinite(n) && n > 0 ? String(n) : undefined;
}

// The live products spell their sizes three ways: Avon has "Cabinets Width/Height/Depth" with an
// inch mark ('34.5"'), Prism has only "Assembled Width", and the sandbox had numeric "Width" /
// "Height" / "Depth". What a field does not say, the name does ("12 in. W x 30 in. H x 12 in. D",
// or "9-in W x 24-in D x 34.5-in H").
const DIMENSION_FIELDS: Record<'W' | 'H' | 'D', string[]> = {
  W: ['Width', 'Cabinets Width', 'Assembled Width'],
  H: ['Height', 'Cabinets Height', 'Assembled Height'],
  D: ['Depth', 'Cabinets Depth', 'Assembled Depth'],
};

function dimensionOf(item: IndexItem, axis: 'W' | 'H' | 'D'): string | undefined {
  const fromField = DIMENSION_FIELDS[axis]
    .map((field) => inches(customField(item, field)))
    .find((value) => value != null);

  if (fromField) return fromField;

  const match = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:-?in\\.?|")\\s*${axis}\\b`, 'i').exec(
    item.name,
  );

  return inches(match?.[1]);
}

const widthOf = (item: IndexItem) => dimensionOf(item, 'W');
const heightOf = (item: IndexItem) => dimensionOf(item, 'H');
const depthOf = (item: IndexItem) => dimensionOf(item, 'D');

// Page cursors in this mode are plain page numbers ("p2"), carried in the same after/before
// params the real search uses, so the pagination component needs no changes.
export const isFallbackCursor = (cursor: unknown): cursor is string =>
  typeof cursor === 'string' && /^p\d+$/.test(cursor);

const pageFromCursor = (cursor: unknown): number =>
  isFallbackCursor(cursor) ? Math.max(1, Number(cursor.slice(1))) : 1;

export function hasProductTypeFacet(search: FacetedSearch): boolean {
  return search.facets.items.some((facet) => 'name' in facet && facet.name === 'Product Type');
}

/** The collection pages' default order: the way a kitchen is read — wall, base, sink base, tall,
 *  vanity, then trim and accessories — and within a type by width, height, then name. */
export const RECOMMENDED_SORT = 'recommended';

/** The built-in type order; the client can change it in /cabinet-admin → Attributes
 *  (attributes.recommended_type_order on 863). */
export const DEFAULT_TYPE_ORDER = [
  'WALL CABINET',
  'BASE CABINET',
  'SINK BASE CABINET',
  'TALL CABINET',
  'VANITY CABINET',
  'TRIM & DECORATIVE',
];

const numeric = (value: string | undefined) => {
  const n = Number.parseFloat(value ?? '');

  return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
};

// A product's "__sort" custom field pins it ahead of the type order (lower first); products
// without it follow in the type / width / height order.
const pinOf = (item: IndexItem) => numeric(customField(item, '__sort'));

function recommendedOrder(items: IndexItem[], typeOrder: string[]): IndexItem[] {
  const order = typeOrder.map((t) => t.trim().toUpperCase());
  const rank = (item: IndexItem) => {
    const index = order.indexOf(productTypeOf(item) ?? '');

    return index === -1 ? order.length : index;
  };

  return [...items].sort(
    (a, b) =>
      pinOf(a) - pinOf(b) ||
      rank(a) - rank(b) ||
      numeric(widthOf(a)) - numeric(widthOf(b)) ||
      numeric(heightOf(a)) - numeric(heightOf(b)) ||
      a.name.localeCompare(b.name),
  );
}

export const hasGridFilters = (filters: CabinetGridFilters): boolean =>
  filters.types.length > 0 ||
  filters.widths.length > 0 ||
  filters.heights.length > 0 ||
  filters.depths.length > 0;

// The URL params the in-code narrowing handles itself; they never reach the search, and they
// must stay out of the cache key or every type click walks the collection again.
const IN_CODE_PARAMS = [
  'after',
  'before',
  'page',
  'width',
  'height',
  'depth',
  'finish',
  'attr_Product Type',
];

// The index of every product in the collection (for the given program and finish). The pagination
// and in-code filter params are dropped from the key, so one walk serves every type / size
// selection. `ordered` asks for the search's own order (needed when the grid shows a BigCommerce
// sort narrowed by a type or size); an order-free index is built faster, in parallel bands.
export function fetchCabinetCollectionIndex(
  searchParams: Record<string, unknown>,
  ordered = false,
): Promise<IndexItem[]> {
  const rest = Object.fromEntries(
    Object.entries(searchParams).filter(([name]) => !IN_CODE_PARAMS.includes(name)),
  );
  // Keyed on what the search actually receives, so a tracking param (utm_*, gclid…) or anything
  // else the schema drops does not start another walk.
  const { sort, filters } = PublicToPrivateParams.parse({
    ...rest,
    after: undefined,
    before: undefined,
    limit: undefined,
  });
  const key = JSON.stringify([filters, ordered ? (sort ?? 'default') : 'unordered']);
  const cached = indexCache.get(key);
  const fresh = cached != null && Date.now() - cached.at < TTL_MS;

  if (fresh) return cached.items;

  const all = walkIndex({ sort, filters }, ordered);

  indexCache.set(key, { at: Date.now(), items: all });
  // A failed walk must not be served until the cache expires.
  all.catch(() => indexCache.delete(key));

  return all;
}

const inSet = (value: string | undefined, wanted: string[]) =>
  wanted.length === 0 || (value != null && wanted.includes(value));

function matches(item: IndexItem, filters: CabinetGridFilters): boolean {
  return (
    inSet(
      productTypeOf(item),
      filters.types.map((t) => t.toUpperCase()),
    ) &&
    inSet(widthOf(item), filters.widths) &&
    inSet(heightOf(item), filters.heights) &&
    inSet(depthOf(item), filters.depths)
  );
}

// Distinct values of one dimension, counted over the items that match every OTHER filter (the
// usual facet behaviour: picking a width never empties the width row), sorted numerically.
function options(
  items: IndexItem[],
  read: (item: IndexItem) => string | undefined,
  others: CabinetGridFilters,
): SizeOption[] {
  const counts = new Map<string, number>();

  items
    .filter((item) => matches(item, others))
    .forEach((item) => {
      const value = read(item);

      if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    });

  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: `${value}"`, count }))
    .sort((a, b) => Number(a.value) - Number(b.value));
}

// The width, height and depth options for a collection, counted against the other filters.
export async function cabinetSizeOptions({
  searchParams,
  filters,
}: {
  searchParams: Record<string, unknown>;
  filters: CabinetGridFilters;
}): Promise<CabinetSizeOptions> {
  try {
    const items = await fetchCabinetCollectionIndex(searchParams);

    return {
      widths: options(items, widthOf, { ...filters, widths: [] }),
      heights: options(items, heightOf, { ...filters, heights: [] }),
      depths: options(items, depthOf, { ...filters, depths: [] }),
    };
  } catch (error) {
    // No chips beats no page: a thrown streamable takes the whole products section down.
    console.warn('[cabinet index] size options unavailable:', error);

    return { widths: [], heights: [], depths: [] };
  }
}

export async function fetchCabinetProductsFiltered({
  searchParams,
  filters,
  order,
  typeOrder = DEFAULT_TYPE_ORDER,
  search,
  currencyCode,
  customerAccessToken,
  pageSize = PAGE_SIZE,
}: {
  /** The search params the real query used, minus pagination and the in-code filter params. */
  searchParams: Record<string, unknown>;
  filters: CabinetGridFilters;
  /** "recommended" sorts the matches into the cabinet order; otherwise the search's own order. */
  order?: typeof RECOMMENDED_SORT;
  /** The cabinet type order for "recommended" (the client's, from 863, else the default). */
  typeOrder?: string[];
  /** The real (un-narrowed) result; its facets are kept for the sidebar. */
  search: FacetedSearch;
  currencyCode?: CurrencyCode;
  customerAccessToken?: string;
  /** Products per page (the listing's page size). */
  pageSize?: number;
}): Promise<FacetedSearch> {
  const { after, before, page: pageParam } = searchParams;
  // "Recommended" re-sorts in code, so the fast order-free index will do; any other sort needs
  // the products in the search's order.
  let all: IndexItem[];

  try {
    all = await fetchCabinetCollectionIndex(searchParams, order !== RECOMMENDED_SORT);
  } catch (error) {
    // The plain search result (BigCommerce's order, no type / size narrowing) is better than an
    // error page while the index cannot be built.
    console.warn('[cabinet index] unavailable, showing the plain search result:', error);

    return search;
  }

  const matched = all.filter((item) => matches(item, filters));
  const matching = order === RECOMMENDED_SORT ? recommendedOrder(matched, typeOrder) : matched;
  // ?page=N (numbered pagination) wins; the older "p2"-style cursors still work.
  const requested =
    typeof pageParam === 'string' && /^\d+$/.test(pageParam) ? Number(pageParam) : 0;
  const page = requested > 0 ? requested : pageFromCursor(before ?? after);
  const start = (page - 1) * pageSize;
  const items = await fetchCards(
    matching.slice(start, start + pageSize).map((item) => item.entityId),
    currencyCode,
    customerAccessToken,
  );
  const hasNextPage = start + pageSize < matching.length;
  const hasPreviousPage = page > 1;

  return {
    ...search,
    products: {
      items,
      collectionInfo: { totalItems: matching.length },
      pageInfo: {
        hasNextPage,
        hasPreviousPage,
        startCursor: hasPreviousPage ? `p${page - 1}` : null,
        endCursor: hasNextPage ? `p${page + 1}` : null,
      },
    },
  };
}
