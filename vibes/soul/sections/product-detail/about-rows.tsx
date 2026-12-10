// Label / value rows inside "About this item": the quiet two-column look of the spec tables
// (label left in the body colour, value right in the secondary grey, a hairline between rows),
// at the description's own 14px size.
export function AboutRows({ rows }: { rows: Array<{ name: string; value: string }> }) {
  return (
    <dl className="not-prose my-4 divide-y divide-contrast-100 border-y border-contrast-100 text-sm leading-6">
      {rows.map((row, index) => (
        <div
          className="grid grid-cols-[minmax(0,2fr)_minmax(0,5fr)] gap-x-6 py-3"
          key={`${row.name}-${index}`}
        >
          <dt className="font-semibold text-foreground">{row.name}</dt>
          <dd className="text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
