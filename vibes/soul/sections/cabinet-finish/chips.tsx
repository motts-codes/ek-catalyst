'use client';

import { clsx } from 'clsx';

import { Link } from '~/components/link';

import { type CollectionFinish, useCollectionFinish } from './context';
import { FinishDot, FinishGrid } from './swatches';

// Chips (swatch + name) read best up to about a dozen colours; past that the header shows the
// swatch grid with the name on hover (Tribeca A: 30, Tribeca Shaker: 52).
const GRID_FROM = 13;

const CHIP_CLASS =
  'inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1';
const ACTIVE_CLASS =
  'border-[var(--button-primary-background,#d90716)] font-semibold text-foreground';
const REST_CLASS =
  'border-contrast-100 text-contrast-500 hover:border-contrast-300 hover:text-foreground';

// The header's "Choose a finish" chips on a multi-colour collection whose products keep colour
// as an option (Euro Max / Euro Value): buttons that set the page's one finish, so every card
// follows without a navigation. Outside the page provider (never expected) they degrade to the
// ?finish= links the per-finish (Prism) collections use.
export function FinishChips({
  finishes,
}: {
  /** Each finish with its ?finish= link, used only in the no-provider fallback. */
  finishes: Array<CollectionFinish & { href?: string }>;
}) {
  const state = useCollectionFinish();

  if (state != null && finishes.length >= GRID_FROM) {
    return (
      <div>
        <FinishGrid finishes={finishes} onSelect={state.select} selected={state.selected} />
        <p aria-live="polite" className="sr-only">
          Every cabinet below is shown and priced in {state.current?.label ?? state.selected}.
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--button-primary-background,#d90716)]">
        Choose a finish
      </p>
      <div className="flex flex-wrap gap-2">
        {finishes.map((finish) => {
          const active = finish.name === state?.selected;

          if (state == null) {
            return (
              <Link
                className={clsx(CHIP_CLASS, REST_CLASS)}
                href={finish.href ?? '#'}
                key={finish.name}
              >
                <FinishDot className="size-5" finish={finish} />
                {finish.label ?? finish.name}
              </Link>
            );
          }

          return (
            <button
              aria-pressed={active}
              className={clsx(CHIP_CLASS, active ? ACTIVE_CLASS : REST_CLASS)}
              key={finish.name}
              onClick={() => state.select(finish.name)}
              type="button"
            >
              <FinishDot className="size-5" finish={finish} />
              {finish.label ?? finish.name}
              {active && <span className="sr-only"> (selected)</span>}
            </button>
          );
        })}
      </div>
      {state != null && (
        // Screen readers hear the pick; sighted shoppers see it on every card's price line.
        <p aria-live="polite" className="sr-only">
          Every cabinet below is shown and priced in {state.current?.label ?? state.selected}.
        </p>
      )}
    </div>
  );
}
