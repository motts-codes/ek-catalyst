import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { RemodelHero } from '@/vibes/soul/sections/landing/remodel-hero';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// The "Windows for Contractors" ad landing page, ported from the Astro project
// (Express-Kitchen/src/pages/windows-contractor.astro): the red one-screen template with the
// contractor-pricing form and a scrolling gallery of window styles. Same URL the ads use; the
// BigCommerce copy is hidden and the path is code-owned (proxies/with-routes.ts). Cut over 31 Dec 2026.
export const metadata: Metadata = codePageMeta('/trade-windows', {
  title: 'Windows for Contractors | Order Today, Same Day Pickup | Express Kitchens',
  description:
    'Order windows today with same day pickup for contractors at Express Kitchens. 1000s of styles and 10,000+ in stock at the factory outlet.',
  robots: { index: false, follow: false },
});

export default async function TradeWindowsLanding({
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
        form="lp-trade-windows"
        formTitle="Lock in pricing for your next bid"
        media={{ kind: 'gallery', folder: 'windows', width: 248, height: 319 }}
        headline="Your competition is still waiting on their supplier."
        logoHref="/windows"
        next="/windows"
        options={[{ value: 'Get a Callback', checked: true }, { value: 'Visit Factory Outlet' }]}
        reasons={[
          '10,000+ in stock',
          '100s of styles',
          'Same-day pickup',
          'Contractor pricing',
          'Volume discounts',
          'Rewards on repeat orders',
        ]}
        source="Windows Contractor Landing Page"
        subheadline={
          <>
            They&apos;re waiting 8 weeks on a special order. You can pick up any of our hundreds of
            in-stock styles today,{' '}
            <strong className="tr-subheadline-strong">starting at $279</strong>.
          </>
        }
        submitLabel="Get Contractor Pricing"
      />
      <LandingFooter social={social} />
    </>
  );
}
