import 'server-only';

import { DeliveryZip } from '~/lib/delivery/zip-shared';

import { getCart } from '../page-data';

import {
  addCheckoutShippingConsignments,
  updateCheckoutShippingConsignment,
} from './add-shipping-info';

// What the quote needs from the checkout. The cart page already has it when it renders, so it
// can hand it over and save the extra cart read (about half a second per quote).
export interface KnownCheckout {
  checkoutEntityId: string;
  consignmentEntityId: string | null;
  lineItems: Array<{ lineItemEntityId: string; quantity: number }>;
}

async function readCheckout(cartId: string): Promise<KnownCheckout | null> {
  const cart = await getCart({ cartId });
  const checkout = cart.site.checkout;

  if (!checkout?.entityId || !cart.site.cart) return null;

  const consignment =
    checkout.shippingConsignments?.find((c) => c.selectedShippingOption) ??
    checkout.shippingConsignments?.[0];

  return {
    checkoutEntityId: checkout.entityId,
    consignmentEntityId: consignment?.entityId ?? null,
    lineItems: [
      ...cart.site.cart.lineItems.physicalItems,
      ...cart.site.cart.lineItems.digitalItems,
    ].map((item) => ({ lineItemEntityId: item.entityId, quantity: item.quantity })),
  };
}

// Put a ZIP on the cart's shipping consignment so BigCommerce quotes the shipping options. EK ships
// within the US only, so the country is fixed; the town and state ride along when known. Returns
// the available options, or null when there's no cart or BigCommerce gave none back. Throws on an
// API error, for the caller to turn into a message.
export async function estimateShippingByZip(
  cartId: string,
  { zip, town, state }: DeliveryZip,
  known?: KnownCheckout,
): Promise<Array<{ entityId: string; description: string; cost: { value: number } }> | null> {
  const checkout = known ?? (await readCheckout(cartId));

  if (!checkout) return null;

  const { checkoutEntityId, consignmentEntityId, lineItems } = checkout;

  if (lineItems.length === 0) return null;

  // stateOrProvinceCode is what picks the tax zone (Connecticut 6.35%, etc.); the name alone
  // falls through to the 0% default zone.
  const address = {
    countryCode: 'US',
    postalCode: zip,
    city: town,
    stateOrProvince: state,
    stateOrProvinceCode: state,
  };

  const result = consignmentEntityId
    ? await updateCheckoutShippingConsignment({
        checkoutEntityId,
        address,
        lineItems,
        shippingId: consignmentEntityId,
      })
    : await addCheckoutShippingConsignments({
        checkoutEntityId,
        address,
        lineItems,
      });

  return result?.shippingConsignments?.[0]?.availableShippingOptions ?? null;
}
