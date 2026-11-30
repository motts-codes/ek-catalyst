'use client';

import { clsx } from 'clsx';
import { Check } from 'lucide-react';

import { type CollectionFinish } from './context';

// A finish as a colour dot: its swatch image, else its hex. A hairline inside the dot keeps pale
// finishes (Carte Blanche, white) visible on a white card; dark ones carry their own weight.
export function FinishDot({
  finish,
  className,
}: {
  finish: Pick<CollectionFinish, 'name' | 'hex' | 'image'>;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={clsx(
        'inline-block shrink-0 rounded-full bg-center bg-no-repeat ring-1 ring-inset ring-black/15',
        className,
      )}
      style={{
        backgroundColor: finish.hex || '#e5e5e5',
        backgroundImage: finish.image ? `url(${finish.image})` : undefined,
        backgroundSize: 'cover',
      }}
    />
  );
}

// The finish picker's grid: one radio per finish (dot + name), the current one outlined in the
// brand red with a tick. Used in the card pill's popover; the header chips are the same choice.
export function FinishGrid({
  finishes,
  selected,
  onSelect,
  label,
}: {
  finishes: CollectionFinish[];
  selected: string;
  onSelect: (name: string) => void;
  label: string;
}) {
  return (
    <div aria-label={label} className="grid grid-cols-2 gap-1.5" role="radiogroup">
      {finishes.map((finish) => {
        const active = finish.name === selected;

        return (
          <button
            aria-checked={active}
            className={clsx(
              'flex min-w-0 items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
              active
                ? 'border-[var(--button-primary-background,#d90716)] font-semibold text-foreground'
                : 'border-contrast-100 text-contrast-500 hover:border-contrast-300 hover:text-foreground',
            )}
            key={finish.name}
            onClick={() => onSelect(finish.name)}
            role="radio"
            type="button"
          >
            <FinishDot className="size-6" finish={finish} />
            <span className="min-w-0 flex-1 truncate">{finish.name}</span>
            {active && (
              <Check
                aria-hidden
                className="shrink-0 text-[var(--button-primary-background,#d90716)]"
                size={14}
                strokeWidth={2.5}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
