import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { REMODEL_OPTIONS } from '@/vibes/soul/sections/landing/remodel-form';
import { RemodelHero } from '@/vibes/soul/sections/landing/remodel-hero';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// The "Kitchen Remodelling" ad landing page, ported from the Astro project
// (Express-Kitchen/src/pages/kitchen-remodelling.astro): one screen with the booking form and
// a scrolling kitchen gallery, then the footer. Same URL the ads use; the BigCommerce copy is
// hidden and the path is code-owned (proxies/with-routes.ts). Cut over 31 Dec 2026.
export const metadata: Metadata = codePageMeta('/kitchen-remodelling', {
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
        designers={{ src: '/images/landing/remodel/designers.png', width: 390, height: 34 }}
        form="lp-kitchen-remodelling"
        formTitle="Book your FREE Kitchen Design Consult"
        media={{ kind: 'gallery', folder: 'remodel', width: 198, height: 255 }}
        headline="Plan your remodel with a real designer. Free, no obligation."
        image={{
          src: '/images/landing/consult/consultation.webp',
          width: 584,
          height: 275,
          alt: 'Kitchen design consultation',
        }}
        logoHref="/cabinets/assembled-cabinets"
        next="/cabinets/assembled-cabinets"
        options={REMODEL_OPTIONS}
        source="Kitchen Remodeling Landing Page"
        subheadline="Sit down with an Express Kitchens designer — at home or virtually — and plan around your space, your style, and your budget."
        submitLabel="Book My Free Consult"
      />
      <LandingFooter social={social} />
    </>
  );
}
