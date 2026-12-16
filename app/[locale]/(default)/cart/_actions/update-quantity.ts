'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';

import { getSessionCustomerAccessToken } from '~/auth';
import { client } from '~/client';
import { graphql, VariablesOf } from '~/client/graphql';
import { getCartId } from '~/lib/cart';

import { rememberShippingOption, restoreShippingOption } from './keep-shipping-option';
import { removeItem } from './remove-item';

const UpdateCartLineItemMutation = graphql(`
  mutation UpdateCartLineItem($input: UpdateCartLineItemInput!) {
    cart {
      updateCartLineItem(input: $input) {
        cart {
          entityId
        }
      }
    }
  }
`);

type CartLineItemInput = ReturnType<typeof graphql.scalar<'CartLineItemInput'>>;
export type CartSelectedOptionsInput = ReturnType<
  typeof graphql.scalar<'CartSelectedOptionsInput'>
>;
type Variables = VariablesOf<typeof UpdateCartLineItemMutation>;
type UpdateCartLineItemInput = Variables['input'];

interface UpdateProductQuantityParams extends CartLineItemInput {
  lineItemEntityId: UpdateCartLineItemInput['lineItemEntityId'];
  // False when the cart page knows no shipping option is selected: skips the two extra cart
  // reads that remember and restore it (about half the round trip). Defaults to the safe side.
  keepShippingOption?: boolean;
}

export const updateQuantity = async ({
  keepShippingOption = true,
  lineItemEntityId,
  productEntityId,
  quantity,
  variantEntityId,
  selectedOptions,
}: UpdateProductQuantityParams) => {
  const t = await getTranslations('Cart.Errors');

  const customerAccessToken = await getSessionCustomerAccessToken();

  const cartId = await getCartId();

  if (!cartId) {
    throw new Error(t('cartNotFound'));
  }

  if (!lineItemEntityId) {
    throw new Error(t('lineItemNotFound'));
  }

  if (quantity === 0) {
    const result = await removeItem({ lineItemEntityId });

    return result;
  }

  // Keep the shipping option the visitor already chose across the quantity change.
  const keptShippingOption = keepShippingOption ? await rememberShippingOption(cartId) : null;

  const cartLineItemData = Object.assign(
    { quantity, productEntityId },
    variantEntityId && { variantEntityId },
    selectedOptions && { selectedOptions },
  );

  const response = await client.fetch({
    document: UpdateCartLineItemMutation,
    variables: {
      input: {
        cartEntityId: cartId,
        lineItemEntityId,
        data: {
          lineItem: cartLineItemData,
        },
      },
    },
    customerAccessToken,
    fetchOptions: { cache: 'no-store' },
  });

  const cart = response.data.cart.updateCartLineItem?.cart;

  if (!cart) {
    throw new Error(t('failedToUpdateQuantity'));
  }

  await restoreShippingOption(cartId, keptShippingOption);

  revalidatePath('/cart');

  return cart;
};
