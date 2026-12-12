'use client';

import { type FieldMetadata, useInputControl } from '@conform-to/react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { clsx } from 'clsx';
import { useEffect, useId } from 'react';

import { FieldError } from '@/vibes/soul/form/field-error';
import { Label } from '@/vibes/soul/form/label';

import { type LoadedColumn, type OptionsLoader, useLoadedOptions } from './live-select';

// A cell's radio value is the slot and the designer joined on a character no label contains.
const SEPARATOR = '\u001f';

const cellValue = (slot: string, designer: string) => `${slot}${SEPARATOR}${designer}`;

interface Props {
  errors?: string[];
  label?: string;
  loader: OptionsLoader;
  /** Current values of the fields the grid depends on, by name. */
  dependencies: Record<string, string>;
  /** The hidden field that receives the designer of the chosen slot. */
  designerFormField: FieldMetadata<string | string[] | number | boolean | Date | undefined>;
  onBlur?: () => void;
  onFocus?: () => void;
  onValueChange: (value: string) => void;
  required?: boolean;
  value: string;
}

// Open appointment slots as a grid: one column per designer, one row per start time, each open
// cell a pill the visitor can pick. Where a designer has no opening at that time the cell is a
// dash, so two designers' days read side by side. Picking a cell sets the time field and the
// designer field together; a pick that the refreshed grid no longer offers is cleared, so a slot
// taken meanwhile is never submitted. Below the grid, one quiet line says why it is empty or that
// it is live.
export function LiveSlotGrid({
  errors,
  label,
  loader,
  dependencies,
  designerFormField,
  onBlur,
  onFocus,
  onValueChange,
  required,
  value,
}: Props) {
  const id = useId();
  const designer = useInputControl(designerFormField);
  const designerValue = typeof designer.value === 'string' ? designer.value : '';
  const state = useLoadedOptions(loader, dependencies);
  // A loader without columns (one list for everyone) still renders, as a single column.
  const columns: LoadedColumn[] =
    state.columns ??
    (state.options.length > 0 ? [{ label: '', value: '', options: state.options }] : []);
  const rows = state.options;
  const picked = value !== '' ? cellValue(value, designerValue) : '';
  const offered = columns.some(
    (column) =>
      column.value === designerValue && column.options.some((option) => option.value === value),
  );

  const clear = () => {
    onValueChange('');
    designer.change('');
  };

  // A chosen cell that the new grid no longer offers is dropped.
  useEffect(() => {
    if (state.loading || value === '' || offered) return;

    clear();
    // Runs when the grid changes; the values and handlers are read, not watched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.columns, state.options, state.loading]);

  const pick = (next: string) => {
    const [slot = '', who = ''] = next.split(SEPARATOR);

    onValueChange(slot);
    designer.change(who);
  };

  const showHeaders = columns.some((column) => column.label !== '');
  // One designer: the pills wrap three or four across under the name instead of one tall column.
  // Two or more: one column each so the same time reads side by side.
  const single = columns.length === 1;
  let note = state.note;

  if (state.loading && rows.length === 0) note = 'Loading open times…';

  return (
    <div className="w-full space-y-2">
      {label !== undefined && label !== '' && (
        <Label id={id} required={required}>
          {label}
        </Label>
      )}
      {rows.length > 0 && (
        <RadioGroupPrimitive.Root
          aria-labelledby={id}
          className="grid gap-2"
          onBlur={onBlur}
          onFocus={onFocus}
          onValueChange={pick}
          required={required}
          style={{
            gridTemplateColumns: single
              ? 'repeat(auto-fill, minmax(9.5rem, 1fr))'
              : `repeat(${columns.length}, minmax(0, 1fr))`,
          }}
          value={picked}
        >
          {showHeaders &&
            columns.map((column) => (
              <span
                aria-hidden
                className={clsx(
                  'px-1 py-1.5 text-sm font-bold leading-tight text-primary',
                  single && 'col-span-full',
                )}
                key={column.value}
              >
                {column.label}
              </span>
            ))}
          {rows.map((row) =>
            columns.map((column) => {
              const open = column.options.some((option) => option.value === row.value);

              if (!open) {
                return (
                  <span
                    aria-hidden
                    className="flex h-9 items-center justify-center rounded-full border border-dashed border-contrast-200 text-sm text-contrast-300"
                    key={`${row.value}-${column.value}`}
                  >
                    –
                  </span>
                );
              }

              return (
                <RadioGroupPrimitive.Item
                  aria-label={column.label === '' ? row.label : `${row.label} with ${column.label}`}
                  className={clsx(
                    'h-9 truncate rounded-full border px-2 text-center font-body text-xs leading-normal transition-colors focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-[var(--button-radio-group-light-focus,hsl(var(--primary)))] @sm:text-sm',
                    'data-[state=checked]:border-[var(--button-radio-group-light-checked-background,hsl(var(--foreground)))] data-[state=checked]:bg-[var(--button-radio-group-light-checked-background,hsl(var(--foreground)))] data-[state=checked]:text-[var(--button-radio-group-light-checked-text,hsl(var(--background)))]',
                    'data-[state=unchecked]:border-[var(--button-radio-group-light-unchecked-border,hsl(var(--contrast-100)))] data-[state=unchecked]:bg-[var(--button-radio-group-light-unchecked-background,hsl(var(--background)))] data-[state=unchecked]:text-[var(--button-radio-group-light-unchecked-text,hsl(var(--foreground)))] data-[state=unchecked]:hover:border-[var(--button-radio-group-light-unchecked-border-hover,#fcb6bb)] data-[state=unchecked]:hover:bg-[var(--button-radio-group-light-unchecked-background-hover,#fdf3f5)]',
                    errors != null &&
                      errors.length > 0 &&
                      'data-[state=unchecked]:border-[var(--button-radio-group-light-border-error,hsl(var(--error)))]',
                  )}
                  key={`${row.value}-${column.value}`}
                  value={cellValue(row.value, column.value)}
                >
                  {row.label.replace(/ ET$/, '')}
                </RadioGroupPrimitive.Item>
              );
            }),
          )}
        </RadioGroupPrimitive.Root>
      )}
      {note != null && note !== '' && (
        <p aria-live="polite" className="text-xs text-contrast-500">
          {note}
        </p>
      )}
      {value !== '' && (
        <button
          className="text-xs text-contrast-500 underline underline-offset-2 hover:text-foreground"
          onClick={clear}
          type="button"
        >
          No preference, let the designer suggest a time
        </button>
      )}
      {errors?.map((error) => (
        <FieldError key={error}>{error}</FieldError>
      ))}
    </div>
  );
}
