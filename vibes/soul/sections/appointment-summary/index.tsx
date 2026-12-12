import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { RedBox } from '@/vibes/soul/sections/page-kit';
import { Actions, type PageAction } from '@/vibes/soul/sections/page-kit/actions';

// The appointment the visitor just asked for, repeated on the confirmation page: where, with whom,
// when, and two ways to put it in their calendar. Presentation only; the page builds the rows and
// the calendar links.
export interface SummaryRow {
  label: string;
  value: string;
  /** A second line under the value (the showroom's address). */
  detail?: string;
}

export interface CalendarLinks {
  /** A Google Calendar "add event" URL. */
  googleHref: string;
  /** A data: URL holding the .ics file. */
  icsHref: string;
  icsFileName: string;
}

const DOWNLOAD_BUTTON =
  'transition-colors [--button-ghost-background-hover:white] [--button-ghost-border:rgb(255_255_255/0.3)] [--button-ghost-text:white] hover:[--button-ghost-border:white] hover:[--button-ghost-text:#9f3632] focus-visible:ring-white focus-visible:ring-offset-[#9f3632]';

export function AppointmentSummary({
  kicker,
  title,
  rows,
  note,
  calendar,
  actions = [],
}: {
  kicker?: string;
  title: string;
  rows: SummaryRow[];
  note?: string;
  calendar?: CalendarLinks;
  actions?: PageAction[];
}) {
  return (
    <section className="@container">
      <RedBox kicker={kicker} title={title}>
        <dl className="grid gap-5 @xl:grid-cols-2 @3xl:grid-cols-4">
          {rows.map((row) => (
            <div key={row.label}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-white/75">
                {row.label}
              </dt>
              <dd className="mt-1 text-lg font-bold leading-snug">{row.value}</dd>
              {Boolean(row.detail) && (
                <dd className="mt-0.5 text-sm text-white/85">{row.detail}</dd>
              )}
            </div>
          ))}
        </dl>
        {Boolean(note) && <p className="mt-6 max-w-2xl text-sm text-white/85">{note}</p>}
        {(calendar != null || actions.length > 0) && (
          <div className="mt-8 flex flex-wrap gap-3">
            {calendar != null && (
              <>
                <ButtonLink
                  className={DOWNLOAD_BUTTON}
                  href={calendar.googleHref}
                  rel="noopener"
                  shape="pill"
                  size="small"
                  target="_blank"
                  variant="ghost"
                >
                  Add to Google Calendar
                </ButtonLink>
                <ButtonLink
                  className={DOWNLOAD_BUTTON}
                  download={calendar.icsFileName}
                  href={calendar.icsHref}
                  shape="pill"
                  size="small"
                  variant="ghost"
                >
                  Download for Apple or Outlook (.ics)
                </ButtonLink>
              </>
            )}
            <Actions actions={actions} onRed />
          </div>
        )}
      </RedBox>
    </section>
  );
}
