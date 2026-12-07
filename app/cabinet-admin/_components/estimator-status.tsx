import { readEstimatorStatus } from '~/lib/cabinet-admin/estimator-status-shape';
import {
  getTenByTenTable,
  type LiveTenByTenRow,
  type RowStatus,
} from '~/lib/estimator/live-prices';

import { RecalculateButton } from './recalculate-button';

// The 10x10 prices tab: every program x door x colour the site can price, with the live sums,
// EK's workbook figure for comparison and the reason a row is not live. Read-only apart from
// "Recalculate now". The prices come from lib/estimator/live-prices.ts (cached an hour).

const STATUS_LABEL: Record<RowStatus, string> = {
  complete: 'Live',
  'hidden-fallback': 'Live (hidden product)',
  static: 'Workbook',
  incomplete: 'Not priced',
};

const STATUS_CLASS: Record<RowStatus, string> = {
  complete: 'bg-green-50 text-green-800',
  'hidden-fallback': 'bg-amber-50 text-amber-800',
  static: 'bg-gray-100 text-gray-700',
  incomplete: 'bg-red-50 text-red-800',
};

const money = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', {
    timeZone: 'America/New_York',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

// Euro rows repeat per colour at one price; show one line per program x door with the colour count.
function collapse(rows: LiveTenByTenRow[]): Array<LiveTenByTenRow & { colours: number }> {
  const seen = new Map<string, LiveTenByTenRow & { colours: number }>();

  rows.forEach((row) => {
    const key = `${row.program}|${row.door}|${row.tier}|${row.status}|${row.current}`;
    const held = seen.get(key);

    if (held && row.program.startsWith('Frameless')) {
      held.colours += 1;

      return;
    }

    seen.set(row.program.startsWith('Frameless') ? key : `${key}|${row.color}`, {
      ...row,
      colours: 1,
    });
  });

  return [...seen.values()];
}

export async function EstimatorStatus() {
  const [table, status] = await Promise.all([getTenByTenTable(), readEstimatorStatus()]);
  const counts = table.rows.reduce<Partial<Record<RowStatus, number>>>((acc, row) => {
    acc[row.status] = (acc[row.status] ?? 0) + 1;

    return acc;
  }, {});
  const rows = collapse(table.rows);
  const onSale = table.rows.filter((r) => r.regular > r.current + 0.005).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-semibold">10×10 kitchen prices</h2>
        <p className="mt-1 max-w-3xl text-sm text-gray-600">
          Every 10×10 figure on the site (estimator, line cards, collection headers) is the sum of
          the 13 cabinets&apos; current catalog prices, refreshed in the background about once an
          hour. Change a cabinet price in BigCommerce and the site follows within the hour, or at
          once after Recalculate now. Nothing is typed in here.
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <div className="rounded-lg bg-gray-50 p-3">
            <dt className="text-xs uppercase tracking-wide text-gray-500">Live rows</dt>
            <dd className="text-xl font-semibold">
              {(counts.complete ?? 0) + (counts['hidden-fallback'] ?? 0)}
            </dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <dt className="text-xs uppercase tracking-wide text-gray-500">Workbook rows</dt>
            <dd className="text-xl font-semibold">{counts.static ?? 0}</dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <dt className="text-xs uppercase tracking-wide text-gray-500">Not priced</dt>
            <dd className="text-xl font-semibold">{counts.incomplete ?? 0}</dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <dt className="text-xs uppercase tracking-wide text-gray-500">On sale</dt>
            <dd className="text-xl font-semibold">{onSale}</dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
          <p>
            Bill of materials from the catalog of {table.bomBuiltAt.slice(0, 10)}.
            {status
              ? ` Last recalculated ${when(status.recalculatedAt)} ET by ${status.by}.`
              : ' Not recalculated by hand yet.'}
            {table.fallbackReason
              ? ` Live lookup failed (${table.fallbackReason}); showing the workbook.`
              : ''}
          </p>
          <RecalculateButton />
        </div>
      </section>

      <section className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-3 py-2">Program</th>
              <th className="px-3 py-2">Door</th>
              <th className="px-3 py-2">Color</th>
              <th className="px-3 py-2">Collection</th>
              <th className="px-3 py-2 text-right">Regular</th>
              <th className="px-3 py-2 text-right">Today</th>
              <th className="px-3 py-2 text-right">Workbook</th>
              <th className="px-3 py-2 text-right">Delta</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => {
              const delta = row.workbook != null ? row.regular - row.workbook : null;

              return (
                <tr key={`${row.program}|${row.door}|${row.color}|${row.status}`}>
                  <td className="whitespace-nowrap px-3 py-2">{row.program}</td>
                  <td className="whitespace-nowrap px-3 py-2">{row.door}</td>
                  <td className="px-3 py-2">
                    {row.colours > 1 ? `${row.colours} colors, one price` : row.color || '—'}
                  </td>
                  <td className="px-3 py-2 text-gray-500">{row.collectionSlug ?? '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {row.status === 'incomplete' ? '—' : money(row.regular)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {row.status === 'incomplete' ? '—' : money(row.current)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-500">
                    {row.workbook != null ? money(row.workbook) : '—'}
                  </td>
                  <td
                    className={`px-3 py-2 text-right tabular-nums ${
                      delta != null && Math.abs(delta) >= 0.01 ? 'text-amber-700' : 'text-gray-400'
                    }`}
                  >
                    {delta != null && row.status !== 'incomplete'
                      ? `${delta >= 0 ? '+' : '−'}${money(Math.abs(delta)).slice(1)}`
                      : '—'}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`rounded px-2 py-0.5 text-xs ${STATUS_CLASS[row.status]}`}>
                      {STATUS_LABEL[row.status]}
                    </span>
                    {row.missing.length > 0 ? (
                      <span className="ml-2 text-xs text-red-700">
                        missing {row.missing.join(', ')}
                      </span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
