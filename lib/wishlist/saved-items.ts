import 'server-only';

import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { cache } from 'react';

import { type CardSavedItems, type CardWishlistState } from '@/vibes/soul/primitives/product-card';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { TAGS } from '~/client/tags';

// One request per listing page for a signed-in customer: their wish lists and every saved
// product on them, so each card's heart knows whether to show filled and can offer the lists in
// its picker. Guests get null (no hearts filled; a click sends them to sign in).
const CardSavedItemsQuery = graphql(`
  query CardSavedItemsQuery {
    customer {
      wishlists(first: 50) {
        edges {
          node {
            entityId
            name
            items(first: 50) {
              edges {
                node {
                  entityId
                  productEntityId
                }
              }
            }
          }
        }
      }
    }
  }
`);

export const getSavedItems = cache(
  async (customerAccessToken?: string): Promise<CardSavedItems | null> => {
    if (!customerAccessToken) return null;

    const { data } = await client.fetch({
      document: CardSavedItemsQuery,
      customerAccessToken,
      fetchOptions: { cache: 'no-store', next: { tags: [TAGS.customer] } },
    });

    const wishlists = data.customer ? removeEdgesAndNodes(data.customer.wishlists) : [];
    const items: Record<string, CardWishlistState> = {};
    const membership: CardSavedItems['membership'] = {};

    wishlists.forEach((wishlist) => {
      removeEdgesAndNodes(wishlist.items).forEach((item) => {
        const key = String(item.productEntityId);
        const member = { wishlistId: wishlist.entityId, itemId: item.entityId };

        items[key] ??= member;
        membership[key] = [...(membership[key] ?? []), member];
      });
    });

    return {
      defaultWishlistId: wishlists[0]?.entityId ?? 0,
      items,
      lists: wishlists.map(({ entityId, name }) => ({ id: entityId, name })),
      membership,
    };
  },
);
