/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
'use client';

// The category/brand/search filter sidebar. Customizations (see docs/CATEGORY-PAGE.md):
//  - Sections are accordions (2 Dec 2026): the first three open, the rest collapsed, a section
//    with a value applied opens; the visitor's toggles are kept for the session (sessionStorage).
//    Same 12px bold titles and option sizes as the always-open version before it.
//  - Multi-option facets render as vertical checkbox lists (not toggle chips).
//  - The subcategory link-group heading is the current category's own name, subcategories indented.
//  - Marketing-flag facets (__is_bestseller/__is_trending/__is_new) are hidden here — they surface
//    as pills on the card/PDP instead (see MARKETING_FLAG_LABELS / isMarketingFlagFacet).
//  - Compact price range inputs; 12px titles.

import { clsx } from 'clsx';
import { ChevronDown } from 'lucide-react';
import { parseAsString, useQueryStates } from 'nuqs';
import { useEffect, useOptimistic, useState, useTransition } from 'react';

import { Checkbox } from '@/vibes/soul/form/checkbox';
import { RangeInput } from '@/vibes/soul/form/range-input';
import { Stream, Streamable, useStreamable } from '@/vibes/soul/lib/streamable';
import { Button } from '@/vibes/soul/primitives/button';
import { CursorPaginationInfo } from '@/vibes/soul/primitives/cursor-pagination';
import { Rating } from '@/vibes/soul/primitives/rating';
import { Image } from '~/components/image';
import { Link } from '~/components/link';

import { getFilterParsers } from './filter-parsers';

export interface LinkGroupFilter {
  type: 'link-group';
  label: string;
  /** Only in the phone drawer; the desktop sidebar leaves it to the hero's tile rows. */
  phoneOnly?: boolean;
  /** Short values (widths) as a single wrapping row of pills instead of a list. */
  look?: 'pills';
  /** "Clear" beside the heading: the listing with this group's values removed. */
  resetHref?: string;
  links: Array<{
    label: string;
    href: string;
    /** The value is applied (toggle links): drawn as a filled pill / bold text. */
    active?: boolean;
    /** A small square beside the label: a photo, or a flat colour (the finish groups). */
    swatch?: { image?: string; color?: string };
  }>;
}

export interface ToggleGroupFilter {
  type: 'toggle-group';
  paramName: string;
  label: string;
  options: Array<{ label: string; value: string; disabled?: boolean; count?: number }>;
}

export interface RatingFilter {
  type: 'rating';
  paramName: string;
  label: string;
  disabled?: boolean;
}

export interface RangeFilter {
  type: 'range';
  label: string;
  minParamName: string;
  maxParamName: string;
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
  minPrepend?: React.ReactNode;
  maxPrepend?: React.ReactNode;
  minPlaceholder?: string;
  maxPlaceholder?: string;
  disabled?: boolean;
}

export type Filter = ToggleGroupFilter | RangeFilter | RatingFilter | LinkGroupFilter;

interface Props {
  className?: string;
  filters: Streamable<Filter[]>;
  resetFiltersLabel?: Streamable<string>;
  /** Link-based filters (collection pages): the listing with every value cleared. Shown as
   *  "Clear all filters" once two or more values are applied. */
  resetHref?: string;
  paginationInfo?: Streamable<CursorPaginationInfo>;
  rangeFilterApplyLabel?: Streamable<string>;
  /**
   * Phone drawer mode: every section starts open, link and checkbox lists run in two columns,
   * and rows get more air so they are easy to tap (Arun, 4 Dec 2026).
   */
  drawer?: boolean;
}

type InnerProps = Props & { filters: Filter[] };

// One look for every filter panel (these facets and the cabinet listings' panel; Arun, 4 Dec
// 2026): sentence-case bold headings in the heading face, 12px rows, a 16px box that is grey
// until ticked and brand red with a white tick when on, the count in grey at the row's end.
const HEADING_CLASS = 'font-heading text-sm font-bold text-foreground';
const FACET_CHECKBOX_CLASS =
  'text-xs [--checkbox-light-checked-background:var(--button-primary-background,#d90716)] [--checkbox-light-checked-border-hover:var(--button-primary-background,#d90716)] [--checkbox-light-checked-border:var(--button-primary-background,#d90716)] [--checkbox-light-label:hsl(var(--foreground))] [--checkbox-light-unchecked-border-hover:hsl(var(--contrast-400))] [--checkbox-light-unchecked-border:hsl(var(--contrast-300))] [&>button]:!size-4 [&>button]:!rounded [&>button_svg]:!size-3 [&_label]:flex [&_label]:flex-1 [&_label]:items-center [&_label]:gap-2 [&_label]:!text-xs [&_label]:!font-normal [&_label]:leading-snug';

// Facet names arrive from BigCommerce in Title Case ("Product Finish"); the headings read in
// sentence case ("Product finish") like the cabinet listings' panel. Only plain capitalised words
// after the first are lowered, so brand names and acronyms keep their case.
function sentenceCase(title: string) {
  return title
    .split(' ')
    .map((word, i) =>
      i > 0 ? word.replace(/^[A-Z][a-z]+(?=$|\()/, (letters) => letters.toLowerCase()) : word,
    )
    .join(' ');
}

// A facet row's label: the name, and the count (when the facet shows one) pushed to the end.
function optionLabel(option: { label: string; count?: number }) {
  if (option.count == null) return option.label;

  return (
    <>
      <span className="flex-1">{option.label}</span>
      <span className="tabular-nums text-contrast-400">{option.count}</span>
    </>
  );
}

// A filter section as an accordion row: the bold title (unchanged size) is the toggle, with a
// chevron at the right that turns when open; the options sit below while open.
function FilterSection({
  id,
  title,
  open,
  onToggle,
  children,
  roomy = false,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  roomy?: boolean;
}) {
  return (
    <div className={clsx('border-b border-contrast-100 last:border-b-0', roomy ? 'pb-5' : 'pb-3')}>
      <h3 className={HEADING_CLASS}>
        <button
          aria-controls={`filter-${id}`}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-3 py-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-2"
          onClick={onToggle}
          type="button"
        >
          <span>{sentenceCase(title)}</span>
          <ChevronDown
            aria-hidden
            className={clsx(
              'size-4 shrink-0 text-contrast-500 transition-transform duration-200',
              open && 'rotate-180',
            )}
            strokeWidth={2}
          />
        </button>
      </h3>
      <div className="mt-2" hidden={!open} id={`filter-${id}`}>
        {children}
      </div>
    </div>
  );
}

// How many sections start open when the visitor has not touched them: the primary facets (type,
// price…) stay in view, the long tail (stock, brands, shipping) is a click away.
const OPEN_BY_DEFAULT = 3;
const OPEN_STORAGE_KEY = 'ek-filters-open';

// The visitor's own open/closed choices, kept for the browser session so a filter click (which
// re-renders the list) does not fold everything back. Read after mount: the first paint uses the
// defaults so server and client agree.
function useOpenSections(): [Record<string, boolean>, (key: string, open: boolean) => void] {
  const [chosen, setChosen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(OPEN_STORAGE_KEY);

      if (stored) setChosen(JSON.parse(stored));
    } catch {
      // Storage blocked or unreadable: defaults only.
    }
  }, []);

  const choose = (key: string, open: boolean) => {
    setChosen((prev) => {
      const next = { ...prev, [key]: open };

      try {
        window.sessionStorage.setItem(OPEN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage blocked: the choice still holds until the page is left.
      }

      return next;
    });
  };

  return [chosen, choose];
}

// Whether a filter has a value applied (such a section opens so the applied filter shows).
// How many facets carry a value (link groups never do): the phone Filters button turns red with
// this number so an applied filter is not forgotten.
export function countActiveFilters(
  filters: Filter[],
  params: Record<string, string | string[] | null | undefined>,
): number {
  return filters.filter((filter) => hasValue(filter, params)).length;
}

function hasValue(filter: Filter, params: Record<string, string | string[] | null | undefined>) {
  switch (filter.type) {
    case 'toggle-group':
    case 'rating':
      return (params[filter.paramName] ?? []).length > 0;

    case 'range':
      return params[filter.minParamName] != null || params[filter.maxParamName] != null;

    case 'link-group':
      return filter.links.some((link) => link.active === true);

    default:
      return false;
  }
}

// Marketing-flag facets (__is_bestseller / __is_trending / __is_new). These are internal
// merchandising flags surfaced via the PDP pills, so they're hidden from the filter sidebar.
// Keyed by the facet's display label (lower-cased).
const MARKETING_FLAG_LABELS: Record<string, true> = {
  bestseller: true,
  trending: true,
  new: true,
};

function getParamCountLabel(params: Record<string, string | null | string[]>, key: string) {
  const value = params[key];

  if (Array.isArray(value) && value.length > 0) return ` (${value.length})`;

  return '';
}

// The square beside a finish link: the swatch photo cropped square, or a flat colour panel.
function LinkSwatch({ swatch }: { swatch: { image?: string; color?: string } }) {
  const frame = 'size-4 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-contrast-200';

  if (swatch.image) {
    return (
      <span className={clsx(frame, 'relative')}>
        {/* Decorative: the colour's name is the option label. */}
        <Image alt="" className="object-cover" fill sizes="16px" src={swatch.image} />
      </span>
    );
  }

  return <span className={frame} style={{ backgroundColor: swatch.color ?? '#d9d9d9' }} />;
}

export function FiltersPanel({
  className,
  filters: streamableFilters,
  resetFiltersLabel,
  rangeFilterApplyLabel,
  drawer,
  resetHref,
}: Props) {
  return (
    <Stream fallback={<FiltersSkeleton />} value={streamableFilters}>
      {(filters) => (
        <FiltersPanelInner
          className={className}
          drawer={drawer}
          filters={filters}
          rangeFilterApplyLabel={rangeFilterApplyLabel}
          resetFiltersLabel={resetFiltersLabel}
          resetHref={resetHref}
        />
      )}
    </Stream>
  );
}

export function FiltersPanelInner({
  className,
  filters,
  resetFiltersLabel: streamableResetFiltersLabel,
  rangeFilterApplyLabel: streamableRangeFilterApplyLabel,
  paginationInfo: streamablePaginationInfo,
  drawer = false,
  resetHref,
}: InnerProps) {
  const resetFiltersLabel = useStreamable(streamableResetFiltersLabel) ?? 'Reset filters';
  const rangeFilterApplyLabel = useStreamable(streamableRangeFilterApplyLabel);
  const paginationInfo = useStreamable(streamablePaginationInfo);
  const startCursorParamName = paginationInfo?.startCursorParamName ?? 'before';
  const endCursorParamName = paginationInfo?.endCursorParamName ?? 'after';
  const [params, setParams] = useQueryStates(
    {
      ...getFilterParsers(filters),
      [startCursorParamName]: parseAsString,
      [endCursorParamName]: parseAsString,
      page: parseAsString,
    },
    {
      shallow: false,
      history: 'push',
    },
  );
  const [isPending, startTransition] = useTransition();
  const [optimisticParams, setOptimisticParams] = useOptimistic(params);
  const [chosenOpen, chooseOpen] = useOpenSections();

  // Marketing-flag facets (Bestseller / Trending / New) are internal merchandising flags — hidden
  // from the filter sidebar entirely.
  const isMarketingFlagFacet = (filter: Filter) =>
    filter.type === 'toggle-group' && filter.label.trim().toLowerCase() in MARKETING_FLAG_LABELS;

  const accordionItems = filters
    .filter((filter) => filter.type !== 'link-group' && !isMarketingFlagFacet(filter))
    .map((filter) => ({ key: filter.label.toLowerCase(), filter }));

  if (filters.length === 0) return null;

  const linkGroupFilters = filters.filter(
    (filter): filter is LinkGroupFilter =>
      filter.type === 'link-group' && (drawer || !filter.phoneOnly),
  );
  const activeLinks = linkGroupFilters.reduce(
    (sum, group) => sum + group.links.filter((link) => link.active).length,
    0,
  );

  return (
    <div
      className={clsx(drawer ? 'space-y-5' : 'space-y-3', className)}
      data-pending={isPending ? true : null}
    >
      {/* Two or more values on across the link groups: one link clears them all. */}
      {resetHref != null && activeLinks >= 2 && (
        <div className="flex justify-end">
          <Link
            className="text-[11px] font-medium text-contrast-500 underline underline-offset-4 hover:text-foreground"
            href={resetHref}
          >
            Clear all filters
          </Link>
        </div>
      )}
      {linkGroupFilters.map((linkGroup, index) => (
        // Drawer: each link group is its own section with the facets' divider under it.
        <div className={clsx(drawer && 'border-b border-contrast-100 pb-5')} key={index.toString()}>
          {/* Main category name as a bold heading (matches the filter section titles), with its
              subcategories listed indented beneath. */}
          <div className={clsx('flex items-baseline justify-between', drawer ? 'mb-3' : 'mb-2')}>
            <h3 className={HEADING_CLASS}>{sentenceCase(linkGroup.label)}</h3>
            {linkGroup.resetHref != null && linkGroup.links.some((link) => link.active) && (
              <Link
                className="text-[11px] text-contrast-500 underline underline-offset-4 hover:text-foreground"
                href={linkGroup.resetHref}
              >
                Clear
              </Link>
            )}
          </div>
          <ul
            className={clsx(
              linkGroup.look === 'pills' && 'flex flex-wrap gap-2 pl-1',
              linkGroup.look !== 'pills' &&
                (drawer ? 'grid grid-cols-2 gap-x-3 gap-y-3 pl-1' : 'space-y-1 pl-3'),
            )}
          >
            {linkGroup.links.map((link, linkIndex) => (
              <li key={linkIndex.toString()}>
                <Link
                  className={clsx(
                    'inline-flex items-center gap-2 font-body font-medium transition-colors duration-300 ease-out',
                    linkGroup.look === 'pills' &&
                      (link.active
                        ? 'min-h-7 rounded-full border border-transparent bg-[var(--button-primary-background,#d90716)] px-3 text-white'
                        : 'min-h-7 rounded-full border border-contrast-200 px-3 text-foreground hover:border-foreground'),
                    linkGroup.look !== 'pills' &&
                      (link.active
                        ? 'font-semibold text-foreground'
                        : 'text-contrast-500 hover:text-foreground'),
                    'text-xs',
                  )}
                  href={link.href}
                >
                  {link.swatch && <LinkSwatch swatch={link.swatch} />}
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {/* Filter sections as accordion rows: the first few open, the rest collapsed, any with a
          value applied open; the visitor's toggles win for the session. */}
      <div className={drawer ? 'space-y-5' : 'space-y-3'}>
        {accordionItems.map((accordionItem, index) => {
          const { key, filter } = accordionItem;
          const open =
            chosenOpen[key] ??
            (drawer || index < OPEN_BY_DEFAULT || hasValue(filter, optimisticParams));
          const onToggle = () => chooseOpen(key, !open);
          const id = key.replace(/[^a-z0-9]+/g, '-');

          switch (filter.type) {
            case 'toggle-group':
              return (
                <FilterSection
                  id={id}
                  key={key}
                  onToggle={onToggle}
                  open={open}
                  roomy={drawer}
                  title={`${filter.label}${getParamCountLabel(optimisticParams, filter.paramName)}`}
                >
                  <div className={drawer ? 'grid grid-cols-2 gap-x-3 gap-y-3' : 'space-y-2'}>
                    {filter.options.map((option) => {
                      const selectedValues = optimisticParams[filter.paramName] ?? [];
                      const checked = selectedValues.includes(option.value);

                      return (
                        <Checkbox
                          checked={checked}
                          // Drawer rows: a taller hit area.
                          className={clsx(FACET_CHECKBOX_CLASS, drawer && 'min-h-7')}
                          disabled={option.disabled}
                          key={option.value}
                          label={optionLabel(option)}
                          onCheckedChange={(isChecked) =>
                            startTransition(async () => {
                              const next = new Set(selectedValues);

                              if (isChecked === true) next.add(option.value);
                              else next.delete(option.value);

                              const values = Array.from(next);
                              const nextParams = {
                                ...optimisticParams,
                                [startCursorParamName]: null,
                                [endCursorParamName]: null,
                                page: null,
                                [filter.paramName]: values.length === 0 ? null : values,
                              };

                              setOptimisticParams(nextParams);
                              await setParams(nextParams);
                            })
                          }
                        />
                      );
                    })}
                  </div>
                </FilterSection>
              );

            case 'range':
              return (
                <FilterSection
                  id={id}
                  key={key}
                  onToggle={onToggle}
                  open={open}
                  roomy={drawer}
                  title={filter.label}
                >
                  {/* Compact price range: Min/Max + apply circle in one row, with narrower inputs
                      (12px, tighter padding) and a smaller apply circle than the defaults. The
                      input wrappers are flex-1 by default; cap them so the fields stay compact. */}
                  <div className="[&>div>div]:!max-w-20 [&_button>span]:!size-7 [&_button>span]:!min-h-0 [&_button>span]:!min-w-0 [&_input]:!px-2 [&_input]:!py-1.5 [&_input]:!text-xs [&_svg]:!size-3.5">
                    <RangeInput
                      applyLabel={rangeFilterApplyLabel}
                      disabled={filter.disabled}
                      max={filter.max}
                      maxLabel={filter.maxLabel}
                      maxName={filter.maxParamName}
                      maxPlaceholder={filter.maxPlaceholder}
                      maxPrepend={filter.maxPrepend}
                      min={filter.min}
                      minLabel={filter.minLabel}
                      minName={filter.minParamName}
                      minPlaceholder={filter.minPlaceholder}
                      minPrepend={filter.minPrepend}
                      onChange={({ min, max }) => {
                        startTransition(async () => {
                          const nextParams = {
                            ...optimisticParams,
                            [filter.minParamName]: min,
                            [filter.maxParamName]: max,
                            [startCursorParamName]: null,
                            [endCursorParamName]: null,
                            page: null,
                          };

                          setOptimisticParams(nextParams);
                          await setParams(nextParams);
                        });
                      }}
                      value={{
                        min: optimisticParams[filter.minParamName] ?? null,
                        max: optimisticParams[filter.maxParamName] ?? null,
                      }}
                    />
                  </div>
                </FilterSection>
              );

            case 'rating':
              return (
                <FilterSection
                  id={id}
                  key={key}
                  onToggle={onToggle}
                  open={open}
                  roomy={drawer}
                  title={filter.label}
                >
                  <div className="space-y-3">
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <Checkbox
                        checked={
                          optimisticParams[filter.paramName]?.includes(rating.toString()) ?? false
                        }
                        className={FACET_CHECKBOX_CLASS}
                        disabled={filter.disabled}
                        key={rating}
                        label={<Rating rating={rating} showRating={false} />}
                        onCheckedChange={(checked) =>
                          startTransition(async () => {
                            const ratings = new Set(optimisticParams[filter.paramName]);

                            if (checked === true) ratings.add(rating.toString());
                            else ratings.delete(rating.toString());

                            const nextParams = {
                              ...optimisticParams,
                              [filter.paramName]: Array.from(ratings),
                              [startCursorParamName]: null,
                              [endCursorParamName]: null,
                              page: null,
                            };

                            setOptimisticParams(nextParams);
                            await setParams(nextParams);
                          })
                        }
                      />
                    ))}
                  </div>
                </FilterSection>
              );

            default:
              return null;
          }
        })}
      </div>

      {/* The facet reset: nothing to reset when the panel holds link groups only. */}
      {accordionItems.length > 0 && (
        <Button
          className="!mt-6"
          onClick={() => {
            startTransition(async () => {
              const nextParams = {
                ...Object.fromEntries(Object.entries(optimisticParams).map(([key]) => [key, null])),
                [startCursorParamName]: optimisticParams[startCursorParamName],
                [endCursorParamName]: optimisticParams[endCursorParamName],
                page: null,
              };

              setOptimisticParams(nextParams);
              await setParams(nextParams);
            });
          }}
          size="x-small"
          variant="secondary"
        >
          {resetFiltersLabel}
        </Button>
      )}
    </div>
  );
}

export function FiltersSkeleton() {
  return (
    <div className="space-y-5">
      <AccordionSkeleton>
        <ToggleGroupSkeleton options={4} seed={2} />
      </AccordionSkeleton>
      <AccordionSkeleton>
        <ToggleGroupSkeleton options={3} seed={1} />
      </AccordionSkeleton>
      <AccordionSkeleton>
        <RangeSkeleton />
      </AccordionSkeleton>
      {/* Reset Filters Button */}
      <div className="h-10 w-[10ch] animate-pulse rounded-full bg-contrast-100" />
    </div>
  );
}

function AccordionSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <div className="items-start py-3 font-mono text-sm uppercase last:flex @md:py-4">
        <div className="inline-flex h-[1lh] items-center">
          <div className="h-2 w-[10ch] flex-1 animate-pulse rounded-sm bg-contrast-100" />
        </div>
      </div>
      <div className="pb-5">{children}</div>
    </div>
  );
}

function ToggleGroupSkeleton({ options, seed = 0 }: { options: number; seed?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: options }, (_, i) => {
        const width = Math.floor(((i * 3 + 7 + seed) % 8) + 6);

        return (
          <div
            className="h-12 w-[var(--width)] animate-pulse rounded-full bg-contrast-100 px-4"
            key={i}
            // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
            style={{ '--width': `${width}ch` } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
}

function RangeSkeleton() {
  return (
    <div className="flex items-center gap-2">
      <div className="h-12 w-[10ch] animate-pulse rounded-lg bg-contrast-100" />
      <div className="h-12 w-[10ch] animate-pulse rounded-lg bg-contrast-100" />
      <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-contrast-100" />
    </div>
  );
}
