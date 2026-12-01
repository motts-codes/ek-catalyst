'use client';

import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import { useState } from 'react';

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

// The finish picker: a row of colour dots (wrapping), the current one ringed in the brand red
// with a tick. No names on the dots: the name of the hovered (or focused) dot shows on the line
// beneath, the selected one's when nothing is hovered. Used in the card dot's popover.
export function FinishDots({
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
  const [hovered, setHovered] = useState<string | null>(null);
  const named = hovered ?? selected;
  const labelOf = (name: string) => finishes.find((f) => f.name === name)?.label ?? name;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-contrast-500">{label}</p>
      {/* The mouse-leave sits on a plain wrapper: a radiogroup with handlers would need focus. */}
      <div className="contents" onMouseLeave={() => setHovered(null)}>
        <div aria-label={label} className="flex max-w-[15rem] flex-wrap gap-1.5" role="radiogroup">
          {finishes.map((finish) => {
            const active = finish.name === selected;

            return (
              <button
                aria-checked={active}
                aria-label={finish.label ?? finish.name}
                className={clsx(
                  'relative size-8 shrink-0 rounded-full border p-[2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
                  active
                    ? 'border-[var(--button-primary-background,#d90716)]'
                    : 'border-transparent hover:border-contrast-300',
                )}
                key={finish.name}
                onBlur={() => setHovered(null)}
                onClick={() => onSelect(finish.name)}
                onFocus={() => setHovered(finish.name)}
                onMouseEnter={() => setHovered(finish.name)}
                role="radio"
                type="button"
              >
                <FinishDot className="size-full" finish={finish} />
                {active && (
                  <Check
                    aria-hidden
                    className={clsx(
                      'absolute inset-0 m-auto drop-shadow-[0_0_1px_rgb(0_0_0/0.6)]',
                      isDark(finish.hex) ? 'text-white' : 'text-foreground',
                    )}
                    size={14}
                    strokeWidth={3}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <p aria-live="polite" className="min-h-4 text-xs text-contrast-500">
        <span className={clsx(named === selected && 'font-semibold text-foreground')}>
          {labelOf(named)}
        </span>
        {named === selected && <span className="sr-only"> (selected)</span>}
      </p>
    </div>
  );
}

// Dark enough that a black tick would vanish on it: relative luminance of #rrggbb under 0.4.
function isDark(hex: string | undefined): boolean {
  const digits = /^#([0-9a-f]{6})$/i.exec(hex ?? '')?.[1];

  if (digits == null) return false;

  const channel = (at: number) => parseInt(digits.slice(at, at + 2), 16) / 255;

  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4) < 0.4;
}
