'use client';

import * as Popover from '@radix-ui/react-popover';
import { clsx } from 'clsx';
import { useState } from 'react';

import {
  matchFinishValue,
  useCollectionFinish,
} from '@/vibes/soul/sections/cabinet-finish/context';
import { FinishDot, FinishDots } from '@/vibes/soul/sections/cabinet-finish/swatches';
import { Link } from '~/components/link';

import { AddToCartCta, CTA_BUTTON_CLASS, type ProductCardAddToCartAction } from './add-to-cart-cta';
import { type RequiredOption } from './options';
import { SwatchAddToCart } from './options-cta';
import { useCardVariant } from './variant-context';

const SMALL_SWATCH_LIMIT = 6;

// The finish dot at the foot of a card on a multi-colour collection page: a plain dot in the
// page's chosen colour (the name is its tooltip and label; the header line spells it out), so each
// card says which colour it is priced in without adding text. It opens a grid of colour dots;
// a pick there changes every card on the page (the choice is one per kitchen, not per cabinet).
// Nothing outside a collection page provider.
export function FinishPill({ option }: { option: RequiredOption }) {
  const state = useCollectionFinish();
  const [open, setOpen] = useState(false);

  if (state?.current == null) return null;

  const { current } = state;
  const label = current.label ?? current.name;
  // A product missing the page's colour (rare: a one-off SKU) says so instead of pretending.
  const offered = matchFinishValue(option.swatches, current.name) != null;

  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
      <Popover.Trigger
        aria-label={`Finish: ${label}. Change the finish for every cabinet on this page`}
        className={clsx(
          'inline-flex shrink-0 rounded-[30%] border p-[2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
          // Resting: a quiet grey ring around the dot; hovered or open: the brand-red ring.
          open
            ? 'border-[var(--button-primary-background,#d90716)]'
            : 'border-contrast-200 hover:border-[var(--button-primary-background,#d90716)]',
          !offered && 'opacity-40',
        )}
        title={offered ? label : `${label} is not offered for this cabinet`}
        type="button"
      >
        <FinishDot className="size-5" finish={current} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          className="z-30 w-max max-w-[calc(100vw-2rem)] rounded-2xl border border-contrast-100 bg-white p-3 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          collisionPadding={16}
          sideOffset={8}
        >
          <FinishDots
            finishes={state.finishes}
            label="Finish for all cabinets on this page"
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
