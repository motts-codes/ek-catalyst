import { CalendarDays, CalendarPlus, Clock, Download, MapPin, User, Video } from 'lucide-react';

import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { RedBox } from '@/vibes/soul/sections/page-kit';
import { Actions, type PageAction } from '@/vibes/soul/sections/page-kit/actions';
import { Image } from '~/components/image';

// The appointment the visitor just asked for, repeated on the confirmation page: the details as
// a list with icons on the left, the two ways to put it in a calendar on the right. Presentation
// only; the page builds the rows and the calendar links.
export type SummaryIcon = 'showroom' | 'video' | 'person' | 'day' | 'time';

export interface SummaryRow {
  icon: SummaryIcon;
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

const ICONS = {
  showroom: MapPin,
  video: Video,
  person: User,
  day: CalendarDays,
  time: Clock,
};

const ON_RED_BUTTON =
  'transition-colors [--button-ghost-background-hover:white] [--button-ghost-border:rgb(255_255_255/0.3)] [--button-ghost-text:white] hover:[--button-ghost-border:white] hover:[--button-ghost-text:#9f3632] focus-visible:ring-white focus-visible:ring-offset-[#9f3632]';

export function AppointmentSummary({
  kicker,
  title,
  rows,
  note,
  calendar,
  actions = [],
  headingLevel = 'h2',
  illustration,
}: {
  kicker?: string;
  title: string;
  /** `h1` when the panel is the first thing on the page. */
  headingLevel?: 'h1' | 'h2';
  /** A decorative picture under the calendar buttons (the calendar-and-clock render). */
  illustration?: { src: string; width: number; height: number };
  rows: SummaryRow[];
  note?: string;
  calendar?: CalendarLinks;
  actions?: PageAction[];
}) {
  return (
    <HomeSection compact={headingLevel !== 'h1'} openTop={headingLevel === 'h1'}>
      <RedBox headingLevel={headingLevel} kicker={kicker} title={title}>
        <div className="grid gap-10 @3xl:grid-cols-[3fr_2fr] @3xl:gap-14">
          <div>
            <dl className="divide-y divide-white/15">
              {rows.map((row) => {
                const Icon = ICONS[row.icon];

                return (
                  <div className="flex gap-4 py-4 first:pt-0 last:pb-0" key={row.label}>
                    <span
                      aria-hidden
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15"
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                    </span>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-white/75">
                        {row.label}
                      </dt>
                      <dd className="mt-0.5 text-lg font-bold leading-snug">{row.value}</dd>
                      {Boolean(row.detail) && (
                        <dd className="mt-0.5 text-sm text-white/85">{row.detail}</dd>
                      )}
                    </div>
                  </div>
                );
              })}
            </dl>
            {actions.length > 0 && <Actions actions={actions} className="mt-8" onRed />}
          </div>
          {calendar != null && (
            <div className="@3xl:border-l @3xl:border-white/15 @3xl:pl-10">
              <h3 className="text-base font-bold">Add it to your calendar</h3>
              {Boolean(note) && <p className="mt-1.5 text-sm text-white/85">{note}</p>}
              <div className="mt-5 flex flex-col items-start gap-3">
                <ButtonLink
                  className={ON_RED_BUTTON}
                  href={calendar.googleHref}
                  rel="noopener"
                  shape="pill"
                  size="small"
                  target="_blank"
                  variant="ghost"
                >
                  <span className="inline-flex items-center gap-2">
                    <CalendarPlus aria-hidden className="h-4 w-4" strokeWidth={2} />
                    Add to Google Calendar
                  </span>
                </ButtonLink>
                <ButtonLink
                  className={ON_RED_BUTTON}
                  download={calendar.icsFileName}
                  href={calendar.icsHref}
                  shape="pill"
                  size="small"
                  variant="ghost"
                >
                  <span className="inline-flex items-center gap-2">
                    <Download aria-hidden className="h-4 w-4" strokeWidth={2} />
                    Download for Apple or Outlook (.ics)
                  </span>
                </ButtonLink>
              </div>
              {illustration != null && (
                <Image
                  alt=""
                  aria-hidden
                  className="mt-8 hidden w-44 max-w-full drop-shadow-[0_18px_30px_rgba(0,0,0,0.25)] @3xl:block @5xl:w-52"
                  height={illustration.height}
                  src={illustration.src}
                  width={illustration.width}
                />
              )}
            </div>
          )}
        </div>
        {calendar == null && Boolean(note) && (
          <p className="mt-6 max-w-2xl text-sm text-white/85">{note}</p>
        )}
      </RedBox>
    </HomeSection>
  );
}
