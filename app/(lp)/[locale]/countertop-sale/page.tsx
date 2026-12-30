import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { RemodelHero } from '@/vibes/soul/sections/landing/remodel-hero';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// "The Big Countertop Sale" ad landing page, ported from the Astro project
// (Express-Kitchen/src/pages/countertop-sale.astro): the one-screen template on a dark stone
// photo, the offer badge, the prices graphic, the claim form (thanks in place, no thank-you
// page) and a looping kitchen clip. Copy and prices are the old page's own; the offer end date
// is Feb 28 (Arun, 31 Dec 2026). Same URL the ads use; the BigCommerce copy is hidden and the
// path is code-owned (proxies/with-routes.ts). Cut over 31 Dec 2026.
export const metadata: Metadata = codePageMeta('/countertop-sale', {
  title: 'The Big Countertop Sale - Granite $49.99 | Quartz $54.99 | Express Kitchens',
  description:
    'Limited time offer! Get gorgeous Granite countertops for $49.99 or luxury Quartz for $54.99 when you pair them with any $3,000 cabinet purchase. Offer ends Feb 28th!',
  robots: { index: false, follow: false },
});

export default async function CountertopSaleLanding({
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
        badge="LIMITED PERIOD OFFER | ENDS 28th FEB"
        dark
        figure={{
          src: '/images/landing/countertop/prices.svg',
          width: 300,
          height: 139,
          alt: 'Granite $49.99, Quartz $54.99 per square foot',
        }}
        form="lp-countertop-sale"
        formTitle="Don't Miss Out - Offer Ends Feb 28th!"
        headline={
          <>
            Real Stone. <span className="tr-red-text">Unreal Price.</span>
          </>
        }
        logo={{ src: '/images/landing/countertop/ek-logo-white-red.png', width: 331, height: 48 }}
        logoHref="/"
        namePlaceholder="Name*"
        media={{
          kind: 'video',
          src: '/videos/landing/countertop.webm',
          poster: '/images/landing/countertop/poster.webp',
        }}
        options={[
          { value: 'Callback', label: 'Call me back', checked: true },
          { value: 'Visit Showroom', label: "I'd like to visit a showroom" },
          { value: 'Design Consult', label: 'Book a free design consult' },
        ]}
        radioHeader="Select one"
        source="The Big Countertop Sale"
        subheadline="Gorgeous granite or luxury quartz at prices no one else can match — with any $3,000 cabinet purchase."
        submitLabel="Claim My Offer"
        submittedLabel="Send My Info"
      />
      <LandingFooter social={social} />
    </>
  );
}
