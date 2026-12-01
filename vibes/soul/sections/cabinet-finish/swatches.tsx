'use client';

import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import { useState } from 'react';

import { finishFamily } from '~/lib/cabinets/finish-label';

import { type CollectionFinish } from './context';

// Swatches are round dots in the chips, on the card and in the card popover (Arun, 1 Dec 2026:
// keep the dots). The header's big swatch grid alone uses rounded squares (a fifth of the size),
// because a 44px square shows the corners of a woodgrain scan where the grain reads; its picker
// button takes a touch more radius so the two curves nest.
const SQUARE_RADIUS = 'rounded-[20%]';
const SQUARE_PICKER_RADIUS = 'rounded-[26%]';

// A finish as a swatch: its image, else its hex. A hairline inside keeps pale finishes (Carte
// Blanche, white) visible on a white card; dark ones carry their own weight.
export function FinishDot({
  finish,
  className,
  shape = 'round',
}: {
  finish: Pick<CollectionFinish, 'name' | 'hex' | 'image'>;
  className?: string;
  shape?: 'round' | 'square';
}) {
  return (
    <span
      aria-hidden
      className={clsx(
        'inline-block shrink-0 bg-center bg-no-repeat ring-1 ring-inset ring-black/15',
        shape === 'square' ? SQUARE_RADIUS : 'rounded-full',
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
                  'relative size-8 shrink-0 border p-[2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
                  'rounded-full',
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

// The header's finish picker for a line with more colours than chips can hold (Tribeca A: 30,
// Tribeca Shaker: 52): swatches only, 44px rounded squares that wrap, the name of the hovered
// (or focused) one on the heading line, the selected one's when nothing is hovered. Lines made
// of Egger decors split into woodgrains and solids by the decor code; others are one run.
export function FinishGrid({
  finishes,
  selected,
  onSelect,
}: {
  finishes: CollectionFinish[];
  selected: string;
  onSelect: (name: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const namedKey = hovered ?? selected;
  const named = finishes.find((f) => f.name === namedKey);
  const groups = groupFinishes(finishes);
  // Squares only where the swatches are material scans (Tribeca A's Egger decors): a square shows
  // the grain's corners. A line of flat hex colours (Tribeca Shaker) keeps the round dots used
  // everywhere else.
  const square = finishes.every((f) => Boolean(f.image));

  return (
    <div>
      <p className="mb-2 flex flex-wrap items-baseline gap-x-2 text-xs font-semibold uppercase tracking-wide text-[var(--button-primary-background,#d90716)]">
        Choose a finish
        <span aria-live="polite" className="normal-case tracking-normal text-foreground">
          <span aria-hidden>· </span>
          {named?.label ?? named?.name}
          {namedKey === selected && <span className="sr-only"> (selected)</span>}
        </span>
      </p>
      <div className="flex flex-col gap-3" onMouseLeave={() => setHovered(null)}>
        {groups.map((group) => (
          <div key={group.label ?? 'all'}>
            {group.label != null && (
              <p className="mb-1.5 text-[11px] font-medium text-contrast-500">
                {group.label} <span className="text-contrast-400">{group.finishes.length}</span>
              </p>
            )}
            <div
              aria-label={group.label ?? 'Finish'}
              className="flex flex-wrap gap-1.5"
              role="radiogroup"
            >
              {group.finishes.map((finish) => {
                const active = finish.name === selected;
                const label = finish.label ?? finish.name;

                return (
                  <button
                    aria-checked={active}
                    aria-label={label}
                    className={clsx(
                      'relative size-11 shrink-0 border p-[2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
                      square ? SQUARE_PICKER_RADIUS : 'rounded-full',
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
                    title={label}
                    type="button"
                  >
                    <FinishDot
                      className="size-full"
                      finish={finish}
                      shape={square ? 'square' : 'round'}
                    />
                    {active && (
                      <Check
                        aria-hidden
                        className={clsx(
                          'absolute inset-0 m-auto drop-shadow-[0_0_1px_rgb(0_0_0/0.6)]',
                          isDark(finish.hex) ? 'text-white' : 'text-foreground',
                        )}
                        size={16}
                        strokeWidth={3}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Woodgrains first, then solids, when every finish is an Egger decor; otherwise one unlabelled run.
function groupFinishes(
  finishes: CollectionFinish[],
): Array<{ label: string | null; finishes: CollectionFinish[] }> {
  const families = finishes.map((f) => finishFamily(f.name));

  if (families.some((family) => family == null)) return [{ label: null, finishes }];

  const woodgrains = finishes.filter((_, i) => families[i] === 'woodgrain');
  const solids = finishes.filter((_, i) => families[i] === 'solid');

  if (woodgrains.length === 0 || solids.length === 0) return [{ label: null, finishes }];

  return [
    { label: 'Woodgrains', finishes: woodgrains },
    { label: 'Solid colors', finishes: solids },
  ];
}

// Dark enough that a black tick would vanish on it: relative luminance of #rrggbb under 0.4.
function isDark(hex: string | undefined): boolean {
  const digits = /^#([0-9a-f]{6})$/i.exec(hex ?? '')?.[1];

  if (digits == null) return false;

  const channel = (at: number) => parseInt(digits.slice(at, at + 2), 16) / 255;

  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4) < 0.4;
}
