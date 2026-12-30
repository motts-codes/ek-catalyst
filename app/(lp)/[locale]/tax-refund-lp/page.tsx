import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { TaxRefundHero } from '@/vibes/soul/sections/landing/tax-refund-hero';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// The "Tax Refund Special" ad landing page, ported from the Astro project
// (Express-Kitchen/src/pages/tax-refund.astro; the -nogtag twin was the same page without GTM,
// which is consent-gated here anyway, so /tax-refund-nogtag renders this same page). Same URLs
// the ads use; the BigCommerce copies are hidden and the paths are code-owned. Cut over 31 Dec 2026.
export const metadata: Metadata = codePageMeta('/tax-refund-lp', {
  title: 'Tax Refund Special | New Kitchen by Next Week | Express Kitchens',
  description:
    'Put your tax refund to work: 50,000 all-plywood cabinets ready to ship at factory-direct prices, installed in days, not months.',
  robots: { index: false, follow: false },
});

export default async function TaxRefundLanding({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  const social = await getLandingSocialLinks();

  return (
    <>
      <TaxRefundHero form="lp-tax-refund" source="EK Landing Page – Tax Refund" />
      <LandingFooter social={social} />
    </>
  );
}
