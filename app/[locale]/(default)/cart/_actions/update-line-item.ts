'use server';

import { BigCommerceGQLError } from '@bigcommerce/catalyst-client';
import { SubmissionResult } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod';
import { FragmentOf } from 'gql.tada';
import { getTranslations } from 'next-intl/server';
import { z } from 'zod';

import { CartLineItem } from '@/vibes/soul/sections/cart';
import { cartLineItemActionFormDataSchema } from '@/vibes/soul/sections/cart/schema';

import { DigitalItemFragment, PhysicalItemFragment } from '../page-data';

import { parseSelectedOptions } from './parse-selected-options';
import { removeItem } from './remove-item';
import { updateCustomItem } from './update-custom-item';
import { updateQuantity } from './update-quantity';

type LineItem = {
  selectedOptions:
    | FragmentOf<typeof PhysicalItemFragment>['selectedOptions']
    | FragmentOf<typeof DigitalItemFragment>['selectedOptions'];
  productEntityId: number;
  variantEntityId: number | null;
  // Custom items only (made-to-order doors): what the Carts API needs to re-send on a quantity change.
  customName?: string;
  customListPrice?: number;
} & CartLineItem;

// Custom lines cannot go through the storefront quantity mutation (it needs a product id), so they
// take the Carts management API. Returns the error message on failure, null on success.
async function setCustomLineQuantity(
  cartLineItem: LineItem,
  quantity: number,
): Promise<string | null> {
  try {
    await updateCustomItem({
      lineItemEntityId: cartLineItem.id,
      sku: cartLineItem.sku ?? '',
      name: cartLineItem.customName ?? cartLineItem.title,
      listPrice: cartLineItem.customListPrice ?? 0,
      quantity,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return error instanceof Error ? error.message : String(error);
  }

  return null;
}

interface State {
  lineItems: LineItem[];
  lastResult: SubmissionResult | null;
}

type Intent = z.infer<typeof cartLineItemActionFormDataSchema>;

// The quantity branch for a custom line; null when the line is a product (or the intent is delete,
// which the storefront mutation handles for every line type).
async function updateCustomLine(
  prevState: State,
  cartLineItem: LineItem,
  value: Intent,
  reply: (options?: { formErrors?: string[]; resetForm?: boolean }) => SubmissionResult,
): Promise<State | null> {
  if (cartLineItem.typename !== 'CartCustomItem' || value.intent === 'delete') return null;

  const quantity =
    value.intent === 'set'
      ? value.quantity
      : cartLineItem.quantity + (value.intent === 'increment' ? 1 : -1);
  const failure = await setCustomLineQuantity(cartLineItem, quantity);

  if (failure) {
    return { ...prevState, lastResult: reply({ formErrors: [failure] }) };
  }

  return {
    lineItems: prevState.lineItems.map((lineItem) =>
      lineItem.id === cartLineItem.id ? { ...lineItem, quantity } : lineItem,
    ),
    lastResult: reply({ resetForm: true }),
  };
}

export const updateLineItem = async (
  prevState: Awaited<{
    lineItems: LineItem[];
    lastResult: SubmissionResult | null;
  }>,
  formData: FormData,
): Promise<{
  lineItems: LineItem[];
  lastResult: SubmissionResult | null;
}> => {
  const t = await getTranslations('Cart.Errors');

  const submission = parseWithZod(formData, { schema: cartLineItemActionFormDataSchema });

  if (submission.status !== 'success') {
    return {
      ...prevState,
      lastResult: submission.reply(),
    };
  }

  const cartLineItem = prevState.lineItems.find((item) => item.id === submission.value.id);
  // Set by the cart page: '0' when no shipping option is selected, so the quantity update can
  // skip the remember/restore reads. Anything else keeps the safe default.
  const keepShippingOption = formData.get('keepShipping') !== '0';

  if (!cartLineItem) {
    return {
      ...prevState,
      lastResult: submission.reply({ formErrors: [t('lineItemNotFound')] }),
    };
  }

  const customResult = await updateCustomLine(
    prevState,
    cartLineItem,
    submission.value,
    (options) => submission.reply(options),
  );

  if (customResult) return customResult;

  switch (submission.value.intent) {
    case 'increment': {
      const parsedSelectedOptions = parseSelectedOptions(cartLineItem.selectedOptions);

      try {
        await updateQuantity({
          keepShippingOption,
          lineItemEntityId: cartLineItem.id,
          productEntityId: cartLineItem.productEntityId,
          variantEntityId: cartLineItem.variantEntityId,
          selectedOptions: parsedSelectedOptions,
          quantity: cartLineItem.quantity + 1,
        });
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error(error);

        if (error instanceof BigCommerceGQLError) {
          return {
            ...prevState,
            lastResult: submission.reply({
              formErrors: error.errors.map(({ message }) => message),
            }),
          };
        }

        if (error instanceof Error) {
          return { ...prevState, lastResult: submission.reply({ formErrors: [error.message] }) };
        }

        return { ...prevState, lastResult: submission.reply({ formErrors: [String(error)] }) };
      }

      const item = submission.value;

      return {
        lineItems: prevState.lineItems.map((lineItem) =>
          lineItem.id === item.id ? { ...lineItem, quantity: lineItem.quantity + 1 } : lineItem,
        ),
        lastResult: submission.reply({ resetForm: true }),
      };
    }

    case 'decrement': {
      const parsedSelectedOptions = parseSelectedOptions(cartLineItem.selectedOptions);

      try {
        await updateQuantity({
          keepShippingOption,
          lineItemEntityId: cartLineItem.id,
          productEntityId: cartLineItem.productEntityId,
          variantEntityId: cartLineItem.variantEntityId,
          selectedOptions: parsedSelectedOptions,
          quantity: cartLineItem.quantity - 1,
        });
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error(error);

        if (error instanceof BigCommerceGQLError) {
          return {
            ...prevState,
            lastResult: submission.reply({
              formErrors: error.errors.map(({ message }) => message),
            }),
          };
        }

        if (error instanceof Error) {
          return { ...prevState, lastResult: submission.reply({ formErrors: [error.message] }) };
        }

        return { ...prevState, lastResult: submission.reply({ formErrors: [String(error)] }) };
      }

      const item = submission.value;

      return {
        lineItems: prevState.lineItems.map((lineItem) =>
          lineItem.id === item.id ? { ...lineItem, quantity: lineItem.quantity - 1 } : lineItem,
        ),
        lastResult: submission.reply({ resetForm: true }),
      };
    }

    case 'set': {
      const parsedSelectedOptions = parseSelectedOptions(cartLineItem.selectedOptions);
      const { quantity } = submission.value;

      try {
        await updateQuantity({
          keepShippingOption,
          lineItemEntityId: cartLineItem.id,
          productEntityId: cartLineItem.productEntityId,
          variantEntityId: cartLineItem.variantEntityId,
          selectedOptions: parsedSelectedOptions,
          quantity,
        });
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error(error);

        if (error instanceof BigCommerceGQLError) {
          return {
            ...prevState,
            lastResult: submission.reply({
              formErrors: error.errors.map(({ message }) => message),
            }),
          };
        }

        if (error instanceof Error) {
          return { ...prevState, lastResult: submission.reply({ formErrors: [error.message] }) };
        }

        return { ...prevState, lastResult: submission.reply({ formErrors: [String(error)] }) };
      }

      const item = submission.value;

      return {
        lineItems: prevState.lineItems.map((lineItem) =>
          lineItem.id === item.id ? { ...lineItem, quantity } : lineItem,
        ),
        lastResult: submission.reply({ resetForm: true }),
      };
    }

    case 'delete': {
      try {
        await removeItem({ lineItemEntityId: submission.value.id });
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error(error);

        if (error instanceof BigCommerceGQLError) {
          return {
            ...prevState,
            lastResult: submission.reply({
              formErrors: error.errors.map(({ message }) => message),
            }),
          };
        }

        if (error instanceof Error) {
          return { ...prevState, lastResult: submission.reply({ formErrors: [error.message] }) };
        }

        return { ...prevState, lastResult: submission.reply({ formErrors: [String(error)] }) };
      }

      const deletedItem = submission.value;

      return {
        lineItems: prevState.lineItems.filter((item) => item.id !== deletedItem.id),
        lastResult: submission.reply({ resetForm: true }),
      };
    }

    default: {
      return prevState;
    }
  }
};
