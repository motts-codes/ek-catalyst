'use client';

import { ChevronDown } from 'lucide-react';

import { useRouter } from '~/i18n/routing';
import { type SampleKind, sampleKindHref } from '~/lib/samples/samples-page';

// "Filter by collection": a plain select that re-runs the samples grid as a search within the
// category (?term=Dublin), which the faceted search applies before pagination. A select, not
// chips: forty collections would be a wall of pills.
export interface SampleCollectionGroup {
  /** The product line (Star, Prism, Euro Value, Euro Max). */
  line: string;
  collections: string[];
}

export function SamplesCollectionPicker({
  path,
  kind,
  groups,
  selected,
}: {
  path: string;
  /** The kind chip in force, kept when the collection changes. */
  kind: SampleKind | null;
  /** Collections grouped by line, in the order the lines should appear. */
  groups: SampleCollectionGroup[];
  selected: string;
}) {
  const router = useRouter();

  return (
    <label className="flex items-center gap-2 text-sm text-contrast-500">
      <span className="whitespace-nowrap">Collection</span>
      <span className="relative inline-flex">
        <select
          className="min-w-[12rem] appearance-none rounded-full border border-contrast-200 bg-white py-1.5 pl-4 pr-10 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)]"
          onChange={(event) => {
            const name = event.target.value;

            router.push(sampleKindHref(path, kind, name), { scroll: false });
          }}
          value={selected}
        >
          <option value="">All collections</option>
          {groups.map((group) => (
            <optgroup key={group.line} label={group.line}>
              {group.collections.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {/* Our own chevron, inset from the edge; the browser's sits flush against the border. */}
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-contrast-500"
          size={16}
          strokeWidth={2}
        />
      </span>
    </label>
  );
}
