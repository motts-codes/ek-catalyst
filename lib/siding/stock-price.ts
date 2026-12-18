import 'server-only';

import { cache } from 'react';

import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';

// The in-stock siding product's live price for the /siding page. Null when the catalog cannot
// answer (the product is not yet visible on the channel, say); the page then shows the workbook
// price from lib/siding/siding-content.ts.
const StockSidingPriceQuery = graphql(`
  query StockSidingPriceQuery($entityId: Int!) {
    site {
      product(entityId: $entityId) {
        entityId
        path
        prices(includeTax: false) {
          price {
            value
            currencyCode
          }
        }
      }
    }
  }
`);

export interface StockPrice {
  value: number;
  currencyCode: string;
  path: string;
}

export const getStockSidingPrice = cache(async (entityId: number): Promise<StockPrice | null> => {
  try {
    const { data } = await client.fetch({
      document: StockSidingPriceQuery,
      variables: { entityId },
      fetchOptions: { next: { revalidate } },
    });
    const product = data.site.product;
    const price = product?.prices?.price;

    if (!product || !price) return null;

    return { value: price.value, currencyCode: price.currencyCode, path: product.path };
  } catch {
    return null;
  }
});
