import { clsx } from 'clsx';
import { Settings2 } from 'lucide-react';
import { type ReactNode } from 'react';

import { Button } from '@/vibes/soul/primitives/button';
import * as SidePanel from '@/vibes/soul/primitives/side-panel';
import { ListingFiltersToggle } from '@/vibes/soul/sections/cabinet-lines/filters-visibility';

import { LineTabs } from './line-tabs';

export interface CabinetLineFilterOption {
  label: string;
  slug: string;
  /** Collections in the line; "All" shows the total. */
  count: number;
}

interface Props {
  title?: string;
  options: CabinetLineFilterOption[];
  /** The selected line slug, or null for "All". */
  selected: string | null;
  /** Builds the link for a line slug; `null` is "All". */
  hrefFor: (slug: string | null) => string;
  /** Count for "All": every collection listed, including any with no line set. Defaults to the
   *  sum of the options. */
  total?: number;
  /** A line of copy per slug ("all" for no selection), shown to the right of the pills. */
  descriptions?: Record<string, string>;
  /** "Show all filters" / "Hide filters" at the right end of the row (a ListingFiltersToggle, so
   *  the page must sit in a ListingFiltersProvider), linking to the listing with the sidebar
   *  opened or closed. */
  panelToggle?: { href: string; open: boolean };
  /** Phones: the same filters in a slide-in drawer behind a "Filters" button beside the heading
   *  (the category pages' pattern); the sidebar toggle is desktop-only then. */
  drawer?: ReactNode;
  /** Filters applied in the drawer's panel; above zero the button turns brand red with the count. */
  drawerActiveCount?: number;
  className?: string;
}

// "Shop by line" — underline tabs under the program hero on the Assembled / RTA listings, in the
// home page's product-tabs style: one rule under the row, the selected line bold with a red
// underline, the rest grey. All, then the product lines present in that program (Star, Prism,
// Euro Value, Euro Max), each followed by a raised light blue (#C0EDF6) count circle (a fixed 18px, so
// 7 and 37 look the same). The state also carries aria-current so it doesn't rely on colour, and
// the count is read out as text.
export function CabinetLineFilter({
  title = 'Shop by line',
  options,
  selected,
  hrefFor,
  total,
  descriptions,
  panelToggle,
  drawer,
  drawerActiveCount = 0,
  className,
}: Props) {
  if (options.length < 2) return null;

  const allCount = total ?? options.reduce((sum, o) => sum + o.count, 0);
  const tabs = [{ label: 'All', slug: null, count: allCount }, ...options];
  const description = descriptions?.[selected ?? 'all'];

  return (
    <nav aria-label={title} className={clsx('@container', className)}>
      <div className="mx-auto max-w-screen-2xl px-6 @xl:px-9 @4xl:px-14">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          <h2 className="pb-3 pt-2 font-heading text-lg font-bold leading-tight max-sm:order-1">
            {title}
          </h2>
          {drawer != null && (
            <div className="ml-auto self-center max-sm:order-2 sm:hidden">
              <SidePanel.Root>
                <SidePanel.Trigger asChild>
                  <Button
                    className="!h-8 text-xs [&>span]:!min-h-0"
                    size="x-small"
                    variant={drawerActiveCount > 0 ? 'primary' : 'secondary'}
                  >
                    Filters
                    {drawerActiveCount > 0 && (
                      <span className="-ml-0.5 tabular-nums">· {drawerActiveCount}</span>
                    )}
                    <Settings2 size={15} />
                  </Button>
                </SidePanel.Trigger>
                <SidePanel.Content title="Filters">{drawer}</SidePanel.Content>
              </SidePanel.Root>
            </div>
          )}
          {/* Phones: the tabs take their own full row under the heading + Filters button, tighter,
              with a white fade at the right edge so the row reads as scrollable (Euro Max was
              hiding off-screen with no hint). */}
          <div className="min-w-0 max-sm:relative max-sm:order-3 max-sm:basis-full max-sm:after:pointer-events-none max-sm:after:absolute max-sm:after:inset-y-0 max-sm:after:right-0 max-sm:after:w-12 max-sm:after:bg-gradient-to-l max-sm:after:from-white max-sm:after:to-transparent sm:contents">
            <LineTabs
              selected={selected}
              tabs={tabs.map((tab) => ({ ...tab, href: hrefFor(tab.slug) }))}
            />
          </div>
          {/* The selected line's one-liner sits in the row between the tabs and the toggle (two
              lines at most) so the row keeps one height and the grey band meets the underline.
              Hidden below 1100px, where the row has no room for it. */}
          {Boolean(description) && (
            <p
              aria-live="polite"
              className="hidden min-w-0 flex-1 self-center px-4 text-center text-xs leading-snug text-contrast-500 [-webkit-box-orient:vertical] [-webkit-line-clamp:2] min-[1100px]:[display:-webkit-box]"
            >
              {description}
            </p>
          )}
          {panelToggle != null && (
            <ListingFiltersToggle
              className={clsx(
                'ml-auto inline-flex items-center gap-1.5 whitespace-nowrap pb-3 pt-2 text-xs text-contrast-500 underline decoration-contrast-300 underline-offset-4 transition-colors hover:text-foreground hover:decoration-[var(--button-primary-background,#d90716)]',
                drawer != null && 'max-sm:hidden',
              )}
              href={panelToggle.href}
            />
          )}
          {/* The selected line's one-liner, at the right end of the row on wide screens; hidden on phones. */}
        </div>
      </div>
    </nav>
  );
}
