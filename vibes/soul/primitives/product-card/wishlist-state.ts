// Server-safe wish-list state for the card heart (the heart itself is a client component).

/** One of the customer's wish lists, with the item id when this product is already on it. */
export interface CardWishlistList {
  id: number;
  name: string;
  itemId?: number;
}

/** Where a product sits for this customer: `itemId` present means it is saved already. */
export interface CardWishlistState {
  wishlistId: number;
  itemId?: number;
  /** The customer's lists (signed in): the heart opens a picker instead of saving outright. */
  lists?: CardWishlistList[];
}

/** Everything the customer has saved, keyed by product id, plus their lists. */
export interface CardSavedItems {
  defaultWishlistId: number;
  /** The first list each product sits on, for the heart's filled state. */
  items: Record<string, CardWishlistState>;
  lists: Array<{ id: number; name: string }>;
  /** Every list each product sits on, with the item id there (what a remove needs). */
  membership: Record<string, Array<{ wishlistId: number; itemId: number }>>;
}

export type ProductCardWishlistAction = (formData: FormData) => Promise<void>;

// The name the action gives the list it creates for a customer who has none yet.
export const DEFAULT_WISHLIST_NAME = 'My wish list';

// A card's heart state from the page's one saved-items lookup. A customer with no list yet gets
// a placeholder (id 0) that the action turns into their first list.
export function cardWishlistState(
  saved: CardSavedItems | null | undefined,
  productId: string,
): CardWishlistState | undefined {
  if (saved == null) return undefined;

  const first = saved.items[productId];
  const inLists = saved.membership[productId] ?? [];
  const lists = saved.lists.length > 0 ? saved.lists : [{ id: 0, name: DEFAULT_WISHLIST_NAME }];

  return {
    wishlistId: first?.wishlistId ?? saved.defaultWishlistId,
    itemId: first?.itemId,
    lists: lists.map((list) => ({
      ...list,
      itemId: inLists.find((member) => member.wishlistId === list.id)?.itemId,
    })),
  };
}
