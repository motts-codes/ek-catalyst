import { AppointmentSummary, SummaryRow } from '@/vibes/soul/sections/appointment-summary';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { designerDisplayName, DESIGNERS_BY_SHOWROOM } from '~/lib/appointment/api';
import {
  appointmentWindow,
  googleCalendarHref,
  icsDataUrl,
  longEasternDate,
} from '~/lib/appointment/calendar';
import { AppointmentReceipt } from '~/lib/forms/appointment-receipt';
import { directionsHref, getShowroom, showroomHref, VIRTUAL_CONSULT } from '~/lib/pages/showrooms';

// The top of a booking or consult confirmation page: the red "at a glance" card with the
// appointment the visitor just asked for, then the thank-you copy, with the wording following
// what was asked (a showroom visit or a video call, a time or "we'll call"). Without a receipt
// (a bookmark, a reload half an hour later) the plain hero with the generic copy stands in.
export type AppointmentKind = 'booking' | 'consult';

const ILLUSTRATION = { src: '/images/book/calendar-check.webp', width: 640, height: 617 };

// "Dan Czernicki" from the API name the lead carries; the name as given when it is not listed.
function designerLabel(showroomSlug: string, apiName: string): string {
  const designer = DESIGNERS_BY_SHOWROOM[showroomSlug]?.find((d) => d.name === apiName);

  return designer ? designerDisplayName(designer) : apiName;
}

interface Copy {
  kicker: string;
  title: string;
  thanks: string;
  /** Under the calendar buttons, or in their place when no time was picked. */
  note: { withTime: string; withoutTime: string };
  personLabel: string;
}

function copyFor(kind: AppointmentKind, video: boolean): Copy {
  if (kind === 'consult') {
    return {
      kicker: video ? 'Free design consult, by video' : 'Free design consult',
      title: 'Your consult is requested',
      thanks: video
        ? 'Thank you. A designer will call you within 1 business day to confirm the day and the time, and will send you the link for the call. Have a photo of the room and rough measurements ready to share on screen if you have them, or nothing at all.'
        : "Thank you. A designer will call you within 1 business day to confirm the day and the time. Until then, there's nothing you need to do. Bring a photo of the room, rough measurements if you have them, or nothing at all.",
      note: {
        withTime:
          'Hold the day now. The entry is easy to move if your designer suggests a different time.',
        withoutTime: 'Your designer will suggest a day and time when they call.',
      },
      personLabel: 'Designer',
    };
  }

  return {
    kicker: video ? 'Video appointment' : 'Showroom appointment',
    title: 'Your appointment is requested',
    thanks: video
      ? "Thanks. Your Project Manager will confirm the day and time by text and email within 1 business day, along with the link for the call, and you'll get a reminder the day before. Have a photo of your kitchen and rough measurements ready to share on screen if you have them, or nothing at all; either way you'll end the call with an itemized quote."
      : "Thanks. Your Project Manager will confirm the day and time by text and email within 1 business day, and you'll get a reminder the day before. Bring a photo of your kitchen and rough measurements if you have them, or nothing at all; either way you'll leave with an itemized quote.",
    note: {
      withTime:
        'Hold the day now. The entry is easy to move if your Project Manager suggests a different time.',
      withoutTime: 'Your Project Manager will suggest a day and time when they call.',
    },
    personLabel: 'Project Manager',
  };
}

function rowsFor(receipt: AppointmentReceipt, copy: Copy, video: boolean): SummaryRow[] {
  const showroom = getShowroom(receipt.showroom);
  const window = appointmentWindow(receipt.appointmentDate, receipt.time);
  const rows: SummaryRow[] = [];

  if (receipt.designer) {
    rows.push({
      icon: 'person',
      label: copy.personLabel,
      value: designerLabel(receipt.showroom, receipt.designer),
    });
  }

  if (video) {
    rows.push({
      icon: 'video',
      label: 'Format',
      value: 'Video call',
      detail: showroom ? `With our ${showroom.name} team` : undefined,
    });
  } else if (showroom) {
    rows.push({
      icon: 'showroom',
      label: 'Showroom',
      value: `${showroom.name} showroom`,
      detail: showroom.address,
    });
  }

  if (window) {
    rows.push({ icon: 'day', label: 'Date', value: longEasternDate(window.start) });
    rows.push({ icon: 'time', label: 'Time', value: receipt.time });
  }

  return rows;
}

function calendarFor(receipt: AppointmentReceipt, copy: Copy, video: boolean) {
  const window = appointmentWindow(receipt.appointmentDate, receipt.time);

  if (!window) return undefined;

  const showroom = getShowroom(receipt.showroom);
  const who = receipt.designer ? ` with ${designerLabel(receipt.showroom, receipt.designer)}` : '';
  const what =
    copy.personLabel === 'Designer' ? 'Free design consult' : 'Kitchen design appointment';
  const event = {
    title: `Express Kitchens ${what.toLowerCase()}${showroom ? ` – ${showroom.name}` : ''}`,
    description: `${what}${who}. Requested through expresskitchens.com; we confirm by text and email.${video ? ` Video consults run ${VIRTUAL_CONSULT.hours}.` : ' Bring a photo of your kitchen and rough measurements if you have them.'}`,
    location: video
      ? 'Video call with Express Kitchens'
      : (showroom?.address ?? 'Express Kitchens'),
    window,
  };

  return {
    googleHref: googleCalendarHref(event),
    icsHref: icsDataUrl(
      event,
      `${receipt.appointmentDate}-${receipt.showroom || 'ek'}@expresskitchens.com`,
    ),
    icsFileName: 'express-kitchens-appointment.ics',
  };
}

export function AppointmentConfirmed({
  kind,
  receipt,
}: {
  kind: AppointmentKind;
  receipt: AppointmentReceipt | null;
}) {
  const video = receipt?.format === 'video';
  const copy = copyFor(kind, video);
  const rows = receipt ? rowsFor(receipt, copy, video) : [];

  if (!receipt || rows.length === 0) {
    return <PageHero description={copy.thanks} kicker={copy.kicker} textOnly title={copy.title} />;
  }

  const showroom = getShowroom(receipt.showroom);
  const calendar = calendarFor(receipt, copy, video);
  const actions =
    showroom && !video
      ? [
          { label: 'Get directions', href: directionsHref(showroom.address) },
          { label: `About the ${showroom.name} showroom`, href: showroomHref(showroom.slug) },
        ]
      : [];

  return (
    <>
      <AppointmentSummary
        actions={actions}
        calendar={calendar}
        headingLevel="h1"
        illustration={ILLUSTRATION}
        kicker={copy.kicker}
        note={calendar ? copy.note.withTime : copy.note.withoutTime}
        rows={rows}
        title={copy.title}
      />
      <HomeSection tightTop>
        <p className="max-w-3xl text-sm leading-relaxed text-contrast-500 @xl:text-base">
          {copy.thanks}
        </p>
      </HomeSection>
    </>
  );
}
