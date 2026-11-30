'use client';

import * as Popover from '@radix-ui/react-popover';
import { clsx } from 'clsx';
import { ChevronDown, X } from 'lucide-react';
import { useState } from 'react';

import { slideFill } from '@/vibes/soul/lib/slide-fill';
import {
  matchFinishValue,
  useCollectionFinish,
} from '@/vibes/soul/sections/cabinet-finish/context';
import { FinishDot, FinishGrid } from '@/vibes/soul/sections/cabinet-finish/swatches';
import { Link } from '~/components/link';

import { AddToCartCta, CTA_BUTTON_CLASS, type ProductCardAddToCartAction } from './add-to-cart-cta';
import { type RequiredOption } from './options';
import { SwatchAddToCart } from './options-cta';
import { useCardVariant } from './variant-context';

const SMALL_SWATCH_LIMIT = 6;

// The finish pill at the foot of a card on a multi-colour collection page: a dot in the page's
// chosen colour and its name, so each card says which colour it is priced in. It opens the same
// finish grid as the header; a pick there changes every card on the page (the choice is one per
// kitchen, not per cabinet). Nothing outside a collection page provider.
export function FinishPill({ option }: { option: RequiredOption }) {
  const state = useCollectionFinish();
  const [open, setOpen] = useState(false);

  if (state?.current == null) return null;

  const { current } = state;
  // A product missing the page's colour (rare: a one-off SKU) says so instead of pretending.
  const offered = matchFinishValue(option.swatches, current.name) != null;

  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
      <Popover.Trigger
        aria-label={`Finish: ${current.name}. Change the finish for every cabinet on this page`}
        className={clsx(
          slideFill,
          'inline-flex max-w-full items-center gap-1.5 rounded-full border border-contrast-200 bg-white py-0.5 pl-0.5 pr-2 text-[11px] font-semibold text-contrast-500 after:rounded-full after:bg-foreground hover:border-foreground hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
          !offered && 'line-through decoration-contrast-300',
        )}
        title={offered ? current.name : `${current.name} is not offered for this cabinet`}
        type="button"
      >
        <FinishDot className="size-4" finish={current} />
        <span className="hidden min-w-0 truncate @[14rem]:inline">{current.name}</span>
        <ChevronDown aria-hidden size={12} strokeWidth={2.5} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          className="z-30 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-contrast-100 bg-white p-3 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          collisionPadding={16}
          sideOffset={8}
        >
          <div className="mb-2 flex items-start justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--button-primary-background,#d90716)]">
              Finish for all cabinets on this page
            </p>
            <Popover.Close
              aria-label="Close"
              className="-mr-1 -mt-1 rounded-full p-1 text-contrast-400 hover:text-foreground"
            >
              <X size={14} />
            </Popover.Close>
          </div>
          <FinishGrid
            finishes={state.finishes}
            label="Finish"
            onSelect={(name) => {
              state.select(name);
              setOpen(false);
            }}
            selected={state.selected}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

// The CTA for a product whose one required option is a colour swatch. On a collection page with
// a page-level finish: "Add to Cart" for that finish's variant (the pill below names it), or a
// link to the product page when this cabinet is not offered in it. Elsewhere: swatches on the
// card for a small set, else "Choose color" to the product page.
export function FinishAddToCart({
  id,
  option,
  action,
  href,
  label,
}: {
  id: string;
  option: RequiredOption;
  action: ProductCardAddToCartAction;
  href: string;
  label: string;
}) {
  const state = useCollectionFinish();
  const variant = useCardVariant();

  if (state == null) {
    if ((option.swatches?.length ?? 0) <= SMALL_SWATCH_LIMIT) {
      return <SwatchAddToCart action={action} id={id} option={option} />;
    }

    return <OptionsLink href={href} label={label} />;
  }

  const value = matchFinishValue(option.swatches, state.selected);

  if (value == null) return <OptionsLink href={href} label={label} />;

  // Held while the card is still switching to the finish's variant, or it can't be bought.
  const blocked = variant != null && (variant.pending || variant.variant?.purchasable === false);

  return (
    <AddToCartCta
      action={action}
      disabled={blocked}
      id={id}
      selectedOption={`${option.id}:${value.id}`}
    />
  );
}

function OptionsLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className={CTA_BUTTON_CLASS} href={href}>
      <span className="@[14rem]:hidden">Choose options</span>
      <span className="hidden @[14rem]:inline">{label}</span>
    </Link>
  );
}
