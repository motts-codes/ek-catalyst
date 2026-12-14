'use client';

import { clsx } from 'clsx';

import { type RequiredOption } from './options';

// A card's colour swatches in one row that scrolls sideways when there are more than fit, the
// chosen colour's name after it. Shared by the add-to-cart picker and the "Choose options" card.
export function SwatchRow({
  option,
  selected,
  onSelect,
}: {
  option: RequiredOption;
  selected: number | undefined;
  onSelect: (valueId: number) => void;
}) {
  const swatches = option.swatches ?? [];
  const current = swatches.find((swatch) => swatch.id === selected);

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div
        aria-label={option.name}
        className="flex min-w-0 snap-x items-center gap-0.5 overflow-x-auto py-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="radiogroup"
      >
        {swatches.map((swatch) => {
          const isSelected = swatch.id === selected;

          return (
            <button
              aria-checked={isSelected}
              aria-label={swatch.label}
              className={clsx(
                'size-6 shrink-0 snap-start rounded-full border p-[2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
                // ~2px of white between the colour dot and the ring: red when selected,
                // invisible otherwise (a faint hover hint). The dot carries its own hairline so
                // pale swatches (white) still read as dots.
                isSelected
                  ? 'border-[var(--button-primary-background,#d90716)]'
                  : 'border-transparent hover:border-contrast-300',
              )}
              key={swatch.id}
              onClick={() => onSelect(swatch.id)}
              role="radio"
              title={swatch.label}
              type="button"
            >
              <span
                className="block size-full rounded-full ring-1 ring-inset ring-black/10"
                style={
                  swatch.image
                    ? { backgroundImage: `url(${swatch.image})`, backgroundSize: 'cover' }
                    : { backgroundColor: swatch.color ?? '#ccc' }
                }
              />
            </button>
          );
        })}
      </div>
      {current != null && (
        // The chosen colour's name on its own line, so the row keeps its full width for dots.
        <span className="truncate text-xs text-contrast-500">{current.label}</span>
      )}
    </div>
  );
}
