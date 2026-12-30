import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { RemodelHero } from '@/vibes/soul/sections/landing/remodel-hero';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// The "Kitchen Remodelling" ad landing page, ported from the Astro project
// (Express-Kitchen/src/pages/kitchen-remodelling.astro): one screen with the booking form and
// a scrolling kitchen gallery, then the footer. Reviewed here; the ad URL
// /kitchen-remodelling/ still serves the BigCommerce copy until approved.
export const metadata: Metadata = codePageMeta('/lp/kitchen-remodelling', {
  title: 'Free Kitchen Design Consultation | Plan Your Remodel | Express Kitchens',
  description:
    'Book a FREE kitchen design consultation with Express Kitchens. Meet with our expert designers at home or virtually to plan your dream kitchen around your space, style, and budget.',
  robots: { index: false, follow: false },
});

export default async function KitchenRemodellingLanding({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  const social = await getLandingSocialLinks();

  return (
    <>
      <RemodelHero
        form="lp-kitchen-remodelling"
        next="/cabinets/assembled-cabinets"
        source="Kitchen Remodeling Landing Page"
      />
      <LandingFooter social={social} />
    </>
  );
}
