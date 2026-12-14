'use client';

import { useState } from 'react';

import { Link } from '~/components/link';

import { AddToCartCta, CTA_BUTTON_CLASS, type ProductCardAddToCartAction } from './add-to-cart-cta';
import { type RequiredOption } from './options';
import { SwatchRow } from './swatch-row';
import { useCardVariant } from './variant-context';

// The swatch choice on a card: the variant context's when the card has variant data, else the
// picker's own; the default (or first) swatch to begin with.
function useSwatchChoice(option: RequiredOption) {
  const swatches = option.swatches ?? [];
  const state = useCardVariant();
  const [local, setLocal] = useState(
    () => swatches.find((swatch) => swatch.isDefault)?.id ?? swatches[0]?.id,
  );
  const selected = state?.selected != null ? Number(state.selected) : local;
  const select = (valueId: number) => (state ? state.select(valueId) : setLocal(valueId));

  return { state, selected, select };
}

export function SwatchAddToCart({
  id,
  option,
  action,
}: {
  id: string;
  option: RequiredOption;
  action: ProductCardAddToCartAction;
}) {
  const { state, selected, select } = useSwatchChoice(option);
  // Add waits until the card shows the chosen variant, and stays off for one that can't be bought.
  const blocked = state != null && (state.pending || state.variant?.purchasable === false);

  return (
    <div className="flex flex-col gap-2.5">
      <SwatchRow onSelect={select} option={option} selected={selected} />
      <AddToCartCta
        action={action}
        disabled={blocked}
        id={id}
        selectedOption={selected != null ? `${option.id}:${selected}` : undefined}
      />
    </div>
  );
}

// Colours on a card whose product needs other choices too (size and colour): a pick swaps the
// photo, and "Choose options" opens the product page with that colour already chosen.
export function SwatchViewOptions({
  href,
  label,
  option,
}: {
  href: string;
  label: string;
  option: RequiredOption;
}) {
  const { selected, select } = useSwatchChoice(option);
  const url = new URL(href, 'https://x.invalid');

  if (selected != null) url.searchParams.set(String(option.id), String(selected));

  return (
    <div className="flex flex-col gap-2.5">
      <SwatchRow onSelect={select} option={option} selected={selected} />
      <Link className={CTA_BUTTON_CLASS} href={`${url.pathname}${url.search}${url.hash}`}>
        <span className="@[14rem]:hidden">Choose options</span>
        <span className="hidden @[14rem]:inline">{label}</span>
      </Link>
    </div>
  );
}
