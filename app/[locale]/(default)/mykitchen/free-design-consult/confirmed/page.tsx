import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CardsRow } from '@/vibes/soul/sections/cards-row';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { SAMPLES_HREF } from '~/lib/home/home-content';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/mykitchen/free-design-consult/confirmed', {
  robots: { index: false },
});

export default async function FreeDesignConfirmed({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Free design consult', href: '/mykitchen/free-design-consult' },
          { label: 'Requested', href: '/mykitchen/free-design-consult/confirmed' },
        ]}
      />
      <PageHero
        actions={[
          { label: 'Order free samples', href: SAMPLES_HREF, primary: true },
          {
            label: 'See our best-selling kitchens',
            href: '/inspiration/best-sellers',
            style: 'outline',
          },
        ]}
        description="Thank you. A designer will call you within 1 business day to confirm the day, the time and the way you'd like to meet. Until then, there's nothing you need to do. Bring a photo of the room, rough measurements if you have them, or nothing at all."
        kicker="Request received"
        textOnly
        title="Your consult is on its way"
      />
      <CardsRow
        cards={[
          {
            title: 'A photo of the room',
            description: 'Any angle, from your phone. It tells the designer more than a sketch.',
            image: {
              src: '/images/pages/design-consult/phone-photo.jpg',
              alt: 'A hand photographing a kitchen with a phone',
            },
            imageLabel: 'A phone photo of a kitchen',
          },
          {
            title: 'Rough wall lengths',
            description: 'Corner to corner with a tape measure. Twenty minutes, and rough is fine.',
            image: {
              src: '/images/pages/design-consult/tape-measure-wall.jpg',
              alt: 'A tape measure stretched along a kitchen wall',
            },
            imageLabel: 'A tape measure along a wall',
          },
          {
            title: 'Anything you have saved',
            description: 'Screenshots, a color, a kitchen you liked. It gives us a starting point.',
            image: {
              src: '/images/pages/design-consult/saved-screenshots.jpg',
              alt: 'A phone showing saved kitchen photos',
            },
            imageLabel: 'Saved kitchen screenshots on a phone',
          },
        ]}
        imageStyle="plain"
        kicker="Before the consult"
        numbered
        tint
        title="Three things that make it better"
      />
    </>
  );
}
