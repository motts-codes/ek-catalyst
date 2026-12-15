import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { clsx } from 'clsx';
import { X } from 'lucide-react';
import * as React from 'react';

import { FieldError } from '@/vibes/soul/form/field-error';
import { Label } from '@/vibes/soul/form/label';
import { Image } from '~/components/image';

type SwatchOption =
  | {
      type: 'color';
      value: string;
      label: string;
      color: string;
      disabled?: boolean;
    }
  | {
      type: 'image';
      value: string;
      label: string;
      image: { src: string; alt: string };
      disabled?: boolean;
    };

/**
 * This component supports various CSS variables for theming. Here's a comprehensive list, along
 * with their default values:
 *
 * ```css
 *  :root {
 *    --swatch-radio-group-focus: hsl(var(--primary));
 *    --swatch-radio-group-light-icon: hsl(var(--foreground));
 *    --swatch-radio-group-light-unchecked-border: transparent;
 *    --swatch-radio-group-light-unchecked-border-hover: hsl(var(--contrast-200));
 *    --swatch-radio-group-light-disabled-border: transparent;
 *    --swatch-radio-group-light-border-error: hsl(var(--error));
 *    --swatch-radio-group-light-checked-border: hsl(var(--foreground));
 *    --swatch-radio-group-light-option-border: hsl(var(--foreground) / 10%);
 *    --swatch-radio-group-dark-icon: hsl(var(--background));
 *    --swatch-radio-group-dark-unchecked-border: transparent;
 *    --swatch-radio-group-dark-unchecked-border-hover: hsl(var(--contrast-400));
 *    --swatch-radio-group-dark-disabled-border: transparent;
 *    --swatch-radio-group-dark-border-error: hsl(var(--error));
 *    --swatch-radio-group-dark-checked-border: hsl(var(--background));
 *    --swatch-radio-group-dark-option-border: hsl(var(--background) / 10%);
 *  }
 * ```
 */
// Width of the hover card in px (w-36); the clamp that keeps it inside the chip row needs it.
const HOVER_CARD_WIDTH = 144;

export const SwatchRadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> & {
    label?: string;
    options: SwatchOption[];
    errors?: string[];
    colorScheme?: 'light' | 'dark';
    onOptionMouseEnter?: (value: string) => void;
    preview?: boolean;
  }
>(
  (
    {
      label,
      options,
      errors,
      className,
      colorScheme = 'light',
      onOptionMouseEnter,
      preview = false,
      required,
      ...rest
    },
    ref,
  ) => {
    const id = React.useId();

    // Show the swatch's name next to the label (e.g. "FINISH: Bisque"): the hovered or focused
    // swatch's while the shopper is looking, else the selected one's. On a 52-colour cabinet a
    // name you can only learn by clicking (which changes the variant) is no help. The group is
    // controlled, so the current value arrives via `rest.value` (falls back to defaultValue).
    const [hovered, setHovered] = React.useState<string | null>(null);
    // Where the hover card sits: measured from the hovered chip, clamped to the chip row so it
    // never pokes past the column edge on narrow windows.
    const [cardLeft, setCardLeft] = React.useState(0);
    const [cardTop, setCardTop] = React.useState(0);
    const showCardAt = (chip: HTMLElement) => {
      const row = chip.offsetParent;
      const rowWidth = row instanceof HTMLElement ? row.clientWidth : HOVER_CARD_WIDTH;
      const centred = chip.offsetLeft + chip.offsetWidth / 2 - HOVER_CARD_WIDTH / 2;

      setCardLeft(Math.max(0, Math.min(centred, rowWidth - HOVER_CARD_WIDTH)));
      setCardTop(chip.offsetTop);
    };
    const selectedValue = rest.value ?? rest.defaultValue;
    const shownValue = hovered ?? selectedValue;
    const shownOption = options.find((o) => o.value === shownValue);
    const shownLabel = shownOption?.label;
    const previewing = hovered != null && hovered !== selectedValue;

    // With `preview`, swatches are also shown large: chips are too small to read a texture
    // (wood grains, Egger laminates) or judge a colour. On pointer devices one hover card
    // (swatch + name) floats above the hovered or focused chip; touch devices have no hover,
    // so they get the selected one in a tile beside the chips instead. BigCommerce keeps
    // swatch images at 150 px, so that is the ceiling.
    const hoveredOption = preview ? options.find((o) => o.value === hovered) : undefined;

    return (
      <div className={clsx('space-y-2', className)}>
        {label !== undefined && label !== '' && (
          <Label colorScheme={colorScheme} id={id} required={required}>
            {label}
            {shownLabel != null && shownLabel !== '' && (
              <span
                aria-live="polite"
                className={clsx(
                  'ml-1.5 font-normal',
                  previewing ? 'text-foreground' : 'text-contrast-400',
                )}
              >
                {shownLabel}
              </span>
            )}
          </Label>
        )}
        <div className={clsx(preview && 'flex items-start gap-3')}>
          {preview && <FinishTile colorScheme={colorScheme} option={shownOption} />}
          <RadioGroupPrimitive.Root
            {...rest}
            aria-labelledby={id}
            className="relative flex min-w-0 flex-1 flex-wrap gap-1"
            onMouseLeave={() => setHovered(null)}
            ref={ref}
            required={required}
          >
            {options.map((option) => (
              <RadioGroupPrimitive.Item
                aria-label={option.label}
                className={clsx(
                  'group relative box-content h-8 w-8 rounded-full border p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--swatch-radio-group-focus,hsl(var(--primary)))] data-[disabled]:pointer-events-none [&:disabled>.disabled-icon]:grid',
                  {
                    light:
                      'hover:border-[var(--swatch-radio-group-light-unchecked-border-hover,hsl(var(--contrast-200)))] data-[state=checked]:border-[var(--swatch-radio-group-light-checked-border,hsl(var(--foreground)))]',
                    dark: 'hover:border-[var(--swatch-radio-group-dark-unchecked-border-hover,hsl(var(--contrast-400)))] data-[state=checked]:border-[var(--swatch-radio-group-dark-checked-border,hsl(var(--background)))]',
                  }[colorScheme],
                  {
                    light:
                      errors && errors.length > 0
                        ? 'border-[var(--swatch-radio-group-light-border-error,hsl(var(--error)))] disabled:border-[var(--swatch-radio-group-light-disabled-border,transparent)]'
                        : 'border-[var(--swatch-radio-group-light-unchecked-border,transparent)]',
                    dark:
                      errors && errors.length > 0
                        ? 'border-[var(--swatch-radio-group-dark-border-error,hsl(var(--error)))] disabled:border-[var(--swatch-radio-group-dark-disabled-border,transparent)]'
                        : 'border-[var(--swatch-radio-group-dark-unchecked-border,transparent)]',
                  }[colorScheme],
                )}
                disabled={option.disabled}
                key={option.value}
                onBlur={() => setHovered(null)}
                onFocus={(event) => {
                  showCardAt(event.currentTarget);
                  setHovered(option.value);
                }}
                onMouseEnter={(event) => {
                  showCardAt(event.currentTarget);
                  setHovered(option.value);
                  onOptionMouseEnter?.(option.value);
                }}
                title={option.label}
                value={option.value}
              >
                {option.type === 'color' ? (
                  <span
                    className={clsx(
                      'block size-full rounded-full border group-disabled:opacity-20',
                      {
                        light:
                          'border-[var(--swatch-radio-group-light-option-border,hsl(var(--foreground)/10%))]',
                        dark: 'border-[var(--swatch-radio-group-dark-option-border,hsl(var(--background)/10%))]',
                      }[colorScheme],
                    )}
                    style={{ backgroundColor: option.color }}
                  />
                ) : (
                  <span
                    className={clsx(
                      'relative block size-full overflow-hidden rounded-full border',
                      {
                        light:
                          'border-[var(--swatch-radio-group-light-option-border,hsl(var(--foreground)/10%))]',
                        dark: 'border-[var(--swatch-radio-group-dark-option-border,hsl(var(--background)/10%))]',
                      }[colorScheme],
                    )}
                  >
                    <Image alt={option.image.alt} height={40} src={option.image.src} width={40} />
                  </span>
                )}
                <div
                  className={clsx(
                    'disabled-icon absolute inset-0 hidden place-content-center',
                    {
                      light: 'text-[var(--swatch-radio-group-light-icon,hsl(var(--foreground)))]',
                      dark: 'text-[var(--swatch-radio-group-dark-icon,hsl(var(--background)))]',
                    }[colorScheme],
                  )}
                >
                  <X size={16} strokeWidth={1.5} />
                </div>
              </RadioGroupPrimitive.Item>
            ))}
            {hoveredOption && (
              <HoverCard
                colorScheme={colorScheme}
                left={cardLeft}
                option={hoveredOption}
                top={cardTop}
              />
            )}
          </RadioGroupPrimitive.Root>
        </div>
        {errors?.map((error) => (
          <FieldError key={error}>{error}</FieldError>
        ))}
      </div>
    );
  },
);

SwatchRadioGroup.displayName = 'SwatchRadioGroup';

// The hover card: the swatch at 150 px with its name, floating above the hovered chip. Only on
// devices that can hover; touch devices use the tile instead.
function HoverCard({
  colorScheme,
  left,
  option,
  top,
}: {
  colorScheme: 'light' | 'dark';
  left: number;
  option: SwatchOption;
  top: number;
}) {
  return (
    <span
      aria-hidden
      className={clsx(
        'pointer-events-none absolute z-10 hidden w-36 -translate-y-full flex-col gap-1.5 rounded-lg border p-1.5 shadow-lg [@media(hover:hover)]:flex',
        {
          light: 'border-contrast-200 bg-background text-foreground',
          dark: 'border-contrast-400 bg-foreground text-background',
        }[colorScheme],
      )}
      style={{ left, top: top - 8 }}
    >
      {option.type === 'image' ? (
        // Decorative: a hover preview of the swatch whose label the radio already carries.
        <Image
          alt=""
          className="aspect-square w-full rounded-md object-cover"
          height={150}
          src={option.image.src}
          width={150}
        />
      ) : (
        <span
          className="block aspect-square w-full rounded-md border border-[var(--swatch-radio-group-light-option-border,hsl(var(--foreground)/10%))]"
          style={{ backgroundColor: option.color }}
        />
      )}
      {/* Wraps rather than truncates: Egger names ("H1386 ST40 Brown Casella Oak") run long. */}
      <span className="break-words text-center text-xs font-medium leading-snug">
        {option.label}
      </span>
    </span>
  );
}

// The large preview beside the chips on touch devices (hidden where hover works, the hover card
// covers that): the selected swatch at roughly three times chip size. Image swatches show the
// texture; a colour swatch in a mixed group shows its flat colour.
function FinishTile({
  colorScheme,
  option,
}: {
  colorScheme: 'light' | 'dark';
  option: SwatchOption | undefined;
}) {
  return (
    <span
      className={clsx(
        'relative block size-24 shrink-0 overflow-hidden rounded-lg border [@media(hover:hover)]:hidden',
        {
          light:
            'border-[var(--swatch-radio-group-light-option-border,hsl(var(--foreground)/10%))]',
          dark: 'border-[var(--swatch-radio-group-dark-option-border,hsl(var(--background)/10%))]',
        }[colorScheme],
      )}
      style={option?.type === 'color' ? { backgroundColor: option.color } : undefined}
    >
      {option?.type === 'image' && (
        <Image
          alt={option.image.alt}
          className="size-full object-cover"
          height={150}
          src={option.image.src}
          width={150}
        />
      )}
    </span>
  );
}
