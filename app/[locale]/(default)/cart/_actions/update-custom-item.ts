'use server';

import { revalidateTag } from 'next/cache';

import { TAGS } from '~/client/tags';
import { getCartId } from '~/lib/cart';
import { updateCustomItemQuantity } from '~/lib/custom-doors/carts-api';

interface Input {
  lineItemEntityId: string;
  sku: string;
  name: string;
  listPrice: number;
  quantity: number;
}

// Quantity change on a custom cart line (a made-to-order door) through the Carts management API.
export async function updateCustomItem({
  lineItemEntityId,
  sku,
  name,
  listPrice,
  quantity,
}: Input) {
  const cartId = await getCartId();

  if (!cartId) throw new Error('Cart not found');

  await updateCustomItemQuantity(cartId, lineItemEntityId, { sku, name, listPrice }, quantity);

  revalidateTag(TAGS.cart, { expire: 0 });
}
