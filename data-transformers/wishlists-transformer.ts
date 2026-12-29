import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { getFormatter, getTranslations } from 'next-intl/server';

import { optionsCtaLabel } from '@/vibes/soul/primitives/product-card/options';
import { WishlistItem } from '@/vibes/soul/primitives/wishlist-item-card';
import { Wishlist } from '@/vibes/soul/sections/wishlist-details';
import { ResultOf } from '~/client/graphql';
import { ExistingResultType } from '~/client/util';
import {
  PublicWishlistFragment,
  WishlistFragment,
  WishlistItemProductFragment,
  WishlistPaginatedItemsFragment,
  WishlistsFragment,
} from '~/components/wishlist/fragment';

import { TaxDisplay } from './prices-transformer';
import { singleProductCardTransformer } from './product-card-transformer';

const getCtaLabel = (
  product: ResultOf<typeof WishlistItemProductFragment>,
  pt: ExistingResultType<typeof getTranslations<'Product.ProductDetails'>>,
): string => {
  if (product.availabilityV2.status === 'Unavailable') {
    return pt('Submit.unavailable');
  }

  if (product.availabilityV2.status === 'Preorder') {
    return pt('Submit.preorder');
  }

  if (!product.inventory.isInStock) {
    return pt('Submit.outOfStock');
  }

  return pt('Submit.addToCart');
};

const getCtaDisabled = (product: ResultOf<typeof WishlistItemProductFragment>): boolean => {
  if (product.availabilityV2.status === 'Unavailable') {
    return true;
  }

  if (product.availabilityV2.status === 'Preorder') {
    return false;
  }

  if (!product.inventory.isInStock) {
    return true;
  }

  return false;
};

// The card's one button. A product that needs options (a cabinet's colour) saved without a
// variant links to its page, labelled with what there is to choose; everything else adds to the
// cart as before, or sits disabled when it cannot be bought.
function callToActionFor(
  item: { variantEntityId?: number | null; product: ResultOf<typeof WishlistItemProductFragment> },
  pt: ExistingResultType<typeof getTranslations<'Product.ProductDetails'>>,
): NonNullable<WishlistItem['callToAction']> {
  const required = removeEdgesAndNodes(item.product.requiredOptions)
    .filter((option) => option.isRequired)
    .map((option) => ({ id: option.entityId, name: option.displayName }));
  const disabled = getCtaDisabled(item.product);

  if (!disabled && item.variantEntityId == null && required.length > 0) {
    return { label: optionsCtaLabel(required), href: item.product.path };
  }

  return { label: getCtaLabel(item.product, pt), disabled };
}

function wishlistItemsTransformer(
  wishlistItems: ResultOf<typeof WishlistFragment | typeof WishlistPaginatedItemsFragment>['items'],
  formatter: ExistingResultType<typeof getFormatter>,
  pt?: ExistingResultType<typeof getTranslations<'Product.ProductDetails'>>,
  taxDisplay?: TaxDisplay | null,
): WishlistItem[] {
  return removeEdgesAndNodes(wishlistItems)
    .filter(
      (item): item is typeof item & { product: NonNullable<typeof item.product> } =>
        item.product !== null,
    )
    .map((item) => ({
      itemId: item.entityId.toString(),
      productId: item.productEntityId.toString(),
      variantId: item.variantEntityId?.toString() ?? undefined,
      callToAction: pt ? callToActionFor(item, pt) : undefined,
      product: singleProductCardTransformer(
        item.product,
        formatter,
        undefined,
        undefined,
        taxDisplay,
      ),
    }));
}

function wishlistTransformer(
  wishlist: ResultOf<typeof WishlistFragment | typeof WishlistPaginatedItemsFragment>,
  t: ExistingResultType<typeof getTranslations<'Wishlist'>>,
  formatter: ExistingResultType<typeof getFormatter>,
  pt?: ExistingResultType<typeof getTranslations<'Product.ProductDetails'>>,
  taxDisplay?: TaxDisplay | null,
): Wishlist {
  const totalItems = wishlist.items.collectionInfo?.totalItems ?? 0;

  return {
    id: wishlist.entityId.toString(),
    name: wishlist.name,
    publicUrl: `/wishlist/${wishlist.token}`,
    visibility: {
      isPublic: wishlist.isPublic,
      label: wishlist.isPublic ? t('Visibility.public') : t('Visibility.private'),
      publicLabel: t('Visibility.public'),
      privateLabel: t('Visibility.private'),
    },
    href: `/account/wishlists/${wishlist.entityId}`,
    items: wishlistItemsTransformer(wishlist.items, formatter, pt, taxDisplay),
    totalItems: {
      value: totalItems,
      label: t('items', { count: totalItems }),
    },
  };
}

export const wishlistsTransformer = (
  wishlists: ResultOf<typeof WishlistsFragment>,
  t: ExistingResultType<typeof getTranslations<'Wishlist'>>,
  formatter: ExistingResultType<typeof getFormatter>,
  taxDisplay?: TaxDisplay | null,
): Wishlist[] =>
  removeEdgesAndNodes(wishlists).map((wishlist) =>
    wishlistTransformer(wishlist, t, formatter, undefined, taxDisplay),
  );

export const wishlistDetailsTransformer = (
  wishlist: ResultOf<typeof WishlistPaginatedItemsFragment>,
  t: ExistingResultType<typeof getTranslations<'Wishlist'>>,
  pt: ExistingResultType<typeof getTranslations<'Product.ProductDetails'>>,
  formatter: ExistingResultType<typeof getFormatter>,
  taxDisplay?: TaxDisplay | null,
): Wishlist => wishlistTransformer(wishlist, t, formatter, pt, taxDisplay);

export const publicWishlistDetailsTransformer = (
  wishlist: ResultOf<typeof PublicWishlistFragment>,
  t: ExistingResultType<typeof getTranslations<'Wishlist'>>,
  pt: ExistingResultType<typeof getTranslations<'Product.ProductDetails'>>,
  formatter: ExistingResultType<typeof getFormatter>,
  taxDisplay?: TaxDisplay | null,
): Wishlist => wishlistTransformer({ ...wishlist, isPublic: true }, t, formatter, pt, taxDisplay);
