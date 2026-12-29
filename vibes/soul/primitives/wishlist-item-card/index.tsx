import {
  Product,
  ProductCard,
  type ProductCardAddToCartAction,
  ProductCardProps,
  ProductCardSkeleton,
} from '@/vibes/soul/primitives/product-card';

import { RemoveWishlistItemAction, RemoveWishlistItemButton } from './remove-wishlist-item';

export interface WishlistItem {
  itemId: string;
  productId: string;
  variantId?: string;
  product: Product;
}

interface WishlistItemCardProps extends Omit<ProductCardProps, 'product' | 'showCompare'> {
  wishlistId: string;
  item: WishlistItem;
  action: ProductCardAddToCartAction;
  removeAction?: RemoveWishlistItemAction;
  removeButtonTitle?: string;
}

// A saved product is the regular listing card (swatches, badges, hover photo, its own add-to-cart
// or "Choose colour" link), with the wish list's remove button on the corner.
export const WishlistItemCard = ({
  wishlistId,
  item: { itemId, product },
  action,
  removeAction,
  removeButtonTitle,
  ...props
}: WishlistItemCardProps) => {
  return (
    <div className="relative" key={product.id}>
      <ProductCard
        addToCartAction={action}
        aspectRatio="1:1"
        product={product}
        showCompare={false}
        {...props}
      />
      {removeAction && (
        <div className="absolute -right-1.5 -top-1.5 z-20 rounded-full shadow-sm transition-shadow hover:shadow-md">
          <RemoveWishlistItemButton
            action={removeAction}
            itemId={itemId}
            removeButtonTitle={removeButtonTitle}
            wishlistId={wishlistId}
          />
        </div>
      )}
    </div>
  );
};

export function WishlistItemSkeleton() {
  return <ProductCardSkeleton aspectRatio="1:1" />;
}
