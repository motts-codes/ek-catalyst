'use client';

import { PropsWithChildren } from 'react';
import { z } from 'zod';

import { Streamable } from '@/vibes/soul/lib/streamable';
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

const AddToCartSchema = z.object({
  quantity: z.number({ coerce: true }).default(1),
});

// Renders the product detail exactly once. Upstream Catalyst wrapped the children in
// <Suspense fallback={children}> while the analytics data loaded, which streamed the whole
// product section (gallery, h1, form, accordions) twice: once as the fallback and once resolved.
// Non-rendering crawlers then saw two h1s on every PDP and the HTML was ~4x the size it needed
// to be. Here the data is awaited lazily, only when a shopper actually adds to cart, so there
// is no boundary to fall back from and the event handler exists from first paint.
export function ProductAnalyticsProvider({
  children,
  data,
}: PropsWithChildren<{ data: Streamable<AddToCartContext> }>) {
  const analytics = useAnalytics();

  const onAddToCart = (payload?: FormData) => {
    const parsedPayload = AddToCartSchema.safeParse(Object.fromEntries(payload?.entries() ?? []));

    if (!parsedPayload.success) return;

    const { quantity } = parsedPayload.data;

    // The streamable may still be a promise on a fast click; resolve it before reporting.
    void Promise.resolve(data).then(({ id, name, brand, sku, currency, price }) => {
      analytics?.cart.productAdded({
        currency,
        value: quantity * price,
        items: [
          {
            id: id.toString(),
            name,
            brand,
            sku,
            price,
            quantity,
          },
        ],
      });
    });
  };

  return <EventsProvider onAddToCart={onAddToCart}>{children}</EventsProvider>;
}
