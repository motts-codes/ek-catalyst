'use client';

import { Settings2 } from 'lucide-react';
import { useQueryStates } from 'nuqs';

import { Streamable, useStreamable } from '@/vibes/soul/lib/streamable';
import { Button } from '@/vibes/soul/primitives/button';
import * as SidePanel from '@/vibes/soul/primitives/side-panel';

import { getFilterParsers } from './filter-parsers';
import { countActiveFilters, type Filter } from './filters-panel';

// The phone "Filters" trigger. Black by default; brand red with the count once any facet is
// applied, so a visitor sees there is something to reset (Arun, 4 Dec 2026).
export function FiltersDrawerButton({
  filters: streamableFilters,
  label,
}: {
  filters: Streamable<Filter[]>;
  label: string;
}) {
  const filters = useStreamable(streamableFilters);
  const [params] = useQueryStates(getFilterParsers(filters));
  const active = countActiveFilters(filters, params);

  return (
    <SidePanel.Trigger asChild>
      <Button
        className="!h-8 text-xs [&>span]:!min-h-0"
        size="x-small"
        variant={active > 0 ? 'primary' : 'secondary'}
      >
        {label}
        {active > 0 && <span className="-ml-0.5 tabular-nums">· {active}</span>}
        <Settings2 size={15} />
      </Button>
    </SidePanel.Trigger>
  );
}
