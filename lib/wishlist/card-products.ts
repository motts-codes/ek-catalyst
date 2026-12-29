import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { cache } from 'react';

import { getSessionCustomerAccessToken } from '~/auth';
import { client } from '~/client';
import { graphql, ResultOf } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { ProductCardFragment } from '~/components/product-card/fragment';
import { getPreferredCurrencyCode } from '~/lib/currency';

const WishlistCardProductsQuery = graphql(
  `
    query WishlistCardProductsQuery($entityIds: [Int!], $currencyCode: currencyCode) {
      site {
        products(entityIds: $entityIds, first: 50) {
          edges {
            node {
              ...ProductCardFragment
            }
          }
        }
      }
    }
  `,
  [ProductCardFragment],
);

export type WishlistCardProduct = ResultOf<typeof ProductCardFragment>;
export type WishlistCardProducts = Map<number, WishlistCardProduct>;

const BATCH = 50;

// The full product card (photos, swatches, variants, badges) for the products on a wish list,
// fetched by id the way the listings do: the wishlist query itself cannot nest that deep.
// A product the channel no longer sells is simply absent; the caller falls back to the slim
// product the wishlist query carries.
export const getWishlistCardProducts = cache(
  async (productIds: number[]): Promise<WishlistCardProducts> => {
    const ids = [...new Set(productIds)];
    const cards: WishlistCardProducts = new Map();

    if (ids.length === 0) return cards;

    const [customerAccessToken, currencyCode] = await Promise.all([
      getSessionCustomerAccessToken(),
      getPreferredCurrencyCode(),
    ]);
    const batches = Array.from({ length: Math.ceil(ids.length / BATCH) }, (_, i) =>
      ids.slice(i * BATCH, (i + 1) * BATCH),
    );

    const results = await Promise.all(
      batches.map((entityIds) =>
        client.fetch({
          document: WishlistCardProductsQuery,
          variables: { entityIds, currencyCode },
          customerAccessToken,
          fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
        }),
      ),
    );

    results.forEach((response) => {
      removeEdgesAndNodes(response.data.site.products).forEach((product) => {
        cards.set(product.entityId, product);
      });
    });

    return cards;
  },
);

// The product ids on a page of wishlist items (null products are ones the store has removed).
export const wishlistProductIds = (items: {
  edges: Array<{ node: { productEntityId: number } }> | null;
}): number[] => removeEdgesAndNodes(items).map((item) => item.productEntityId);
