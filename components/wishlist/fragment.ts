import { PaginationFragment } from '~/client/fragments/pagination';
import { graphql } from '~/client/graphql';
import { ProductCardFragment } from '~/components/product-card/fragment';

// A saved product is the same card as the listings (photos, swatches, badges, variant prices),
// so the wish-list pages render ProductCard unchanged.
export const WishlistItemProductFragment = graphql(
  `
    fragment WishlistItemProductFragment on Product {
      ...ProductCardFragment
    }
  `,
  [ProductCardFragment],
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
