import { graphql } from '~/client/graphql';
import { ProductCardFragment } from '~/components/product-card/fragment';

export const SearchProductFragment = graphql(
  `
    fragment SearchProductFragment on Product {
      # Same arguments as ProductCardFragment's categories selection: BigCommerce rejects a
      # query that asks for one field with two different argument sets ("Conflict at
      # 'categories'"), which broke quick search on 19 Dec 2026.
      categories(first: 10) {
        edges {
          node {
            name
            path
          }
        }
      }
      ...ProductCardFragment
    }
  `,
  [ProductCardFragment],
);
