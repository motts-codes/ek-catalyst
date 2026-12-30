import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { FreedomSaleHero } from '@/vibes/soul/sections/landing/freedom-sale-hero';
import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// The "Freedom Sale" ad landing page, ported from the Astro project
// (Express-Kitchen/src/pages/freedom-sale.astro). The old page's Barcelona cards are left out
// (discontinued line); Northampton RTA and Assembled remain. Reviewed here; the ad URL
// /freedom-sale/ still serves the BigCommerce copy until approved.
export const metadata: Metadata = codePageMeta('/lp/freedom-sale', {
  title: 'Freedom Sale | 30% off Northampton Cabinets | Express Kitchens',
  description:
    'Limited time Freedom Sale at Express Kitchens. Special offers on kitchen cabinets and countertops.',
  robots: { index: false, follow: false },
});

export default async function FreedomSaleLanding({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  const social = await getLandingSocialLinks();

  return (
    <>
      <FreedomSaleHero
        cards={[
          {
            image: '/images/landing/freedom/cab-1.png',
            title: 'NORTHAMPTON',
            subtitle: 'RTA Cabinets',
            href: '/cabinets/rta-cabinets/northampton',
          },
          {
            image: '/images/landing/freedom/cab-2.png',
            title: 'NORTHAMPTON',
            subtitle: 'Assembled Cabinets',
            href: '/cabinets/assembled-cabinets/northampton',
          },
        ]}
        headline="THE WAIT IS OVER!"
        note="Please Note: Offer valid on online purchases only"
      />
      <LandingFooter social={social} />
    </>
  );
}
