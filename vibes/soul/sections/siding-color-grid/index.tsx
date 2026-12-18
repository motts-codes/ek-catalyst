import { clsx } from 'clsx';
import { Eye } from 'lucide-react';

import { HomeSection } from '@/vibes/soul/sections/home-section';
import { Link } from '~/components/link';

// The siding flyer's color × line grid: every color down the side with its swatch, every line
// across the top, and in each cell the lead time for that combination. A cell is a link to the
// quote form with the line and color filled in, since none of these is a product. The look is
// the quiet MinimalTable (red uppercase headers, hairline rows), with the two color tiers as
// group rows.

export interface GridLine {
  name: string;
  /** Under the name in the header: the profile and thickness ('Double 4" lap · .042"'). */
  detail: string;
}

export interface GridCell {
  /** Short lead time label ("2–4 wk", "Ask"). */
  lead: string;
  /** The combination is on display at the outlet. */
  onWall?: boolean;
  /** The quote form, pre-filled. */
  href: string;
  /** Accessible name for the cell link ("Request a quote for Almond Concord D4"). */
  label: string;
}

export interface GridColor {
  name: string;
  hex: string;
  /** One cell per line, null where the color is not offered in that line. */
  cells: Array<GridCell | null>;
}

export interface GridGroup {
  label: string;
  colors: GridColor[];
}

interface Props {
  id?: string;
  kicker?: string;
  title: string;
  description?: string;
  lines: GridLine[];
  groups: GridGroup[];
  /** The legend under the table. */
  legend: string;
  className?: string;
}

const RED = 'text-[var(--button-primary-background,#d90716)]';

function Swatch({ hex, name }: { hex: string; name: string }) {
  return (
    <span
      aria-hidden
      className="inline-block size-6 shrink-0 rounded-full border border-black/10 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.4)]"
      style={{ backgroundColor: hex }}
      title={name}
    />
  );
}

function Cell({ cell }: { cell: GridCell | null }) {
  if (cell == null) {
    return (
      <span className="text-contrast-300">
        <span aria-hidden>—</span>
        <span className="sr-only">Not offered</span>
      </span>
    );
  }

  return (
    <Link
      className={clsx(
        'group/cell -ml-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-md px-1.5 py-1 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:bg-[#fdf3f5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)]',
        `hover:${RED}`,
      )}
      href={cell.href}
    >
      <span className="sr-only">{cell.label}: </span>
      <span>{cell.lead}</span>
      {cell.onWall === true && (
        <span className={clsx('inline-flex items-center', RED)}>
          <Eye aria-hidden size={14} strokeWidth={2.25} />
          <span className="sr-only">, on the wall in Bristol</span>
        </span>
      )}
    </Link>
  );
}

export function SidingColorGrid({
  id,
  kicker,
  title,
  description,
  lines,
  groups,
  legend,
  className,
}: Props) {
  const columns = ['Color', ...lines.map((line) => line.name)];

  return (
    <HomeSection
      className={className}
      description={description}
      id={id}
      kicker={kicker}
      title={title}
    >
      {/* Scrolls sideways on phones (seven columns), so the region is keyboard-focusable. */}
      <div
        aria-label={columns.join(', ')}
        className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)]"
        role="region"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be focusable
        tabIndex={0}
      >
        <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
          <colgroup>
            <col className="w-[22%]" />
            {lines.map((line) => (
              <col className="w-[13%]" key={line.name} />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b-2 border-foreground align-bottom">
              <th
                className={clsx('pb-3 pr-6 text-xs font-semibold uppercase tracking-wide', RED)}
                scope="col"
              >
                Color
              </th>
              {lines.map((line) => (
                <th className="pb-3 pr-4" key={line.name} scope="col">
                  <span
                    className={clsx('block text-xs font-semibold uppercase tracking-wide', RED)}
                  >
                    {line.name}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-normal normal-case tracking-normal text-contrast-500">
                    {line.detail}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((group) => (
            <tbody key={group.label}>
              <tr className="border-b border-contrast-100 bg-[#f9fafd]">
                <th
                  className="py-2.5 pr-6 text-xs font-semibold uppercase tracking-wide text-foreground"
                  colSpan={columns.length}
                  scope="colgroup"
                >
                  {group.label}
                </th>
              </tr>
              {group.colors.map((color) => (
                <tr
                  className="border-b border-contrast-100 transition-colors hover:bg-[#fdf8f8]"
                  key={color.name}
                >
                  <th className="py-3 pr-6 font-semibold text-foreground" scope="row">
                    <span className="inline-flex items-center gap-3">
                      <Swatch hex={color.hex} name={color.name} />
                      {color.name}
                    </span>
                  </th>
                  {color.cells.map((cell, index) => (
                    <td className="py-2 pr-4 align-middle" key={lines[index]?.name ?? index}>
                      <Cell cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs leading-relaxed text-contrast-500">
        <span className="inline-flex items-center gap-1.5">
          <Eye aria-hidden className={RED} size={14} strokeWidth={2.25} />
          On the wall at our Bristol outlet
        </span>
        <span>{legend}</span>
      </p>
    </HomeSection>
  );
}
