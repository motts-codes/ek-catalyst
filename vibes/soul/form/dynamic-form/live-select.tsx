'use client';

import { useEffect, useRef, useState } from 'react';

import { Select } from '@/vibes/soul/form/select';

export interface LoadedOption {
  label: string;
  value: string;
}

/** One designer's open slots, for a slot grid. */
export interface LoadedColumn {
  /** Column header ("Gregory"). */
  label: string;
  /** What the designer field receives when a cell in this column is picked. */
  value: string;
  options: LoadedOption[];
}

export interface LoadedOptions {
  /** Every option, in order (for a grid: every slot open with anyone, by start time). */
  options: LoadedOption[];
  /** A short line under the field: why the list is empty, or what it shows. */
  note?: string;
  /** For a slot grid: one column per designer. */
  columns?: LoadedColumn[];
}

/**
 * Answers a select's option list from the current values of the fields it depends on (a server
 * action, usually). Asked again whenever one of those values changes. Should resolve quickly with
 * a `note` while a dependency is still blank, and never throw: a rejection reads as "no options".
 */
export type OptionsLoader = (values: Record<string, string>) => Promise<LoadedOptions>;

// The options a loader answers for the current dependency values, refetched whenever those
// change. `loading` is true while the newest request is in flight; answers that arrive out of
// order are dropped.
export function useLoadedOptions(
  loader: OptionsLoader,
  dependencies: Record<string, string>,
  initialOptions: LoadedOption[] = [],
): LoadedOptions & { loading: boolean } {
  const [state, setState] = useState<LoadedOptions & { loading: boolean }>({
    options: initialOptions,
    loading: false,
  });
  // Only the newest request may update the list: answers can arrive out of order.
  const requestId = useRef(0);
  const dependencyKey = JSON.stringify(dependencies);

  useEffect(() => {
    requestId.current += 1;

    const id = requestId.current;

    setState((current) => ({ ...current, loading: true }));

    loader(dependencies)
      .then((loaded) => {
        if (requestId.current === id) setState({ ...loaded, loading: false });
      })
      .catch(() => {
        if (requestId.current === id) {
          setState({
            options: [],
            note: 'Options could not be loaded right now.',
            loading: false,
          });
        }
      });
    // `dependencies` is re-created on every render; its serialised form is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dependencyKey, loader]);

  return state;
}

interface Props {
  errors?: string[];
  label?: string;
  name: string;
  /** The list shown before the loader has answered (usually empty). */
  initialOptions: Array<{ label: string; value: string }>;
  loader: OptionsLoader;
  /** Current values of the fields the list depends on, by name. */
  dependencies: Record<string, string>;
  onBlur?: () => void;
  onFocus?: () => void;
  onValueChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  value: string;
}

// A select whose options follow other fields (open time slots for a showroom on a day). The list
// is fetched through `loader` each time a dependency changes; a value that is no longer offered is
// cleared, so a slot taken meanwhile is never submitted. Below the field, one quiet line says why
// the list is empty ("Pick a day to see open times") or what it is ("Live availability").
export function LiveSelect({
  errors,
  label,
  name,
  initialOptions,
  loader,
  dependencies,
  onBlur,
  onFocus,
  onValueChange,
  placeholder,
  required,
  value,
}: Props) {
  const state = useLoadedOptions(loader, dependencies, initialOptions);

  // A chosen value that the new list no longer offers is dropped.
  useEffect(() => {
    if (state.loading || value === '') return;

    if (!state.options.some((option) => option.value === value)) onValueChange('');
    // Runs when the list changes; `value` and the handler are read, not watched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.options, state.loading]);

  const empty = state.options.length === 0;
  let shownPlaceholder = placeholder ?? 'Pick one';

  if (state.loading && empty) shownPlaceholder = 'Loading…';
  else if (empty) shownPlaceholder = 'No options yet';

  return (
    <div className="w-full">
      <Select
        disabled={empty}
        errors={errors}
        label={label}
        name={name}
        onBlur={onBlur}
        onFocus={onFocus}
        onValueChange={onValueChange}
        options={state.options}
        placeholder={shownPlaceholder}
        required={required}
        value={value}
      />
      {state.note != null && state.note !== '' && (
        <p aria-live="polite" className="mt-1.5 text-xs text-contrast-500">
          {state.note}
        </p>
      )}
    </div>
  );
}
