import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { getFormatter, getTranslations } from 'next-intl/server';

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

// The colour the customer saved: the "Color"-type option value the saved variant is composed
// with, so the card opens on that swatch instead of the listing default.
function savedColorFor(item: {
  variantEntityId?: number | null;
  product: ResultOf<typeof WishlistItemProductFragment>;
}): string | undefined {
  if (item.variantEntityId == null) return undefined;

  const variant = removeEdgesAndNodes(item.product.variants).find(
    (candidate) => candidate.entityId === item.variantEntityId,
  );

  if (!variant) return undefined;

  const valueIds = new Set(
    removeEdgesAndNodes(variant.options).flatMap((option) =>
      removeEdgesAndNodes(option.values).map((value) => value.entityId),
    ),
  );

  return removeEdgesAndNodes(item.product.productOptions)
    .filter((option) => /colou?r/i.test(option.displayName) && 'values' in option)
    .flatMap((option) => ('values' in option ? removeEdgesAndNodes(option.values) : []))
    .find((value) => valueIds.has(value.entityId))?.label;
}

function wishlistItemsTransformer(
  wishlistItems: ResultOf<typeof WishlistFragment | typeof WishlistPaginatedItemsFragment>['items'],
  formatter: ExistingResultType<typeof getFormatter>,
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
      product: singleProductCardTransformer(
        item.product,
        formatter,
        undefined,
        undefined,
        taxDisplay,
        savedColorFor(item),
      ),
    }));
}

function wishlistTransformer(
  wishlist: ResultOf<typeof WishlistFragment | typeof WishlistPaginatedItemsFragment>,
  t: ExistingResultType<typeof getTranslations<'Wishlist'>>,
  formatter: ExistingResultType<typeof getFormatter>,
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
    items: wishlistItemsTransformer(wishlist.items, formatter, taxDisplay),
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
    wishlistTransformer(wishlist, t, formatter, taxDisplay),
  );

export const wishlistDetailsTransformer = (
  wishlist: ResultOf<typeof WishlistPaginatedItemsFragment>,
  t: ExistingResultType<typeof getTranslations<'Wishlist'>>,
  formatter: ExistingResultType<typeof getFormatter>,
  taxDisplay?: TaxDisplay | null,
): Wishlist => wishlistTransformer(wishlist, t, formatter, taxDisplay);

export const publicWishlistDetailsTransformer = (
  wishlist: ResultOf<typeof PublicWishlistFragment>,
  t: ExistingResultType<typeof getTranslations<'Wishlist'>>,
  formatter: ExistingResultType<typeof getFormatter>,
  taxDisplay?: TaxDisplay | null,
): Wishlist => wishlistTransformer({ ...wishlist, isPublic: true }, t, formatter, taxDisplay);
