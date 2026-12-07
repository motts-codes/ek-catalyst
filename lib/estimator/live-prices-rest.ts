import 'server-only';

// Catalog prices from the BigCommerce Management API, for the few bill-of-materials products
// that are hidden on the storefront (is_visible = false): the Storefront GraphQL API does not
// return those, the management API does. Read-only. Uses CATALYST_ACCESS_TOKEN like the
// cabinet-admin helpers; this module is server-only so the token never reaches the browser.

export interface CatalogPrice {
  /** Regular price (ex tax). */
  regular: number;
  /** What a shopper pays today: the sale price when one is set, else the regular price. */
  current: number;
}

interface ProductRow {
  id: number;
  price: number;
  sale_price: number;
}

const STORE_HASH = process.env.BIGCOMMERCE_STORE_HASH;
const TOKEN = process.env.CATALYST_ACCESS_TOKEN;
const PAGE = 100;

function chunk(ids: number[]): number[][] {
  return Array.from({ length: Math.ceil(ids.length / PAGE) }, (_, i) =>
    ids.slice(i * PAGE, (i + 1) * PAGE),
  );
}

function isRows(body: unknown): body is { data?: ProductRow[] } {
  return typeof body === 'object' && body !== null;
}

async function fetchPage(
  ids: number[],
  token: string,
  next: { revalidate: number; tags: string[] },
): Promise<ProductRow[]> {
  const url =
    `https://api.bigcommerce.com/stores/${STORE_HASH}/v3/catalog/products` +
    `?id:in=${ids.join(',')}&include_fields=price,sale_price&limit=${PAGE}`;
  const res = await fetch(url, {
    headers: { 'X-Auth-Token': token, Accept: 'application/json' },
    next,
  });

  if (!res.ok) {
    // eslint-disable-next-line no-console
    console.error(`[estimator] catalog price lookup failed: HTTP ${res.status}`);

    return [];
  }

  const body: unknown = await res.json();

  return isRows(body) ? (body.data ?? []) : [];
}

export async function fetchCatalogPrices(
  ids: number[],
  next: { revalidate: number; tags: string[] },
): Promise<Map<number, CatalogPrice>> {
  const out = new Map<number, CatalogPrice>();

  if (ids.length === 0 || !STORE_HASH || !TOKEN) return out;

  const token = TOKEN;
  const pages = await Promise.all(chunk(ids).map((page) => fetchPage(page, token, next)));

  pages.flat().forEach((row) => {
    const regular = row.price;
    const sale = row.sale_price;

    if (!(regular > 0)) return;

    out.set(row.id, { regular, current: sale > 0 ? sale : regular });
  });

  return out;
}
