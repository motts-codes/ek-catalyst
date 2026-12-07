'use client';

import { useState, useTransition } from 'react';

import { recalculateEstimatorAction } from '../actions';

// "Recalculate now": drops the cached catalog prices so the 10x10 table is rebuilt on the next
// request, then reloads this page so the table below shows the fresh figures.
export function RecalculateButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const run = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await recalculateEstimatorAction();

      if (result.ok) {
        setMessage('Prices recalculated. Pages will show the new figures on their next load.');
        // The admin sits outside the locale router; a plain reload re-renders the table below.
        window.location.reload();
      } else {
        setMessage(result.error ?? 'Recalculation failed.');
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        disabled={pending}
        onClick={run}
        type="button"
      >
        {pending ? 'Recalculating…' : 'Recalculate now'}
      </button>
      {message ? <p className="text-sm text-gray-600">{message}</p> : null}
    </div>
  );
}
