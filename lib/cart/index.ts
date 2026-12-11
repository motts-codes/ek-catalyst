'use server';

import { revalidateTag } from 'next/cache';
import { after } from 'next/server';

import { estimateShippingByZip } from '~/app/[locale]/(default)/cart/_actions/estimate-shipping-by-zip';
import { auth, getAnonymousSession, updateAnonymousSession, updateSession } from '~/auth';
import { TAGS } from '~/client/tags';
import { addCartLineItem, AddCartLineItemsInput } from '~/lib/cart/add-cart-line-item';
import { createCart, CreateCartInput } from '~/lib/cart/create-cart';
import { validateCartId } from '~/lib/cart/validate-cart';
import { getDeliveryZip } from '~/lib/delivery/zip';

import { MissingCartError } from './error';

export async function getCartId(): Promise<string | undefined> {
  const anonymousSession = await getAnonymousSession();

  if (anonymousSession) {
    return anonymousSession.user?.cartId ?? undefined;
  }

  const session = await auth();

  return session?.user?.cartId ?? undefined;
}

export async function setCartId(cartId: string): Promise<void> {
  const anonymousSession = await getAnonymousSession();

  if (anonymousSession) {
    await updateAnonymousSession({ cartId });

    return;
  }

  await updateSession({ user: { cartId } });
}

export async function clearCartId(): Promise<void> {
  const anonymousSession = await getAnonymousSession();

  if (anonymousSession) {
    await updateAnonymousSession({ cartId: null });

    return;
  }

  await updateSession({ user: { cartId: null } });
}

// Quote shipping for the remembered delivery ZIP once the add-to-cart response has gone out, so
// the cart page usually arrives with its options already there instead of quoting on load. The
// add itself stays as fast as before. Best effort: a visit that beats the quote still gets the
// cart page's own estimate on mount.
function quoteShippingLater(cartId: string): void {
  after(async () => {
    try {
      const zip = await getDeliveryZip();

      if (!zip) return;

      await estimateShippingByZip(cartId, zip);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('[cart] background shipping quote failed', error);
    }
  });
}

export async function addToOrCreateCart(
  data: CreateCartInput | AddCartLineItemsInput['data'],
): Promise<void> {
  const cartId = await getCartId();
  const cart = await validateCartId(cartId);

  if (cart) {
    const response = await addCartLineItem(cart.entityId, data);

    if (!response.data.cart.addCartLineItems?.cart?.entityId) {
      throw new MissingCartError();
    }

    revalidateTag(TAGS.cart, { expire: 0 });
    quoteShippingLater(cart.entityId);

    return;
  }

  const createResponse = await createCart(data);

  if (!createResponse.data.cart.createCart?.cart?.entityId) {
    throw new MissingCartError();
  }

  await setCartId(createResponse.data.cart.createCart.cart.entityId);

  revalidateTag(TAGS.cart, { expire: 0 });
  quoteShippingLater(createResponse.data.cart.createCart.cart.entityId);
}
