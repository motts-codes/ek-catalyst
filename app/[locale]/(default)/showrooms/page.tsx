import { ClipboardList, CreditCard, DollarSign, Ruler } from 'lucide-react';
import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CardsRow } from '@/vibes/soul/sections/cards-row';
import { CategoryHero } from '@/vibes/soul/sections/category-hero';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { FinePrint, Prose } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { ShowroomCards } from '@/vibes/soul/sections/page-kit/showrooms';
import { ShowroomLocator } from '@/vibes/soul/sections/showroom-locator';
import { WebPageSchema } from '~/components/seo/web-page-schema';
import { rememberShowroomZip } from '~/lib/delivery/remember-showroom-zip';
import { getDeliveryZip } from '~/lib/delivery/zip';
import {
  FREE_DESIGN_HREF,
  SAMPLES_HREF,
  SHOWROOMS as SHOWROOM_LINKS,
} from '~/lib/home/home-content';
import { getShowroomClosures } from '~/lib/pages/showroom-closures-data';
import { showroomHref, SHOWROOMS } from '~/lib/pages/showrooms';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/showrooms');

export default async function Showrooms({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  // The utility bar's delivery ZIP pre-fills the showroom search; a ZIP searched here is remembered.
  const [deliveryZip, closures] = await Promise.all([getDeliveryZip(), getShowroomClosures()]);

  return (
    <>
      <PageBreadcrumbs breadcrumbs={[{ label: 'Showrooms', href: '/showrooms' }]} />
      <WebPageSchema
        items={SHOWROOMS.map((s) => ({
          name: `Express Kitchens ${s.name}`,
          path: showroomHref(s.slug),
        }))}
        name="Express Kitchens showrooms"
        path="/showrooms"
        type="CollectionPage"
      />
      <CategoryHero
        actions={[
          { label: 'Book a visit', href: '/book' },
          { label: 'See the locations', href: '#locations' },
        ]}
        description="Walk through full kitchens, hold the doors, and get your kitchen priced by a designer while you're there. Free, and walk-ins are welcome."
        eyebrow="Six showrooms across Connecticut"
        eyebrowIsHeading
        // One of the client's family collages, as on the showroom pages (18 Dec 2026).
        image={{
          src: '/images/showrooms/hero-families-3.webp',
          alt: 'A collage of families cooking, baking and laughing together in their kitchens',
        }}
        promises={[
          { icon: 'design', label: 'Free design consult' },
          { icon: 'door', label: 'Full kitchens on display' },
          { icon: 'walk', label: 'Walk-ins welcome' },
        ]}
        promisesLayout="row"
        tall
        title="Come and see your kitchen before you buy it"
        tone="deep-red"
      />
      <CardsRow
        cardBorder="red"
        cards={[
          {
            icon: ClipboardList,
            title: 'Leave with a quote',
            description: 'An itemized price, RTA and assembled, in about an hour.',
          },
          {
            icon: DollarSign,
            title: 'Price match',
            description:
              "Bring a competitor quote of $3,000+ for Star cabinets or countertops. We'll beat it, or give you a $500 credit.",
          },
          {
            icon: CreditCard,
            title: 'Financing',
            description: 'Spread the cost with GreenSky. Apply with your Project Manager.',
          },
          {
            icon: Ruler,
            title: 'Measuring',
            description: "We'll measure your kitchen for $85 (CT and greater-CT zip codes).",
          },
        ]}
        className="[&>div]:pb-2"
        columns={4}
        description="Four things that make the trip worth it."
        hideImages
        kicker="Why visit"
        title="What you get in a showroom"
      />
      <FinePrint className="[&>div]:pt-0" variant="plain">
        Price match and financing aren't available online or at our Factory Outlet.
      </FinePrint>
      <ShowroomLocator
        closures={closures}
        initialZip={deliveryZip?.zip}
        onRememberZip={rememberShowroomZip}
        showrooms={SHOWROOMS}
        token={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
      />
      <ShowroomCards
        bookHref="/book"
        id="showroom-cards"
        showrooms={SHOWROOMS}
        title="Find the showroom nearest you"
      />
      <Prose
        actions={[
          { label: 'Book a free design consult', href: FREE_DESIGN_HREF, primary: true },
          { label: 'Order a sample door', href: SAMPLES_HREF, style: 'outline' },
        ]}
        body={[
          'Video consults in every state, Tuesday – Saturday, 9 AM – 5 PM ET. Send your measurements and photos, and get the same itemized quote.',
        ]}
        image={{
          src: '/images/home/ways/design-consult.webp',
          alt: 'A designer on a video call with a couple, their kitchen plan and door samples on her laptop',
        }}
        imagePosition="right"
        kicker="Can't get to a showroom?"
        tint
        title="Plan it from your kitchen table instead"
      />
      <ClosingBand
        primary={{ label: 'Free design consult', href: FREE_DESIGN_HREF }}
        showrooms={SHOWROOM_LINKS}
      />
    </>
  );
}
