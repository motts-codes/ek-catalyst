import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { type Field } from '@/vibes/soul/form/dynamic-form/schema';
import { CardsRow } from '@/vibes/soul/sections/cards-row';
import { LeadFormCard } from '@/vibes/soul/sections/lead-form-card';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { loadConsultSlots } from '~/lib/forms/appointment-slots';
import { bookingClosedDays } from '~/lib/forms/closed-days';
import { contactRows, SHOWROOM_OPTIONS } from '~/lib/forms/fields';
import { submitBookingLead } from '~/lib/forms/submit-lead';
import { type ShowroomClosure } from '~/lib/pages/showroom-closures';
import { getShowroomClosures } from '~/lib/pages/showroom-closures-data';
import { getShowroom } from '~/lib/pages/showrooms';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/book');

// The showroom first, then a day and a live open slot (lib/forms/appointment-slots.ts): the
// grid follows the showroom and the day, one column per Project Manager, and picking a cell
// names the Project Manager too. There is no "no preference" here: the appointment API books
// against one designer, so the visitor picks a cell.
function fields(showroom: string | undefined, closures: ShowroomClosure[]): Array<Field | Field[]> {
  return [
    {
      type: 'select',
      name: 'showroom',
      label: 'Which showroom?',
      required: true,
      options: SHOWROOM_OPTIONS,
      defaultValue: showroom,
    },
    {
      type: 'radio-group',
      name: 'format',
      label: 'Where would you like to meet?',
      required: true,
      options: [
        { label: 'In the showroom', value: 'showroom' },
        { label: 'On a video call', value: 'video' },
      ],
      // In the showroom is the usual answer, so it is picked for you (per EK, 26 Nov 2026).
      defaultValue: 'showroom',
    },
    {
      type: 'date',
      name: 'appointmentDate',
      label: 'Pick a date',
      required: true,
      // The visitor's own today, not the server's: no past days offered. Closed weekdays and
      // holidays are greyed out too, for the chosen showroom.
      minDate: 'today',
      ...bookingClosedDays(closures),
    },
    {
      type: 'slot-grid',
      name: 'time',
      label: 'Pick an open time (live from the calendar, ET)',
      required: true,
      requiredMessage: 'Please pick an open time',
      optionsFrom: ['showroom', 'appointmentDate'],
      designerField: 'designer',
    },
    { type: 'hidden', name: 'designer' },
    ...contactRows(),
    {
      type: 'checkbox-group',
      name: 'rooms',
      label: 'What are you planning?',
      required: true,
      // Order per EK (26 Nov 2026): Kitchen, Bath, Appliances, Closets, Windows.
      options: [
        { label: 'Kitchen', value: 'kitchen' },
        { label: 'Bath', value: 'bath' },
        { label: 'Appliances', value: 'appliances' },
        { label: 'Closets', value: 'closets' },
        { label: 'Windows', value: 'windows' },
      ],
    },
    {
      type: 'textarea',
      name: 'notes',
      label: 'Anything your Project Manager should know?',
    },
  ];
}

// One form in three steps: where (showroom, how you'd like to meet), when (date, time), then your
// details. The showroom is preselected when you arrive from a showroom page; a "Book with Dan"
// link also names Dan in the intro, and his column is right there in the grid.
export default async function Book({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ showroom?: string; pm?: string }>;
}) {
  const [{ locale }, { showroom, pm }, closures] = await Promise.all([
    params,
    searchParams,
    getShowroomClosures(),
  ]);

  setRequestLocale(locale);

  const chosen = showroom ? getShowroom(showroom) : undefined;
  // The Project Manager named in the link, if they really work at the chosen showroom.
  const chosenPm =
    chosen != null &&
    pm != null &&
    [chosen.pm.name, chosen.secondPm?.name].filter((name) => name != null).includes(pm)
      ? pm
      : undefined;

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Showrooms', href: '/showrooms' },
          { label: 'Book an appointment', href: '/book' },
        ]}
      />
      <LeadFormCard
        action={submitBookingLead}
        description={`${
          chosen
            ? `Book time with ${chosenPm ?? (chosen.secondPm ? `${chosen.pm.name} or ${chosen.secondPm.name}` : chosen.pm.name)} at our ${chosen.name} showroom. `
            : ''
        }Your Project Manager confirms by text and email within 1 business day. Times are Eastern.`}
        fields={fields(chosen?.slug, closures)}
        fine={
          <>
            The times shown are live from each Project Manager's calendar. Showrooms are closed on
            Sundays, and some on Mondays. If the slot you choose is taken before we confirm, your
            Project Manager will offer the nearest one.
          </>
        }
        id="book"
        image={{
          src: '/images/book/hero-door-samples-table.jpg',
          alt: 'A designer in a red top and a customer at a table, comparing door samples in white, sage, navy and walnut',
          fit: 'contain',
        }}
        imagePriority
        kicker="Schedule a showroom appointment"
        kickerIsHeading
        linkedDefaults={chosen ? ['showroom'] : undefined}
        optionLoaders={{ time: loadConsultSlots }}
        points={['60–90 minutes', 'No deposit', 'No obligation', 'Confirmed within 1 business day']}
        spacing="snug"
        steps={[
          { title: 'Where', names: ['showroom', 'format'] },
          { title: 'When', names: ['appointmentDate', 'time', 'designer'] },
          { title: 'About you', names: ['name', 'email', 'phone', 'zip', 'rooms', 'notes'] },
        ]}
        submitLabel="Book my appointment"
        title={chosen ? `Book a visit to ${chosen.name}` : 'Pick a day and a time'}
      />
      <CardsRow
        cards={[
          {
            title: 'Bring a photo',
            description:
              'Any angle, from your phone. It tells the designer more about your room than a sketch ever could.',
            image: {
              src: '/images/book/photo.webp',
              alt: 'Someone photographing their current kitchen on a phone',
            },
            imageLabel: 'A phone photo of a kitchen',
          },
          {
            title: 'Rough measurements help',
            description:
              'Corner to corner along each wall, and the ceiling height. Rough is absolutely fine; we check everything before you order.',
            image: {
              src: '/images/book/measure.webp',
              alt: 'A tape measure held along a wall, a sketch on a notepad below',
            },
            imageLabel: 'A tape measure along a wall',
          },
          {
            title: 'Or bring nothing at all',
            description:
              "If all you have is a feeling about what you want, that's a perfectly good place to start.",
            image: {
              src: '/images/book/inspiration.webp',
              alt: 'A phone showing a grid of saved kitchen photos',
            },
            imageLabel: 'Saved kitchen screenshots on a phone',
          },
        ]}
        imageStyle="plain"
        kicker="Before you come"
        title="Three things that make the visit better"
      />
    </>
  );
}
