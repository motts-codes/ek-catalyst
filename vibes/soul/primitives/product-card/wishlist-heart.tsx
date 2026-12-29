'use client';

import { clsx } from 'clsx';
import { CheckIcon, PlusIcon, XIcon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useOptimistic, useState } from 'react';

import { Input } from '@/vibes/soul/form/input';
import { Button } from '@/vibes/soul/primitives/button';
import { DropdownMenu, type DropdownMenuItem } from '@/vibes/soul/primitives/dropdown-menu';
import { Heart } from '@/vibes/soul/primitives/favorite/heart';
import { Modal } from '@/vibes/soul/primitives/modal';
import { usePathname } from '~/i18n/routing';

import { type CardWishlistState, type ProductCardWishlistAction } from './wishlist-state';

export type {
  CardSavedItems,
  CardWishlistList,
  CardWishlistState,
  ProductCardWishlistAction,
} from './wishlist-state';

interface Props {
  productId: number;
  action: ProductCardWishlistAction;
  /** Undefined for guests (the action then sends them to sign in) or when nothing is saved yet. */
  wishlist?: CardWishlistState;
  className?: string;
  saveLabel?: string;
  savedLabel?: string;
  newListLabel?: string;
  newListTitle?: string;
  nameLabel?: string;
  cancelLabel?: string;
  createLabel?: string;
}

// What the heart shows the moment a pick is made, before the server answers.
function optimisticShown(formData: FormData, saved: boolean): boolean {
  const menuItem = formData.get('menuItem');

  if (typeof menuItem === 'string') return menuItem.includes('"action":"add"');

  return !saved;
}

// The heart on the card image. Hidden until the card is hovered on a mouse device, always shown
// on touch screens (no hover there) and whenever the product is saved. Signed in, it opens a
// picker of the customer's lists (tick = already on it, click again removes) plus "Add to new
// wish list", as on the product page (QA BUG-055, 29 Dec 2026). Signed out, it posts a plain form
// so the action can send the visitor to sign in and back.
export function WishlistHeart({
  productId,
  action,
  wishlist,
  className,
  saveLabel = 'Save to wish list',
  savedLabel = 'Saved to wish list',
  newListLabel = 'Add to new wish list',
  newListTitle = 'Create a new wish list',
  nameLabel = 'Name',
  cancelLabel = 'Cancel',
  createLabel = 'Create',
}: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const saved = wishlist?.itemId != null;
  const [shown, setShown] = useOptimistic(saved);
  const [newListOpen, setNewListOpen] = useState(false);
  const redirectTo = searchParams.size > 0 ? `${pathname}?${searchParams.toString()}` : pathname;
  const label = shown ? savedLabel : saveLabel;
  const lists = wishlist?.lists;
  const formId = `card-wishlist-${productId}`;

  const heart = (
    <button
      aria-label={label}
      aria-pressed={shown}
      className={clsx(
        'flex size-[26px] items-center justify-center rounded-full border bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--favorite-focus,hsl(var(--primary)))]',
        // Saved: pale red ring, red heart. Not saved: grey ring, black heart. Both flat (the drop
        // shadow went, Arun 4 Dec 2026), both turning red on hover.
        shown
          ? 'border-[var(--favorite-on-border,#fcb6bb)] text-[var(--favorite-on-icon,var(--button-primary-background,#d90716))]'
          : 'border-contrast-100 text-foreground hover:border-[var(--favorite-on-border,#fcb6bb)] hover:text-[var(--favorite-on-icon,var(--button-primary-background,#d90716))]',
      )}
      type={lists == null ? 'submit' : 'button'}
    >
      {/* The shared heart is drawn at 20px; 0.7 brings it down with the smaller button. */}
      <span className="flex origin-center scale-[0.7]">
        <Heart filled={shown} title={label} />
      </span>
    </button>
  );

  const pickerItems: Array<DropdownMenuItem | 'separator'> = [
    {
      label: (
        <div className="flex items-center gap-2">
          <PlusIcon size={18} />
          <span>{newListLabel}</span>
        </div>
      ),
      action: () => setNewListOpen(true),
    },
    'separator',
    ...(lists ?? []).map((list) => ({
      label: (
        <button
          className="group block w-full text-left"
          form={formId}
          name="menuItem"
          type="submit"
          value={JSON.stringify({
            wishlistId: list.id,
            itemId: list.itemId,
            action: list.itemId == null ? 'add' : 'remove',
          })}
        >
          <span className="flex items-center gap-3">
            <span
              className={clsx(
                'flex-1 overflow-hidden text-ellipsis',
                list.itemId != null && 'font-bold',
              )}
            >
              {list.name}
            </span>
            {list.itemId != null && (
              <span>
                <CheckIcon className="group-hover:hidden" size={16} />
                <XIcon className="hidden group-hover:block" size={16} />
              </span>
            )}
          </span>
        </button>
      ),
    })),
  ];

  return (
    <>
      <form
        action={async (formData) => {
          setShown(optimisticShown(formData, saved));
          await action(formData);
        }}
        className={clsx(
          'absolute z-10 transition-opacity duration-300',
          shown
            ? 'opacity-100'
            : 'opacity-0 focus-within:opacity-100 group-hover:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100',
          className,
        )}
        id={formId}
      >
        <input name="productId" type="hidden" value={productId} />
        <input name="redirectTo" type="hidden" value={redirectTo} />
        {lists == null && (
          <>
            <input name="intent" type="hidden" value={saved ? 'remove' : 'add'} />
            <input name="wishlistId" type="hidden" value={wishlist?.wishlistId ?? 0} />
            {wishlist?.itemId != null && (
              <input name="itemId" type="hidden" value={wishlist.itemId} />
            )}
          </>
        )}
        {lists == null ? (
          heart
        ) : (
          <DropdownMenu align="end" className="text-nowrap" items={pickerItems}>
            <div>{heart}</div>
          </DropdownMenu>
        )}
      </form>
      {lists != null && (
        <Modal
          className="min-w-64 @lg:min-w-96"
          isOpen={newListOpen}
          setOpen={setNewListOpen}
          title={newListTitle}
        >
          <form
            action={async (formData) => {
              setNewListOpen(false);
              setShown(true);
              await action(formData);
            }}
          >
            <input name="productId" type="hidden" value={productId} />
            <input name="redirectTo" type="hidden" value={redirectTo} />
            <Input label={nameLabel} name="wishlistName" required />
            <div className="mt-5 flex justify-end gap-2">
              <Button
                onClick={() => setNewListOpen(false)}
                size="small"
                type="button"
                variant="tertiary"
              >
                {cancelLabel}
              </Button>
              <Button size="small" type="submit">
                {createLabel}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
