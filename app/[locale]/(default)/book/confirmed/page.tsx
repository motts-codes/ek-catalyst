import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { AppointmentSummary, SummaryRow } from '@/vibes/soul/sections/appointment-summary';
import { CardsRow } from '@/vibes/soul/sections/cards-row';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { designerDisplayName, DESIGNERS_BY_SHOWROOM } from '~/lib/appointment/api';
import {
  appointmentWindow,
  googleCalendarHref,
  icsDataUrl,
  longEasternDate,
} from '~/lib/appointment/calendar';
import { AppointmentReceipt, readAppointmentReceipt } from '~/lib/forms/appointment-receipt';
import { directionsHref, getShowroom, showroomHref, VIRTUAL_CONSULT } from '~/lib/pages/showrooms';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/book/confirmed', { robots: { index: false } });

const THANKS =
  "Thanks. Your Project Manager will confirm the day and time by text and email within 1 business day, and you'll get a reminder the day before. Bring a photo of your kitchen and rough measurements if you have them, or nothing at all; either way you'll leave with an itemized quote.";

// "Dan Czernicki" from the API name the lead carries; the name as given when it is not on the list.
function designerLabel(showroomSlug: string, apiName: string): string {
  const designer = DESIGNERS_BY_SHOWROOM[showroomSlug]?.find((d) => d.name === apiName);

  return designer ? designerDisplayName(designer) : apiName;
}

// The summary panel for what was just requested, or nothing when the visitor did not come from
// the form (a reload after half an hour, a bookmarked URL).
function summaryFor(receipt: AppointmentReceipt | null) {
  if (!receipt) return null;

  const showroom = getShowroom(receipt.showroom);
  const video = receipt.format === 'video';
  const window = appointmentWindow(receipt.appointmentDate, receipt.time);
  const rows: SummaryRow[] = [];

  if (receipt.designer) {
    rows.push({
      icon: 'person',
      label: 'Project Manager',
      value: designerLabel(receipt.showroom, receipt.designer),
    });
  }

  if (showroom) {
    rows.push(
      video
        ? {
            icon: 'video',
            label: 'Format',
            value: 'Video call',
            detail: `With our ${showroom.name} team`,
          }
        : {
            icon: 'showroom',
            label: 'Showroom',
            value: `${showroom.name} showroom`,
            detail: showroom.address,
          },
    );
  }

  if (window) {
    rows.push({ icon: 'day', label: 'Date', value: longEasternDate(window.start) });
    rows.push({ icon: 'time', label: 'Time', value: receipt.time });
  }

  if (rows.length === 0) return null;

  const where = video
    ? 'Video call with Express Kitchens'
    : (showroom?.address ?? 'Express Kitchens');
  const who = receipt.designer ? ` with ${designerLabel(receipt.showroom, receipt.designer)}` : '';
  const event = window
    ? {
        title: `Express Kitchens appointment${showroom ? ` – ${showroom.name}` : ''}`,
        description: `Kitchen design appointment${who}. Requested through expresskitchens.com; your Project Manager confirms by text and email. Bring a photo of your kitchen and rough measurements if you have them.${video ? ` Video consults run ${VIRTUAL_CONSULT.hours}.` : ''}`,
        location: where,
        window,
      }
    : null;
  const calendar = event
    ? {
        googleHref: googleCalendarHref(event),
        icsHref: icsDataUrl(
          event,
          `${receipt.appointmentDate}-${receipt.showroom}@expresskitchens.com`,
        ),
        icsFileName: 'express-kitchens-appointment.ics',
      }
    : undefined;
  const actions =
    showroom && !video
      ? [
          { label: 'Get directions', href: directionsHref(showroom.address) },
          { label: `About the ${showroom.name} showroom`, href: showroomHref(showroom.slug) },
        ]
      : [];

  return (
    <AppointmentSummary
      actions={actions}
      calendar={calendar}
      headingLevel="h1"
      illustration={{ src: '/images/book/calendar-check.webp', width: 640, height: 617 }}
      kicker="Showroom appointment"
      note={
        window
          ? 'Hold the day now. The entry is easy to move if your Project Manager suggests a different time.'
          : 'Your Project Manager will suggest a day and time when they call.'
      }
      rows={rows}
      title="Your appointment is requested"
    />
  );
}

export default async function BookConfirmed({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  const summary = summaryFor(await readAppointmentReceipt());

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Showrooms', href: '/showrooms' },
          { label: 'Appointment requested', href: '/book/confirmed' },
        ]}
      />
      {summary ?? (
        <PageHero
          description={THANKS}
          kicker="Showroom appointment"
          textOnly
          title="Your appointment is requested"
        />
      )}
      {summary != null && (
        <HomeSection tightTop>
          <p className="max-w-3xl text-sm leading-relaxed text-contrast-500 @xl:text-base">
            {THANKS}
          </p>
        </HomeSection>
      )}
      <CardsRow
        cards={[
          {
            title: 'Measure your walls',
            description:
              'Twenty minutes with a tape measure means the plan you leave with is closer to final.',
            href: '/resources/measuring-guide',
            ctaLabel: 'Measuring guide',
            image: {
              src: '/images/book/measure.webp',
              alt: 'Hands stretching a tape measure into the corner of a kitchen wall, a sketch on the counter',
            },
          },
          {
            title: 'Narrow the finishes',
            description:
              'Have a look at the collections first so the showroom visit starts with three doors rather than thirty.',
            href: '/cabinets/assembled-cabinets',
            ctaLabel: 'Browse the collections',
            image: {
              src: '/images/book/inspiration.webp',
              alt: 'A hand holding a phone showing a grid of saved kitchen photos, a bright kitchen behind',
            },
          },
          {
            title: 'Get a rough number',
            description:
              'Two minutes with the estimator and you’ll know what range to expect before you sit down.',
            href: '/mykitchen/price-my-kitchen',
            ctaLabel: 'Price my kitchen',
            image: {
              src: '/images/home/ways/estimator.webp',
              alt: 'A couple at their kitchen island, checking a price range on a phone',
            },
          },
        ]}
        columns={3}
        ctaStyle="link"
        imageStyle="plain"
        kicker="Before you come in"
        tint
        title="Three things that make the visit count"
      />
    </>
  );
}
