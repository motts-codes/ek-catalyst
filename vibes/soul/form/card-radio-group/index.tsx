'use client';

import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import * as React from 'react';

import { FieldError } from '@/vibes/soul/form/field-error';
import { Label } from '@/vibes/soul/form/label';
import { Image } from '~/components/image';

interface Option {
  value: string;
  label: string;
  /** A small line under the label (a part code). */
  note?: string;
  image?: { src: string; alt: string };
  disabled?: boolean;
}

// Radix needs a non-empty item value; the "None" row maps to '' for the form (= nothing chosen).
const NONE = '__none__';

/**
 * This component supports various CSS variables for theming. Here's a comprehensive list, along
 * with their default values:
 *
 * ```css
 *  :root {
 *   --card-radio-group-focus: hsl(var(--primary));
 *   --card-radio-group-light-unchecked-border: hsl(var(--contrast-100));
 *   --card-radio-group-light-unchecked-border-hover: hsl(var(--contrast-200));
 *   --card-radio-group-light-unchecked-background: hsl(var(--background));
 *   --card-radio-group-light-unchecked-text: hsl(var(--foreground));
 *   --card-radio-group-light-unchecked-background-hover: hsl(var(--contrast-100));
 *   --card-radio-group-light-checked-border: var(--button-primary-background, #d90716);
 *   --card-radio-group-light-border-error: hsl(var(--error));
 *   --card-radio-group-dark-unchecked-border: hsl(var(--contrast-500));
 *   --card-radio-group-dark-unchecked-border-hover: hsl(var(--contrast-400));
 *   --card-radio-group-dark-unchecked-background: hsl(var(--foreground));
 *   --card-radio-group-dark-unchecked-background-hover: hsl(var(--contrast-500));
 *   --card-radio-group-dark-unchecked-text: hsl(var(--background));
 *   --card-radio-group-dark-checked-background: hsl(var(--background));
 *   --card-radio-group-dark-checked-text: hsl(var(--foreground));
 *   --card-radio-group-dark-border-error: hsl(var(--error));
 *  }
 * ```
 */
export const CardRadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> & {
    label?: string;
    options: Option[];
    errors?: string[];
    onOptionMouseEnter?: (value: string) => void;
    colorScheme?: 'light' | 'dark';
    /** Optional lists get a first "None" row, so a choice can be undone (a radio group
     *  otherwise can't be cleared). Chosen = the form value is ''. */
    allowNone?: boolean;
    noneLabel?: string;
    /** Tag shown on a disabled option (an add-on that is out of stock). */
    disabledLabel?: string;
  }
>(
  (
    {
      label,
      options,
      errors,
      className,
      onOptionMouseEnter,
      colorScheme = 'light',
      required,
      allowNone = false,
      noneLabel = 'None',
      disabledLabel = 'Out of stock',
      value,
      onValueChange,
      ...rest
    },
    ref,
  ) => {
    const id = React.useId();
    const items: Option[] = allowNone ? [{ value: NONE, label: noneLabel }, ...options] : options;
    const radixValue = allowNone && (value === '' || value === undefined) ? NONE : value;
    // One card per row with the whole name showing; a long list scrolls inside a fixed height
    // rather than pushing the rest of the page down (Arun, 29 Nov 2026).
    const scrolls = items.length > 5;
    // A scrolling list sits in a framed box with a fade at the foot until the last card is in
    // view, so it is clear where the list ends and that there is more below.
    const [atEnd, setAtEnd] = React.useState(!scrolls);
    const trackEnd = (el: HTMLElement) =>
      setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4);

    const list = (
      <RadioGroupPrimitive.Root
        {...rest}
        aria-labelledby={id}
        className={clsx('grid gap-2', scrolls && 'max-h-[22rem] overflow-y-auto p-2')}
        onScroll={scrolls ? (event) => trackEnd(event.currentTarget) : undefined}
        onValueChange={(next) => onValueChange?.(next === NONE ? '' : next)}
        ref={ref}
        required={required}
        value={radixValue}
      >
        {items.map((option) => (
          <RadioGroupPrimitive.Item
            aria-label={option.disabled ? `${option.label} (${disabledLabel})` : option.label}
            className={clsx(
              'group relative flex min-h-11 w-full items-center overflow-hidden rounded-lg border font-body text-sm font-normal leading-snug transition-colors focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-[var(--card-radio-group-focus,hsl(var(--primary)))] data-[disabled]:cursor-not-allowed data-[disabled]:border-dashed data-[disabled]:bg-contrast-100/40 data-[disabled]:text-contrast-400 data-[disabled]:[&_img]:opacity-40 data-[disabled]:[&_img]:grayscale',
              option.image && 'min-h-14',
              {
                // Thin grey outline at rest, thin brand-red outline when chosen; the card
                // itself stays white so the add-on photo and name read the same either way.
                light:
                  'border-[var(--card-radio-group-light-unchecked-border,hsl(var(--contrast-200)))] bg-[var(--card-radio-group-light-unchecked-background,hsl(var(--background)))] text-[var(--card-radio-group-light-unchecked-text,hsl(var(--foreground)))] data-[state=checked]:border-[var(--card-radio-group-light-checked-border,var(--button-primary-background,#d90716))] data-[state=unchecked]:hover:border-[var(--card-radio-group-light-unchecked-border-hover,hsl(var(--contrast-300)))]',
                dark: 'border-[var(--card-radio-group-dark-unchecked-border,hsl(var(--contrast-500)))] text-[var(--card-radio-group-dark-unchecked-text,hsl(var(--background)))] data-[state=checked]:bg-[var(--card-radio-group-dark-checked-background,hsl(var(--background)))] data-[state=unchecked]:bg-[var(--card-radio-group-dark-unchecked-background,hsl(var(--foreground)))] data-[state=checked]:text-[var(--card-radio-group-dark-checked-text,hsl(var(--foreground)))] data-[state=unchecked]:hover:border-[var(--card-radio-group-dark-unchecked-border-hover,hsl(var(--contrast-400)))] data-[state=unchecked]:hover:bg-[var(--card-radio-group-dark-unchecked-background-hover,hsl(var(--contrast-500)))]',
              }[colorScheme],
              {
                light:
                  errors && errors.length > 0
                    ? 'data-[state=unchecked]:border-[var(--card-radio-group-light-border-error,hsl(var(--error)))]'
                    : '',
                dark:
                  errors && errors.length > 0
                    ? 'data-[state=unchecked]:border-[var(--card-radio-group-dark-border-error,hsl(var(--error)))]'
                    : 'data-[state=checked]:border-[var(--card-radio-group-dark-checked-background,hsl(var(--foreground)))]',
              }[colorScheme],
            )}
            disabled={option.disabled}
            id={option.value}
            key={option.value}
            onMouseEnter={() => {
              onOptionMouseEnter?.(option.value);
            }}
            value={option.value}
          >
            {/* Whole add-on photo, never cropped: a cord or hose shot edge to edge lost its ends
                under object-cover (Arun, 20 Dec 2026). */}
            {option.image && (
              <div className="relative w-16 shrink-0 self-stretch">
                <Image
                  alt={option.image.alt}
                  className="bg-background object-contain p-1"
                  fill
                  sizes="64px"
                  src={option.image.src}
                />
              </div>
            )}

            <span className="min-w-0 flex-1 px-3 py-2 text-left">
              <span className="block">{option.label}</span>
              {option.note != null && option.note !== '' && (
                <span className="mt-0.5 block text-xs opacity-60">{option.note}</span>
              )}
            </span>
            {option.disabled ? (
              <span className="mr-3 shrink-0 rounded-full border border-contrast-200 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-contrast-400">
                {disabledLabel}
              </span>
            ) : (
              <span
                aria-hidden
                className="mr-3 flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--card-radio-group-light-checked-border,var(--button-primary-background,#d90716))] text-white opacity-0 transition-opacity group-data-[state=checked]:opacity-100"
              >
                <Check size={12} strokeWidth={3} />
              </span>
            )}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    );

    return (
      <div className={clsx('space-y-2', className)}>
        {label !== undefined && label !== '' && (
          <Label colorScheme={colorScheme} id={id} required={required}>
            {label}
          </Label>
        )}
        {scrolls ? (
          <div className="relative rounded-xl border border-contrast-200 bg-white">
            {list}
            <div
              aria-hidden
              className={clsx(
                'pointer-events-none absolute inset-x-0 bottom-0 h-12 rounded-b-xl bg-gradient-to-t from-white to-transparent transition-opacity',
                atEnd ? 'opacity-0' : 'opacity-100',
              )}
            />
          </div>
        ) : (
          list
        )}
        {scrolls && (
          <p className="text-xs text-contrast-500">
            {items.length - (allowNone ? 1 : 0)} options
            {atEnd ? '' : ' · scroll inside the box to see them all'}
          </p>
        )}
        {errors?.map((error) => (
          <FieldError key={error}>{error}</FieldError>
        ))}
      </div>
    );
  },
);

CardRadioGroup.displayName = 'CardRadioGroup';
