'use client';

import { PropsWithChildren, Suspense } from 'react';
import { z } from 'zod';

import { Streamable, useStreamable } from '@/vibes/soul/lib/streamable';
import { EventsProvider } from '~/components/analytics/events';
import { useAnalytics } from '~/lib/analytics/react';

interface AddToCartContext {
  id: number;
  name: string;
  brand: string;
  sku?: string;
  currency: string;
  price: number;
}

// The product card's add-to-cart form: the product id plus, when a swatch was picked, the
// chosen option as "optionId:valueId".
const AddToCartSchema = z.object({
  id: z.number({ coerce: true }),
  option: z.string().optional(),
});

export function WishlistAnalyticsProvider(
  props: PropsWithChildren<{ data: Streamable<AddToCartContext[]> }>,
) {
  return (
    <Suspense fallback={props.children}>
      <WishlistAnalyticsProviderResolved {...props} />
    </Suspense>
  );
}

function WishlistAnalyticsProviderResolved({
  children,
  data,
}: PropsWithChildren<{ data: Streamable<AddToCartContext[]> }>) {
  const analytics = useAnalytics();
  const products = useStreamable(data);

  const onAddToCart = (payload?: FormData) => {
    const parsedPayload = AddToCartSchema.safeParse(Object.fromEntries(payload?.entries() ?? []));

    if (parsedPayload.success) {
      const productId = parsedPayload.data.id;
      const product = products.find(({ id }) => id === productId);

      if (product) {
        const { id, name, brand, sku, price, currency } = product;

        analytics?.cart.productAdded({
          currency,
          value: 1 * price,
          items: [
            {
              id: id.toString(),
              name,
              brand,
              sku,
              price,
              quantity: 1,
            },
          ],
        });
      }
    }
  };

  return <EventsProvider onAddToCart={onAddToCart}>{children}</EventsProvider>;
}
