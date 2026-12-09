'use server';

import { SubmissionResult } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod';
import { revalidateTag } from 'next/cache';
import { ReactNode } from 'react';
import { z } from 'zod';

import { TAGS } from '~/client/tags';
import { Link } from '~/components/link';
import { getCartId, setCartId } from '~/lib/cart';
import { validateCartId } from '~/lib/cart/validate-cart';
import { addCustomItemToCart, createCartWithCustomItem } from '~/lib/custom-doors/carts-api';
import { getCustomerId } from '~/lib/custom-doors/customer-id';
import { lineItemFor } from '~/lib/custom-doors/line-item';
import {
  CUSTOM_DOOR_COLORS,
  type CustomDoorSpec,
  HEIGHT_MAX,
  HEIGHT_MIN,
  validateSpec,
  WIDTH_MAX,
  WIDTH_MIN,
} from '~/lib/custom-doors/pricing';

export interface CustomDoorState {
  lastResult: SubmissionResult | null;
  successMessage?: ReactNode;
}

const sixteenth = z.coerce.number().int().min(0).max(15);

const customDoorSchema = z.object({
  kind: z.enum(['door', 'drawer']),
  color: z.enum(CUSTOM_DOOR_COLORS),
  widthWhole: z.coerce.number().int().min(WIDTH_MIN).max(WIDTH_MAX),
  widthSixteenth: sixteenth,
  heightWhole: z.coerce.number().int().min(HEIGHT_MIN).max(HEIGHT_MAX),
  heightSixteenth: sixteenth,
  bore: z.enum(['none', 'concealed', 'with-hinges']),
  quantity: z.coerce.number().int().min(1).max(50),
});

// Builds the spec, prices it on the server (the browser's figure is never trusted) and puts a
// custom line in the shopper's cart through the Carts management API.
export async function addCustomDoor(
  _prevState: CustomDoorState,
  formData: FormData,
): Promise<CustomDoorState> {
  const submission = parseWithZod(formData, { schema: customDoorSchema });

  if (submission.status !== 'success') {
    return { lastResult: submission.reply() };
  }

  const value = submission.value;
  const spec: CustomDoorSpec = {
    kind: value.kind,
    color: value.color,
    widthSixteenths: value.widthWhole * 16 + value.widthSixteenth,
    heightSixteenths: value.heightWhole * 16 + value.heightSixteenth,
    bore: value.bore,
  };
  const problem = validateSpec(spec);

  if (problem) {
    return { lastResult: submission.reply({ formErrors: [problem] }) };
  }

  const item = lineItemFor(spec);

  try {
    const cart = await validateCartId(await getCartId());

    if (cart) {
      await addCustomItemToCart(cart.entityId, item, value.quantity);
    } else {
      const cartId = await createCartWithCustomItem(item, value.quantity, await getCustomerId());

      await setCartId(cartId);
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return {
      lastResult: submission.reply({
        formErrors: ["We couldn't add that to your cart. Please try again or call 860-247-1000."],
      }),
    };
  }

  revalidateTag(TAGS.cart, { expire: 0 });

  return {
    lastResult: submission.reply(),
    successMessage: (
      <>
        {value.quantity === 1
          ? 'Your door is in the cart.'
          : `${value.quantity} doors are in the cart.`}{' '}
        <Link className="underline" href="/cart" prefetch="viewport" prefetchKind="full">
          View cart
        </Link>
      </>
    ),
  };
}
