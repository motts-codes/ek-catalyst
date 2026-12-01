'use client';

import { useRouter } from '~/i18n/routing';

// "Filter by collection": a plain select that re-runs the samples grid as a search within the
// category (?term=Dublin), which the faceted search applies before pagination. A select, not
// chips: forty collections would be a wall of pills.
export function SamplesCollectionPicker({
  path,
  collections,
  selected,
}: {
  path: string;
  collections: string[];
  selected: string;
}) {
  const router = useRouter();

  return (
    <label className="flex items-center gap-2 text-sm text-contrast-500">
      <span className="whitespace-nowrap">Collection</span>
      <select
        className="min-w-[12rem] rounded-full border border-contrast-200 bg-white py-1.5 pl-3 pr-8 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)]"
        onChange={(event) => {
          const name = event.target.value;

          router.push(name ? `${path}?term=${encodeURIComponent(name)}` : path, { scroll: false });
        }}
        value={selected}
      >
        <option value="">All collections</option>
        {collections.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
