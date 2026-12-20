import { clsx } from 'clsx';
import { type ReactNode, Suspense } from 'react';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import { CursorPagination, CursorPaginationInfo } from '@/vibes/soul/primitives/cursor-pagination';
import {
  NumberedPagination,
  type NumberedPaginationInfo,
} from '@/vibes/soul/primitives/numbered-pagination';
import {
  type CardSavedItems,
  Product,
  type ProductCardAddToCartAction,
  type ProductCardWishlistAction,
} from '@/vibes/soul/primitives/product-card';
import * as SidePanel from '@/vibes/soul/primitives/side-panel';
import { Breadcrumb, Breadcrumbs, BreadcrumbsSkeleton } from '@/vibes/soul/sections/breadcrumbs';
import { ProductList } from '@/vibes/soul/sections/product-list';
import { ActiveTerm } from '@/vibes/soul/sections/products-list-section/active-term';
import { FiltersDrawerButton } from '@/vibes/soul/sections/products-list-section/filters-button';
import { Filter, FiltersPanel } from '@/vibes/soul/sections/products-list-section/filters-panel';
import {
  FiltersAside,
  FiltersToggle,
  FiltersVisibilityProvider,
} from '@/vibes/soul/sections/products-list-section/filters-visibility';
import { ListSearch } from '@/vibes/soul/sections/products-list-section/list-search';
import {
  Sorting,
  SortingSkeleton,
  Option as SortOption,
} from '@/vibes/soul/sections/products-list-section/sorting';

// Renders its children only once the filter list has resolved with something in it. A category
// whose products carry no facets (the countertops: quote-only, no brand, no price band, no custom
// fields in the channel's filter list) otherwise showed an empty sidebar and a grid narrowed to
// make room for it (Arun, 2 Dec 2026). While the list is still loading the children render as
// before, so pages that do have filters never shift.
// The toolbar's vertical padding: tight when only the compact controls sit in it, and on phones
// when the count stands in for the heading.
function toolbarPadding(hideHeader: boolean, phoneCountHeader: boolean) {
  return clsx(
    hideHeader ? 'justify-between pb-4 pt-2' : 'justify-between pb-8 pt-6',
    phoneCountHeader && 'max-sm:pb-4 max-sm:pt-2',
  );
}

// "N products" renders in place of the heading, or beside it for phones only.
function showsCount(hideHeader: boolean, phoneCountHeader: boolean, countLabel: unknown) {
  return (hideHeader || phoneCountHeader) && countLabel != null;
}

function WhenFilters({
  filters,
  children,
}: {
  filters: Streamable<Filter[]>;
  children: ReactNode;
}) {
  return (
    <Stream fallback={children} value={filters}>
      {(list) => (list.length > 0 ? children : null)}
    </Stream>
  );
}

interface Props {
  breadcrumbs?: Streamable<Breadcrumb[]>;
  title?: Streamable<string | null>;
  /** Hide the page heading (title + product count); the sort control moves to the left. */
  hideHeader?: boolean;
  /** The heading already names the search term (the search page), so don't repeat it inline. */
  hideActiveTerm?: boolean;
  /** 2 when the page already has its own h1 above the grid (smaller, section-sized heading). */
  headingLevel?: 1 | 2;
  totalCount: Streamable<string>;
  /** "90 products": shown at the left of the toolbar when the heading (and its count) is hidden. */
  countLabel?: Streamable<string>;
  products: Streamable<Product[]>;
  filters: Streamable<Filter[]>;
  sortOptions: Streamable<SortOption[]>;
  compareProducts?: Streamable<Product[]>;
  paginationInfo?: Streamable<CursorPaginationInfo>;
  /** Numbered pages (?page=N). When given, replaces the cursor arrows. */
  pagination?: Streamable<NumberedPaginationInfo>;
  /** Grid density; "compact" keeps cards ~220px wide (cabinet collections). */
  density?: 'default' | 'compact';
  compareHref?: string;
  compareLabel?: Streamable<string>;
  showCompare?: Streamable<boolean>;
  filterLabel?: string;
  /** Placeholder for the search box that filters the whole listing by term. */
  searchPlaceholder?: string;
  showFiltersLabel?: string;
  hideFiltersLabel?: string;
  filtersPanelTitle?: Streamable<string>;
  resetFiltersLabel?: Streamable<string>;
  /** No sidebar, no filters toggle: for listings that carry their own filters above the grid. */
  hideFilters?: boolean;
  /** With hideFilters: still offer the phone drawer (its own filter groups), no desktop sidebar. */
  phoneFilters?: boolean;
  /** Desktop sidebar starts closed; "Show filters" opens it (search results). */
  filtersStartHidden?: boolean;
  /** Phones show the "N products" count where the heading would be (the hideHeader look). */
  phoneCountHeader?: boolean;
  /** Link-based filters: the listing with all of them cleared ("Clear all filters" in the panel). */
  resetFiltersHref?: string;
  /** Drop the search box from the toolbar (pages with their own narrowing control, e.g. samples). */
  hideSearch?: boolean;
  showRating?: boolean;
  rangeFilterApplyLabel?: Streamable<string>;
  sortLabel?: Streamable<string | null>;
  sortPlaceholder?: Streamable<string | null>;
  sortParamName?: string;
  sortDefaultValue?: string;
  compareParamName?: string;
  addToCartAction?: ProductCardAddToCartAction;
  /** In-page anchor for quote-only products' CTA (when the page renders the quote form). */
  quoteHref?: string;
  wishlistAction?: ProductCardWishlistAction;
  savedItems?: Streamable<CardSavedItems | null>;
  emptyStateSubtitle?: Streamable<string>;
  emptyStateTitle?: Streamable<string>;
  placeholderCount?: number;
  removeLabel?: Streamable<string>;
  maxItems?: number;
  maxCompareLimitMessage?: Streamable<string>;
}

export function ProductsListSection({
  breadcrumbs: streamableBreadcrumbs,
  title = 'Products',
  hideHeader = false,
  hideActiveTerm = false,
  headingLevel = 1,
  totalCount,
  countLabel,
  products,
  showRating,
  compareProducts,
  sortOptions: streamableSortOptions,
  sortDefaultValue,
  filters,
  compareHref,
  compareLabel,
  showCompare,
  paginationInfo,
  pagination,
  density = 'default',
  filterLabel = 'Filters',
  searchPlaceholder = 'Search products',
  showFiltersLabel = 'Show filters',
  hideFiltersLabel = 'Hide filters',
  filtersPanelTitle: streamableFiltersPanelTitle = 'Filters',
  resetFiltersLabel,
  hideFilters = false,
  phoneFilters = false,
  filtersStartHidden = false,
  phoneCountHeader = false,
  resetFiltersHref,
  hideSearch = false,
  rangeFilterApplyLabel,
  sortLabel: streamableSortLabel,
  sortPlaceholder: streamableSortPlaceholder,
  sortParamName,
  compareParamName,
  addToCartAction,
  quoteHref,
  wishlistAction,
  savedItems,
  emptyStateSubtitle,
  emptyStateTitle,
  placeholderCount = 8,
  removeLabel,
  maxItems,
  maxCompareLimitMessage,
}: Props) {
  const Heading = headingLevel === 2 ? 'h2' : 'h1';

  return (
    <FiltersVisibilityProvider defaultVisible={!filtersStartHidden}>
      {/* `products`: pagination links land here (scroll-mt clears the sticky header). */}
      <div
        className="group/products-list-section scroll-mt-24 bg-[#f9fafd] @container"
        id="products"
      >
        <div className="mx-auto max-w-screen-2xl px-6 pb-10 pt-[15px] @xl:px-9 @xl:pb-14 @4xl:px-14 @4xl:pb-12">
          <div>
            <Stream fallback={<BreadcrumbsSkeleton />} value={streamableBreadcrumbs}>
              {(breadcrumbs) =>
                breadcrumbs &&
                breadcrumbs.length > 1 && (
                  // The same treatment as the category and content pages (11px, contrast-500,
                  // 7:1). The old 10px contrast-300 measured 2:1 in EK's audit (26 Nov 2026).
                  <Breadcrumbs
                    breadcrumbs={breadcrumbs}
                    className="[&_a]:!text-contrast-500 [&_ol]:!text-[11px] [&_span]:!text-contrast-500 [&_svg]:!text-contrast-400"
                  />
                )
              }
            </Stream>
            <div
              className={clsx(
                'flex flex-wrap items-center gap-4 text-foreground',
                // Phones: two rows, count + Filters then search + sort (Arun, 4 Dec 2026). The
                // nested flex wrappers become `contents` so the five controls lay out on this grid.
                'max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-2 max-sm:gap-y-3',
                // With the big heading hidden, the row holds only the compact sort control, so it
                // needs far less vertical padding above the grid.
                toolbarPadding(hideHeader, phoneCountHeader),
              )}
            >
              {showsCount(hideHeader, phoneCountHeader, countLabel) && (
                <Suspense
                  fallback={
                    <span className="inline-flex h-5 w-[9ch] animate-pulse rounded-lg bg-contrast-100" />
                  }
                >
                  <p
                    aria-live="polite"
                    className={clsx(
                      'flex items-center gap-1.5 text-sm font-bold text-foreground max-sm:order-1',
                      !hideHeader && 'sm:hidden',
                    )}
                  >
                    {countLabel}
                    {/* "18 products | fingerprint ×" when a term narrows the grid. */}
                    <ActiveTerm />
                  </p>
                </Suspense>
              )}
              {!hideHeader && (
                <Heading
                  className={clsx(
                    'flex items-center gap-2 font-heading max-sm:order-1',
                    phoneCountHeader && 'max-sm:hidden',
                    headingLevel === 2
                      ? 'text-lg font-bold leading-tight @xl:text-xl'
                      : // Brand and search pages: a listing title, not a hero (48px read as too big
                        // next to the 2xl category heroes, per EK 26 Nov 2026).
                        'text-2xl font-medium leading-none @lg:text-3xl',
                  )}
                >
                  <Suspense
                    fallback={
                      <span className="inline-flex h-[1lh] w-[6ch] animate-pulse rounded-lg bg-contrast-100" />
                    }
                  >
                    {title}
                  </Suspense>
                  <Suspense
                    fallback={
                      <span className="inline-flex h-[1lh] w-[2ch] animate-pulse rounded-lg bg-contrast-100" />
                    }
                  >
                    <span className="text-contrast-400">{totalCount}</span>
                  </Suspense>
                  {!hideActiveTerm && <ActiveTerm />}
                </Heading>
              )}
              <div
                className={clsx(
                  'flex items-center gap-2 max-sm:contents',
                  // Search, sort and the filters toggle sit together at the right end of the row.
                  hideHeader && 'ml-auto justify-end',
                  hideHeader && countLabel == null && 'w-full',
                  // Narrow toolbars put the search on its own line (see ListSearch).
                  '[&>div:first-child]:min-w-0 [&>div:first-child]:flex-1 @md:[&>div:first-child]:flex-none',
                )}
              >
                <div className="flex flex-wrap items-center justify-end gap-2 @md:flex-nowrap max-sm:contents">
                  {!hideSearch && (
                    <div className="min-w-0 max-sm:order-3 sm:contents">
                      <ListSearch placeholder={searchPlaceholder} />
                    </div>
                  )}
                  {/* Sort + (phone) Filters stay together on one line when the search wraps. */}
                  <div className="flex items-center gap-2 max-sm:contents">
                    <Stream
                      fallback={<SortingSkeleton />}
                      value={Streamable.all([
                        streamableSortLabel,
                        streamableSortOptions,
                        streamableSortPlaceholder,
                      ])}
                    >
                      {([label, options, placeholder]) => (
                        <div className="max-sm:order-4 sm:contents">
                          <Sorting
                            defaultValue={sortDefaultValue}
                            label={label}
                            options={options}
                            paramName={sortParamName}
                            placeholder={placeholder}
                          />
                        </div>
                      )}
                    </Stream>
                    {(!hideFilters || phoneFilters) && (
                      <WhenFilters filters={filters}>
                        <div className="block @3xl:hidden max-sm:order-2 max-sm:justify-self-end">
                          <SidePanel.Root>
                            <FiltersDrawerButton filters={filters} label={filterLabel} />
                            <Stream value={streamableFiltersPanelTitle}>
                              {(filtersPanelTitle) => (
                                <SidePanel.Content title={filtersPanelTitle}>
                                  {/* Phones: all groups open, two-column lists, roomier rows. */}
                                  <FiltersPanel
                                    drawer
                                    filters={filters}
                                    paginationInfo={paginationInfo}
                                    rangeFilterApplyLabel={rangeFilterApplyLabel}
                                    resetFiltersLabel={resetFiltersLabel}
                                    resetHref={resetFiltersHref}
                                  />
                                </SidePanel.Content>
                              )}
                            </Stream>
                          </SidePanel.Root>
                        </div>
                        {/* Desktop: show / hide the sidebar, last in the group. */}
                        {!hideFilters && (
                          <div className="hidden @3xl:block">
                            <FiltersToggle
                              hideLabel={hideFiltersLabel}
                              showLabel={showFiltersLabel}
                            />
                          </div>
                        )}
                      </WhenFilters>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-stretch gap-8 @4xl:gap-10">
            {!hideFilters && (
              <WhenFilters filters={filters}>
                <FiltersAside>
                  <Stream value={streamableFiltersPanelTitle}>
                    {(filtersPanelTitle) => <h2 className="sr-only">{filtersPanelTitle}</h2>}
                  </Stream>
                  <FiltersPanel
                    filters={filters}
                    paginationInfo={paginationInfo}
                    rangeFilterApplyLabel={rangeFilterApplyLabel}
                    resetFiltersLabel={resetFiltersLabel}
                    resetHref={resetFiltersHref}
                  />
                </FiltersAside>
              </WhenFilters>
            )}

            <div className="min-w-0 flex-1 group-has-[[data-pending]]/products-list-section:animate-pulse">
              {/* Phones: the grid runs edge to edge (the Nike-style two-up, Arun 4 Dec 2026); the
                  section's 12px phone gutter (globals.css) stays for the heading, search and filters. */}
              <div className="max-sm:-mx-3">
                <ProductList
                  addToCartAction={addToCartAction}
                  compareHref={compareHref}
                  compareLabel={compareLabel}
                  compareParamName={compareParamName}
                  compareProducts={compareProducts}
                  density={density}
                  emptyStateSubtitle={emptyStateSubtitle}
                  emptyStateTitle={emptyStateTitle}
                  maxCompareLimitMessage={maxCompareLimitMessage}
                  maxItems={maxItems}
                  placeholderCount={placeholderCount}
                  products={products}
                  quoteHref={quoteHref}
                  removeLabel={removeLabel}
                  savedItems={savedItems}
                  showCompare={showCompare}
                  showRating={showRating}
                  wishlistAction={wishlistAction}
                />
              </div>

              {pagination ? (
                <NumberedPagination info={pagination} />
              ) : (
                paginationInfo && <CursorPagination info={paginationInfo} />
              )}
            </div>
          </div>
        </div>
      </div>
    </FiltersVisibilityProvider>
  );
}
