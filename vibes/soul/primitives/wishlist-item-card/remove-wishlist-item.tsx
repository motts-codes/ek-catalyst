'use client';

import { SubmissionResult } from '@conform-to/react';
import { clsx } from 'clsx';
import { Loader2, XIcon } from 'lucide-react';
import { useActionState, useEffect, useTransition } from 'react';

import { slideFill } from '@/vibes/soul/lib/slide-fill';
import { toast } from '@/vibes/soul/primitives/toaster';

type Action<State, Payload> = (state: Awaited<State>, payload: Payload) => State | Promise<State>;

interface RemoveWishlistItemState {
  lastResult: SubmissionResult | null;
  errorMessage?: string;
}

export type RemoveWishlistItemAction = Action<RemoveWishlistItemState, FormData>;

interface Props {
  wishlistId: string;
  itemId: string;
  action: RemoveWishlistItemAction;
  removeButtonTitle?: string;
}

export const RemoveWishlistItemButton = ({
  wishlistId,
  itemId,
  action,
  removeButtonTitle = 'Remove product from wishlist',
}: Props) => {
  const [isPending, startTransition] = useTransition();
  const [state, formAction] = useActionState(action, {
    lastResult: null,
  });

  useEffect(() => {
    if (state.lastResult?.status === 'error' && Boolean(state.errorMessage)) {
      toast.error(state.errorMessage);
    }
  }, [state]);

  return (
    <form action={(formData) => startTransition(() => formAction(formData))}>
      <input name="wishlistId" type="hidden" value={wishlistId} />
      <input name="wishlistItemId" type="hidden" value={itemId} />
      {/* A small 28px circle in the site red (the Button primitive's smallest circle is 40px),
          with the house slide-in hover fill. */}
      <button
        aria-busy={isPending}
        aria-label={removeButtonTitle}
        className={clsx(
          slideFill,
          'flex h-7 w-7 items-center justify-center rounded-full bg-[var(--button-primary-background,#d90716)] text-white after:rounded-full after:bg-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 disabled:pointer-events-none',
        )}
        disabled={isPending}
        title={removeButtonTitle}
        type="submit"
      >
        {isPending ? (
          <Loader2 className="animate-spin" size={14} />
        ) : (
          <XIcon size={14} strokeWidth={2.5} />
        )}
      </button>
    </form>
  );
};
