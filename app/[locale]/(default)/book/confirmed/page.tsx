import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CardsRow } from '@/vibes/soul/sections/cards-row';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { AppointmentConfirmed } from '~/components/appointment-confirmed';
import { readAppointmentReceipt } from '~/lib/forms/appointment-receipt';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/book/confirmed', { robots: { index: false } });

export default async function BookConfirmed({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  const receipt = await readAppointmentReceipt();

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Showrooms', href: '/showrooms' },
          { label: 'Appointment requested', href: '/book/confirmed' },
        ]}
      />
      <AppointmentConfirmed kind="booking" receipt={receipt} />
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
