import 'server-only';

import { z } from 'zod';

import type { CustomDoorLineItem } from './line-item';

// BigCommerce Carts management API (v3), used only for custom cart items: the Storefront GraphQL
// API cannot add a line with an arbitrary price. CATALYST_ACCESS_TOKEN has the Carts scope
// (verified 9 Dec 2026). Server-only; the token never reaches the browser.

const STORE_HASH = process.env.BIGCOMMERCE_STORE_HASH;
const TOKEN = process.env.CATALYST_ACCESS_TOKEN;
const CHANNEL_ID = Number(process.env.BIGCOMMERCE_CHANNEL_ID);
const BASE = `https://api.bigcommerce.com/stores/${STORE_HASH}/v3/carts`;

const CartsResponse = z.object({ data: z.object({ id: z.string().optional() }).optional() });

type CartsResponse = z.infer<typeof CartsResponse>;

function headers() {
  if (!TOKEN) throw new Error('CATALYST_ACCESS_TOKEN is not set');

  return {
    'X-Auth-Token': TOKEN,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function cartsFetch(method: string, path: string, body: unknown): Promise<CartsResponse> {
  const res = await fetch(BASE + path, {
    method,
    headers: headers(),
    body: JSON.stringify(body),
    cache: 'no-store',
  });

  if (!res.ok) {
    const detail = await res.text();

    throw new Error(`BC Carts API ${method} ${path} -> ${res.status}: ${detail.slice(0, 300)}`);
  }

  const text = await res.text();

  return text ? CartsResponse.parse(JSON.parse(text)) : {};
}

const customItem = (item: CustomDoorLineItem, quantity: number) => ({
  sku: item.sku,
  name: item.name,
  quantity,
  list_price: item.listPrice,
});

// A new cart on the Catalyst channel holding one custom item. Returns the cart id.
export async function createCartWithCustomItem(
  item: CustomDoorLineItem,
  quantity: number,
  customerId?: number,
): Promise<string> {
  const body = await cartsFetch('POST', '', {
    channel_id: CHANNEL_ID,
    customer_id: customerId ?? 0,
    custom_items: [customItem(item, quantity)],
  });

  if (!body.data?.id) throw new Error('BC Carts API returned no cart id');

  return body.data.id;
}

export async function addCustomItemToCart(
  cartId: string,
  item: CustomDoorLineItem,
  quantity: number,
): Promise<void> {
  await cartsFetch('POST', `/${cartId}/items`, { custom_items: [customItem(item, quantity)] });
}

// Custom lines cannot be updated through the storefront mutation (it needs a product id).
export async function updateCustomItemQuantity(
  cartId: string,
  itemId: string,
  item: CustomDoorLineItem,
  quantity: number,
): Promise<void> {
  await cartsFetch('PUT', `/${cartId}/items/${itemId}`, {
    custom_item: customItem(item, quantity),
  });
}
