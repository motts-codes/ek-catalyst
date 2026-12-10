import 'server-only';

import { cache } from 'react';

// Per-value price adjusters on a product's modifiers ("Door width 7in: +$1.00"). The Storefront
// GraphQL API does not expose adjusters, so they come from the Management API, cached for an hour
// per product like the rest of the guest product data. Keyed by option value id, which is the same
// id the storefront returns as the value's entityId. Any failure yields an empty map: the PDP then
// shows plain labels, never an error.

export interface PriceAdjustment {
  kind: 'relative' | 'percentage';
  amount: number;
}

const STORE_HASH = process.env.BIGCOMMERCE_STORE_HASH;
const TOKEN = process.env.CATALYST_ACCESS_TOKEN;
const REVALIDATE_SECONDS = 3600;

interface ModifierValue {
  id: number;
  adjusters?: {
    price?: { adjuster?: 'relative' | 'percentage' | null; adjuster_value?: number | null } | null;
  } | null;
}

interface ModifiersPage {
  data?: Array<{ option_values?: ModifierValue[] }>;
  meta?: { pagination?: { total_pages?: number } };
}

async function fetchPage(productId: number, page: number): Promise<ModifiersPage | null> {
  if (!STORE_HASH || !TOKEN) return null;

  const url = `https://api.bigcommerce.com/stores/${STORE_HASH}/v3/catalog/products/${productId}/modifiers?limit=250&page=${page}`;
  const res = await fetch(url, {
    headers: { 'X-Auth-Token': TOKEN, Accept: 'application/json' },
    next: { revalidate: REVALIDATE_SECONDS },
  });

  if (!res.ok) return null;

  const body: unknown = await res.json();

  return isModifiersPage(body) ? body : null;
}

// The response is a plain object with a data array; the fields inside are read defensively.
function isModifiersPage(body: unknown): body is ModifiersPage {
  return typeof body === 'object' && body !== null && Array.isArray(Reflect.get(body, 'data'));
}

function collect(page: ModifiersPage, into: Map<number, PriceAdjustment>): void {
  (page.data ?? []).forEach((modifier) => {
    (modifier.option_values ?? []).forEach((value) => {
      const price = value.adjusters?.price;
      const amount = price?.adjuster_value;

      if (price?.adjuster && typeof amount === 'number' && amount !== 0) {
        into.set(value.id, { kind: price.adjuster, amount });
      }
    });
  });
}

export const getOptionPriceAdjusters = cache(
  async (productId: number): Promise<Map<number, PriceAdjustment>> => {
    const adjusters = new Map<number, PriceAdjustment>();

    try {
      const first = await fetchPage(productId, 1);

      if (!first) return adjusters;

      collect(first, adjusters);

      const pages = first.meta?.pagination?.total_pages ?? 1;
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, pages - 1) }, (_, i) => fetchPage(productId, i + 2)),
      );

      rest.forEach((page) => page && collect(page, adjusters));
    } catch {
      // Adjusters are decoration on the option labels; the price itself still comes from the
      // storefront. Fall through with whatever was collected.
    }

    return adjusters;
  },
);
