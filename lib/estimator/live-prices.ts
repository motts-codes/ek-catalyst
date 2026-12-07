import 'server-only';

import { cache } from 'react';

import { client } from '~/client';
import { graphql } from '~/client/graphql';

import { fetchCatalogPrices } from './live-prices-rest';
import { estimateFor, type EstimatorRow } from './ten-by-ten';
import { type BomSet, TEN_BY_TEN_BOM, TEN_BY_TEN_BOM_BUILT_AT } from './ten-by-ten-bom';
import { TEN_BY_TEN_ROWS, type TenByTenRow } from './ten-by-ten-prices';

// The 10x10 price table, summed live from the catalog.
//
// For every program x door x colour set in the bill of materials (ten-by-ten-bom.ts) the 13
// cabinets' storefront prices are fetched and summed twice: `regular` (the base price) and
// `current` (what a shopper pays today, the sale price when one is active). Hidden products,
// which the Storefront API leaves out, are priced through the management API. A set that still
// cannot be priced, and the one program with no products at all (Euro Max Custom), falls back to
// EK's workbook row, flagged `live: false`.
//
// Freshness: every price fetch sits in the Next data cache for an hour and is refreshed in the
// background after that, so a visitor never waits for a rebuild and a failed refresh keeps
// serving the last good prices. The cabinet admin's "Recalculate now" clears the tag at once.
// The whole table is also memoised per request (`cache`), so the estimator, the line cards and a
// collection header on one page share one computation.

export const ESTIMATOR_PRICES_TAG = 'estimator-prices';

// How long catalog prices are cached before a background refresh, in seconds. Default one hour;
// ESTIMATOR_PRICE_REVALIDATE_SECONDS in the environment overrides it (minimum 60, so a typo cannot
// turn every page view into a full catalog read). "Recalculate now" in the admin bypasses it.
const REVALIDATE_SECONDS = Math.max(
  60,
  Number(process.env.ESTIMATOR_PRICE_REVALIDATE_SECONDS) || 3600,
);
const BATCH = 50;
// Low on purpose: a cold rebuild shares the Storefront API's rate limit with the pages being
// rendered, and 429s there would hurt every visitor; the rebuild itself runs in the background.
const CONCURRENCY = 3;
const RETRY_DELAYS_MS = [500, 1500, 4000];
// The Euro Max Custom program exists only in the workbook (no cabinet products).
const STATIC_PROGRAMS = ['Frameless Euro Max Custom'];
const SINGLE_FINISH = 'Standard finish (single color)';
const PROGRAM_KEYS: CabinetProgramKey[] = ['assembled', 'rta'];

export type RowStatus =
  // Every cabinet priced from the Storefront API.
  | 'complete'
  // Priced, but one or more hidden cabinets came from the management API.
  | 'hidden-fallback'
  // Workbook price: no live set, or the live set could not be priced.
  | 'static'
  // Could not be priced and has no workbook row either; never shown to visitors.
  | 'incomplete';

export interface LiveTenByTenRow {
  program: string;
  door: string;
  color: string;
  tier: 'standard' | 'premium';
  collectionSlug: string | null;
  /** Sum of the 13 cabinets' regular prices, dollars (ex tax). */
  regular: number;
  /** Sum of what a shopper pays today: sale prices where active. */
  current: number;
  live: boolean;
  status: RowStatus;
  /** Codes with no product (incomplete sets). */
  missing: string[];
  /** Product ids that were hidden on the storefront and priced through the management API. */
  hidden: number[];
  /** EK's workbook price for the same pick, for the admin's delta column. */
  workbook: number | null;
}

export interface TenByTenTable {
  rows: LiveTenByTenRow[];
  bomBuiltAt: string;
  /** Set when the live lookup failed outright and the whole table is the workbook. */
  fallbackReason?: string;
}

export type CabinetProgramKey = 'assembled' | 'rta';

/** The "from" price a collection shows for one program, as the cards and header render it. */
export interface FromPrice {
  /** Dollars and cents as digits ("2947.13"); the components add the symbol and commas. */
  price: string;
  /** Regular price when the current one is lower, same format. */
  strikePrice?: string;
  /** "As low as $31.50/month". */
  emiText: string;
  live: boolean;
}

const TenByTenPricesQuery = graphql(`
  query TenByTenPricesQuery($entityIds: [Int!]) {
    site {
      products(entityIds: $entityIds, first: 50) {
        edges {
          node {
            entityId
            prices(includeTax: false) {
              price {
                value
              }
              basePrice {
                value
              }
            }
          }
        }
      }
    }
  }
`);

interface ProductPrice {
  regular: number;
  current: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

// Runs `fn` over `items` with at most `limit` in flight, keeping result order.
async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  const queue = items.map((item, index) => ({ item, index }));

  const worker = async (): Promise<void> => {
    const next = queue.shift();

    if (!next) return;

    results[next.index] = await fn(next.item);

    return worker();
  };

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));

  return results;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const isRateLimited = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && error.status === 429;

// One cached batch of storefront prices; a 429 is retried with a growing pause.
async function fetchBatch(entityIds: number[], attempt = 0) {
  try {
    const { data } = await client.fetch({
      document: TenByTenPricesQuery,
      variables: { entityIds },
      fetchOptions: { next: { revalidate: REVALIDATE_SECONDS, tags: [ESTIMATOR_PRICES_TAG] } },
    });

    return data.site.products.edges?.map((edge) => edge.node) ?? [];
  } catch (error) {
    const delay = RETRY_DELAYS_MS[attempt];

    if (delay == null || !isRateLimited(error)) throw error;

    await sleep(delay);

    return fetchBatch(entityIds, attempt + 1);
  }
}

// Storefront prices for visible products, in cached batches of 50.
async function storefrontPrices(ids: number[]): Promise<Map<number, ProductPrice>> {
  const out = new Map<number, ProductPrice>();
  const batches = await mapLimit(chunk(ids, BATCH), CONCURRENCY, fetchBatch);

  batches.flat().forEach((product) => {
    const current = product.prices?.price.value;

    if (current == null || !(current > 0)) return;

    const regular = product.prices?.basePrice?.value ?? current;

    out.set(product.entityId, { regular: Math.max(regular, current), current });
  });

  return out;
}

// Every product id the bill of materials needs, once.
function bomProductIds(): number[] {
  const ids = new Set<number>();

  TEN_BY_TEN_BOM.forEach((set) => set.items.forEach((item) => ids.add(item.productId)));

  return [...ids];
}

function workbookPrice(program: string, door: string, color: string): number | null {
  const exact = TEN_BY_TEN_ROWS.find(
    (r) => r.program === program && r.door === door && r.color === color,
  );
  const any = exact ?? TEN_BY_TEN_ROWS.find((r) => r.program === program && r.door === door);

  return any?.price ?? null;
}

function staticRow(row: TenByTenRow, collectionSlug: string | null): LiveTenByTenRow {
  return {
    program: row.program,
    door: row.door,
    color: row.color,
    tier: row.program === 'Framed Prism Premium' ? 'premium' : 'standard',
    collectionSlug,
    regular: row.price,
    current: row.price,
    live: false,
    status: 'static',
    missing: [],
    hidden: [],
    workbook: row.price,
  };
}

// The workbook rows standing in for a set that has no live price. Euro sets keep the workbook's
// colour names so the colour step is unchanged.
function staticRowsFor(set: Pick<BomSet, 'program' | 'door' | 'color' | 'collectionSlug'>) {
  return TEN_BY_TEN_ROWS.filter(
    (r) =>
      r.program === set.program &&
      r.door === set.door &&
      (set.color === '' || r.color === set.color),
  ).map((r) => staticRow(r, set.collectionSlug));
}

// Sums one bill-of-materials set. `null` when a cabinet has no price anywhere.
function sumSet(
  set: BomSet,
  prices: Map<number, ProductPrice>,
  hiddenPrices: Map<number, ProductPrice>,
): { regular: number; current: number; hidden: number[] } | null {
  const hidden: number[] = [];
  let regular = 0;
  let current = 0;

  const priced = set.items.every((item) => {
    const storefront = prices.get(item.productId);
    const price = storefront ?? hiddenPrices.get(item.productId);

    if (!price) return false;
    if (!storefront) hidden.push(item.productId);

    regular += item.qty * price.regular;
    current += item.qty * price.current;

    return true;
  });

  return priced ? { regular: round2(regular), current: round2(current), hidden } : null;
}

// The colours a priced Euro set is offered in: the workbook's names for that door (all at the
// one price), else the single standard finish. Star and Prism sets carry their own colour.
function colorsForSet(set: BomSet): string[] {
  if (set.color !== '') return [set.color];

  const names = TEN_BY_TEN_ROWS.filter((r) => r.program === set.program && r.door === set.door).map(
    (r) => r.color,
  );

  return names.length > 0 ? [...new Set(names)] : [SINGLE_FINISH];
}

function incompleteRow(set: BomSet): LiveTenByTenRow {
  return {
    program: set.program,
    door: set.door,
    color: set.color,
    tier: set.tier,
    collectionSlug: set.collectionSlug,
    regular: 0,
    current: 0,
    live: false,
    status: 'incomplete',
    missing: set.missing,
    hidden: [],
    workbook: workbookPrice(set.program, set.door, set.color),
  };
}

function liveRows(
  set: BomSet,
  prices: Map<number, ProductPrice>,
  hiddenPrices: Map<number, ProductPrice>,
): LiveTenByTenRow[] {
  const sum = set.missing.length === 0 ? sumSet(set, prices, hiddenPrices) : null;

  if (!sum) {
    const fallback = staticRowsFor(set);

    return fallback.length > 0 ? fallback : [incompleteRow(set)];
  }

  return colorsForSet(set).map((color) => ({
    program: set.program,
    door: set.door,
    color,
    tier: set.tier,
    collectionSlug: set.collectionSlug,
    regular: sum.regular,
    current: sum.current,
    live: true,
    status: sum.hidden.length > 0 ? 'hidden-fallback' : 'complete',
    missing: [],
    hidden: sum.hidden,
    workbook: workbookPrice(set.program, set.door, color),
  }));
}

// A workbook-only row still belongs to a collection when another program of the same door does
// (Euro Max Custom Eden → the Euro Max Eden collection).
function slugFromBom(door: string): string | null {
  const euroMax = TEN_BY_TEN_BOM.find(
    (set) => set.door === door && set.program === 'Frameless Euro Max',
  );

  return euroMax?.collectionSlug ?? null;
}

// Workbook rows for picks the bill of materials does not cover at all: the static programs and
// any (program, door) the catalog no longer sells but the workbook still lists.
function uncoveredWorkbookRows(): LiveTenByTenRow[] {
  const covered = new Set(TEN_BY_TEN_BOM.map((set) => `${set.program}|${set.door}`));

  return TEN_BY_TEN_ROWS.filter(
    (r) => STATIC_PROGRAMS.includes(r.program) || !covered.has(`${r.program}|${r.door}`),
  ).map((r) => staticRow(r, slugFromBom(r.door)));
}

function workbookTable(reason: string): TenByTenTable {
  return {
    rows: TEN_BY_TEN_ROWS.map((r) => staticRow(r, slugFromBom(r.door))),
    bomBuiltAt: TEN_BY_TEN_BOM_BUILT_AT,
    fallbackReason: reason,
  };
}

// The full table, memoised per request. Never throws: on a failed lookup it is the workbook.
export const getTenByTenTable = cache(async (): Promise<TenByTenTable> => {
  try {
    const ids = bomProductIds();
    const prices = await storefrontPrices(ids);
    const missingIds = ids.filter((id) => !prices.has(id));
    const hiddenPrices = await fetchCatalogPrices(missingIds, {
      revalidate: REVALIDATE_SECONDS,
      tags: [ESTIMATOR_PRICES_TAG],
    });
    const rows = [
      ...TEN_BY_TEN_BOM.flatMap((set) => liveRows(set, prices, hiddenPrices)),
      ...uncoveredWorkbookRows(),
    ];

    // Nothing live at all (a store without these products, e.g. the sandbox) reads better as
    // "workbook" than as a hundred incomplete rows.
    if (!rows.some((r) => r.live)) {
      return workbookTable('no live prices for any set');
    }

    return { rows, bomBuiltAt: TEN_BY_TEN_BOM_BUILT_AT };
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[estimator] live price table failed; serving the workbook table', error);

    return workbookTable(error instanceof Error ? error.message : 'lookup failed');
  }
});

// The client-side slice of the table: what the estimator needs to price a pick.
export function estimatorRows(table: TenByTenTable): EstimatorRow[] {
  return table.rows
    .filter((r) => r.status !== 'incomplete')
    .map(({ program, door, color, tier, regular, current, live }) => ({
      program,
      door,
      color,
      tier,
      regular,
      current,
      live,
    }));
}

// Dollars and cents as digits ("2947.13"); the cards and header add the symbol and commas and
// render the cents raised, as the old hand-typed metafield prices did.
const dollarsDigits = (value: number) => value.toFixed(2);

// Which listing a workbook program belongs to; null for the workbook-only program.
export function programKeyOf(program: string): CabinetProgramKey | null {
  if (STATIC_PROGRAMS.includes(program)) return null;

  return /\bRTA\b/.test(program) ? 'rta' : 'assembled';
}

// A row as the cards and the collection header render it.
export function fromPriceOf(row: LiveTenByTenRow): FromPrice {
  const { monthly } = estimateFor(row.current);

  return {
    price: dollarsDigits(row.current),
    strikePrice: row.regular > row.current + 0.005 ? dollarsDigits(row.regular) : undefined,
    emiText: `As low as $${monthly.toFixed(2)}/month`,
    live: row.live,
  };
}

// The lowest 10x10 per collection and program, formatted the way the cards and header render it.
export function fromPricesByCollection(
  table: TenByTenTable,
): Map<string, Partial<Record<CabinetProgramKey, FromPrice>>> {
  const best = new Map<string, Partial<Record<CabinetProgramKey, LiveTenByTenRow>>>();

  table.rows.forEach((row) => {
    const key = programKeyOf(row.program);

    if (!row.collectionSlug || !key || row.status === 'incomplete') return;

    const entry = best.get(row.collectionSlug) ?? {};
    const held = entry[key];

    if (!held || row.current < held.current) {
      entry[key] = row;
      best.set(row.collectionSlug, entry);
    }
  });

  const out = new Map<string, Partial<Record<CabinetProgramKey, FromPrice>>>();

  best.forEach((entry, slug) => {
    const formatted: Partial<Record<CabinetProgramKey, FromPrice>> = {};

    PROGRAM_KEYS.forEach((key) => {
      const row = entry[key];

      if (row) formatted[key] = fromPriceOf(row);
    });
    out.set(slug, formatted);
  });

  return out;
}

// The row behind a collection header: the one for a finish, else the lowest for the program.
export function rowForCollection(
  table: TenByTenTable,
  slug: string,
  program: CabinetProgramKey,
  finish?: string,
): LiveTenByTenRow | null {
  const rows = table.rows.filter(
    (r) =>
      r.collectionSlug === slug && programKeyOf(r.program) === program && r.status !== 'incomplete',
  );
  const exact = finish
    ? rows.find((r) => r.color.toLowerCase() === finish.toLowerCase())
    : undefined;

  return (
    exact ??
    rows.reduce<LiveTenByTenRow | null>(
      (min, r) => (min == null || r.current < min.current ? r : min),
      null,
    )
  );
}
