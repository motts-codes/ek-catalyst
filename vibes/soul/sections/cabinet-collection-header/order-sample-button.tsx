'use client';

import { getFormProps, useForm } from '@conform-to/react';
import { clsx } from 'clsx';
import { startTransition, useActionState, useEffect } from 'react';
import { requestFormReset } from 'react-dom';

import { Button } from '@/vibes/soul/primitives/button';
import { openCartDrawer } from '@/vibes/soul/primitives/cart-drawer/store';
import { type ProductCardAddToCartAction } from '@/vibes/soul/primitives/product-card/add-to-cart-cta';
import { toast } from '@/vibes/soul/primitives/toaster';
import { useRouter } from '~/i18n/routing';

interface Props {
  /** The sample product on this channel. */
  productId: number;
  /** The page's colour as "optionId:valueId", when the sample carries that colour. */
  option?: string;
  price?: string;
  action: ProductCardAddToCartAction;
  className?: string;
}

// "Order sample" on a collection page adds the collection's sample (in the page's colour) straight
// to the cart and opens the cart drawer, instead of sending the shopper to the sample's product
// page (Arun, 2 Dec 2026; the listing cards keep the link). Same action and outcome as a product
// card's Add to Cart; an add the store refuses (out of stock) surfaces as the action's error toast.
export function OrderSampleButton({ productId, option, price, action, className }: Props) {
  const router = useRouter();
  const [{ lastResult, successMessage, cartDrawer }, formAction, pending] = useActionState(action, {
    lastResult: null,
    successMessage: undefined,
  });
  const [form] = useForm({
    lastResult,
    onSubmit(event, { formData }) {
      event.preventDefault();
      startTransition(() => {
        requestFormReset(event.currentTarget);
        formAction(formData);
      });
    },
  });

  useEffect(() => {
    if (lastResult?.status === 'success') {
      if (cartDrawer) openCartDrawer(cartDrawer);
      else toast.success(successMessage);

      router.refresh();
    }
  }, [lastResult, successMessage, cartDrawer, router]);

  useEffect(() => {
    form.errors?.forEach((error) => toast.error(error));
  }, [form.errors]);

  return (
    // The form is a container so the price can step aside when the column gets narrow (a
    // half-width browser cut "$11.99" off the pill, 20 Dec 2026).
    <form {...getFormProps(form)} action={formAction} className={clsx('@container', className)}>
      <input name="id" type="hidden" value={productId} />
      {option != null && <input name="option" type="hidden" value={option} />}
      <Button
        // Same outlined-black treatment as the listing cards (fills black on hover).
        className="w-full whitespace-nowrap !border-[0.5px] border-foreground bg-white text-foreground after:!bg-foreground hover:!text-white [&>span]:w-full [&>span]:justify-center"
        loading={pending}
        shape="pill"
        size="medium"
        type="submit"
        variant="tertiary"
      >
        <span className="inline-flex items-baseline gap-1.5">
          Order sample
          {price != null && price !== '' && (
            <span className="hidden font-normal @[10rem]:inline">${price}</span>
          )}
        </span>
      </Button>
    </form>
  );
}
