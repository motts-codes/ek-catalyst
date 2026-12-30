'use client';

import { useState, useTransition } from 'react';

import { closureDates, ISO_DAY, type ShowroomClosure } from '~/lib/pages/showroom-closures';

import { saveClosuresAction } from '../actions';

import { Field } from './faq-editor';

interface ShowroomOption {
  slug: string;
  name: string;
}

// A blank closure (client-side; the shape module is server-only).
function emptyClosure(): ShowroomClosure {
  return {
    id: `closure-${Math.random().toString(36).slice(2, 10)}`,
    label: '',
    from: '',
    to: '',
    showrooms: [],
  };
}

const todayIso = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';

  return `${get('year')}-${get('month')}-${get('day')}`;
};

function dateError(closure: ShowroomClosure): string | null {
  if (!ISO_DAY.test(closure.from)) return 'Enter the first closed day as YYYY-MM-DD.';
  if (closure.to !== '' && !ISO_DAY.test(closure.to)) return 'Enter the last day as YYYY-MM-DD.';
  if (closure.to !== '' && closure.to < closure.from) return 'The last day is before the first.';

  return null;
}

// Showroom closures editor: one row per holiday or one-off closed day, with the day (or run of
// days), a label visitors see, and which showrooms it covers (all, or a pick). Showroom pages
// show them under the hours, the status pill reads "Closed today", and the booking calendars grey
// the days out.
export function ClosuresEditor({
  initial,
  showrooms,
}: {
  initial: ShowroomClosure[];
  showrooms: ShowroomOption[];
}) {
  const [closures, setClosures] = useState<ShowroomClosure[]>(initial);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const today = todayIso();

  const update = (i: number, patch: Partial<ShowroomClosure>) =>
    setClosures((list) => list.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  const remove = (i: number) => setClosures((list) => list.filter((_, idx) => idx !== i));
  const toggleShowroom = (i: number, slug: string, on: boolean) =>
    setClosures((list) =>
      list.map((c, idx) => {
        if (idx !== i) return c;

        const picked = on ? [...c.showrooms, slug] : c.showrooms.filter((s) => s !== slug);

        return { ...c, showrooms: showrooms.map((s) => s.slug).filter((s) => picked.includes(s)) };
      }),
    );

  const hasErrors = closures.some((c) => dateError(c) != null);
  const pastCount = closures.filter((c) => (c.to || c.from) < today && ISO_DAY.test(c.from)).length;

  const save = () => {
    setStatus(null);
    startTransition(async () => {
      const res = await saveClosuresAction(
        closures.map((c) => ({ ...c, to: c.to === '' ? c.from : c.to })),
      );

      setStatus({ ok: res.ok, msg: res.ok ? 'Saved.' : (res.error ?? 'Save failed.') });
    });
  };

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">Showroom closures</h1>
      <p className="mb-2 max-w-2xl text-sm text-gray-500">
        Holidays and one-off closed days. Each one shows under the hours on the showroom pages,
        turns the showroom&apos;s status to &ldquo;Closed today&rdquo; on the day, and greys the day
        out in the Book and Free design consult calendars. Regular weekly hours stay as they are.
      </p>
      <p className="mb-5 max-w-2xl text-sm text-gray-500">
        Changes reach the site within a minute of saving. Block the same days in the Project
        Managers&apos; appointment calendars too, or phone bookings can still land on them.
      </p>

      <section className="space-y-4">
        {closures.length === 0 && <p className="text-sm text-gray-400">No closures yet.</p>}

        {closures.map((closure, i) => {
          const error = dateError(closure);
          const past = error == null && (closure.to || closure.from) < today;
          const all = closure.showrooms.length === 0;

          return (
            <div
              className={`rounded-2xl border bg-white p-5 shadow-sm ${
                past ? 'border-dashed border-gray-300 opacity-70' : 'border-gray-200'
              }`}
              key={closure.id}
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-medium">
                  {error == null
                    ? `Closed ${closureDates({ ...closure, to: closure.to || closure.from })}`
                    : 'New closure'}
                  {past && <span className="ml-2 text-xs font-normal text-gray-400">Past</span>}
                </p>
                <button
                  className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                  onClick={() => remove(i)}
                  type="button"
                >
                  Remove
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Field
                  error={error != null && !ISO_DAY.test(closure.from) ? error : null}
                  label="First closed day (YYYY-MM-DD)"
                  onChange={(v) => update(i, { from: v.trim() })}
                  placeholder="2026-12-25"
                  value={closure.from}
                />
                <Field
                  error={error != null && ISO_DAY.test(closure.from) ? error : null}
                  label="Last closed day (optional, for a run of days)"
                  onChange={(v) => update(i, { to: v.trim() })}
                  placeholder="Same day if blank"
                  value={closure.to}
                />
                <Field
                  label="Shown to visitors (optional)"
                  onChange={(v) => update(i, { label: v })}
                  placeholder="Christmas Day"
                  value={closure.label}
                />
              </div>

              <fieldset className="mt-3">
                <legend className="mb-1 block text-xs font-medium text-gray-600">Showrooms</legend>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      checked={all}
                      onChange={(e) => {
                        if (e.target.checked) update(i, { showrooms: [] });
                        else toggleShowroom(i, showrooms[0]?.slug ?? '', true);
                      }}
                      type="checkbox"
                    />
                    All showrooms
                  </label>
                  {showrooms.map((s) => (
                    <label className="flex items-center gap-2" key={s.slug}>
                      <input
                        checked={all || closure.showrooms.includes(s.slug)}
                        disabled={all}
                        onChange={(e) => toggleShowroom(i, s.slug, e.target.checked)}
                        type="checkbox"
                      />
                      {s.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          );
        })}

        <div className="flex flex-wrap gap-2">
          <button
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
            onClick={() => setClosures((list) => [...list, emptyClosure()])}
            type="button"
          >
            + Add closure
          </button>
          {pastCount > 0 && (
            <button
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
              onClick={() =>
                setClosures((list) =>
                  list.filter((c) => !(ISO_DAY.test(c.from) && (c.to || c.from) < today)),
                )
              }
              type="button"
            >
              Remove {pastCount} past
            </button>
          )}
        </div>
      </section>

      <div className="mt-6 flex items-center gap-3">
        <button
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
          disabled={pending || hasErrors}
          onClick={save}
          type="button"
        >
          {pending ? 'Saving…' : 'Save changes'}
        </button>
        {hasErrors && (
          <span className="text-sm text-red-600">Fix the highlighted fields to save.</span>
        )}
        {status && !hasErrors && (
          <span className={status.ok ? 'text-sm text-green-600' : 'text-sm text-red-600'}>
            {status.msg}
          </span>
        )}
      </div>
    </div>
  );
}
