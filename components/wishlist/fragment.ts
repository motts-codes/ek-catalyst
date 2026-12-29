import { PaginationFragment } from '~/client/fragments/pagination';
import { PricingFragment } from '~/client/fragments/pricing';
import { graphql } from '~/client/graphql';

// Kept slim: the wishlist sits five levels under `customer`, and the full card fragment under it
// would pass BigCommerce's query depth limit (16). The pages fetch the card data in a second
// query by product id (lib/wishlist/card-products.ts); this is the fallback and the analytics data.
export const WishlistItemProductFragment = graphql(
  `
    fragment WishlistItemProductFragment on Product {
      entityId
      name
      sku
      path
      defaultImage {
        altText
        url: urlTemplate(lossy: true)
      }
      brand {
        name
        path
      }
      reviewSummary {
        numberOfReviews
        averageRating
      }
      ...PricingFragment
    }
  `,
  [PricingFragment],
);

export const WishlistItemFragment = graphql(
  `
    fragment WishlistItemFragment on WishlistItem {
      entityId
      productEntityId
      variantEntityId
      product {
        ...WishlistItemProductFragment
      }
    }
  `,
  [WishlistItemProductFragment],
);

export const WishlistFragment = graphql(
  `
    fragment WishlistFragment on Wishlist {
      entityId
      name
      isPublic
      token
      items(first: 6) {
        edges {
          node {
            ...WishlistItemFragment
          }
        }
        collectionInfo {
          totalItems
        }
      }
    }
  `,
  [WishlistItemFragment],
);

export const WishlistsFragment = graphql(
  `
    fragment WishlistsFragment on WishlistConnection {
      edges {
        node {
          ...WishlistFragment
        }
      }
      pageInfo {
        ...PaginationFragment
      }
    }
  `,
  [WishlistFragment, PaginationFragment],
);

export const WishlistPaginatedItemsFragment = graphql(
  `
    fragment WishlistPaginatedItemsFragment on Wishlist {
      entityId
      name
      isPublic
      token
      items(first: $first, after: $after, last: $last, before: $before) {
        edges {
          node {
            ...WishlistItemFragment
          }
        }
        pageInfo {
          ...PaginationFragment
        }
        collectionInfo {
          totalItems
        }
      }
    }
  `,
  [WishlistItemFragment, PaginationFragment],
);

export const PublicWishlistFragment = graphql(
  `
    fragment PublicWishlistFragment on PublicWishlist {
      entityId
      name
      token
      items(first: $first, after: $after, last: $last, before: $before) {
        edges {
          node {
            ...WishlistItemFragment
          }
        }
        pageInfo {
          ...PaginationFragment
        }
        collectionInfo {
          totalItems
        }
      }
    }
  `,
  [WishlistItemFragment, PaginationFragment],
);
