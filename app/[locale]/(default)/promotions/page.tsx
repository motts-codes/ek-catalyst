import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { OfferStack, type OfferStackItem } from '@/vibes/soul/sections/offer-stack';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/promotions');

const DEC = 'Until December 31, 2026';
const BANNERS = '/images/offers/banners';

// The five current offers (Dec 2026 artwork; the free-appliance offer ended 31 Dec 2026), each as EK's banner in a card that links to its
// offer page. The banner text is pixels, so the card says the offer in words as well.
const OFFERS: OfferStackItem[] = [
  {
    title: 'Up to $500 toward your countertop',
    description:
      'With Star Cabinets purchases of $3,000 or more, and the full $500 from $5,000. It comes off your countertop quote.',
    ends: DEC,
    href: '/offers-countertop',
    banner: {
      src: `${BANNERS}/countertop-credit-dec26.webp`,
      width: 2079,
      height: 756,
      alt: 'Get up to $500 toward your countertop with qualifying Star Cabinets purchases of $3,000 or more. Get the full $500 on purchases of $5,000 or more. Valid through December 31, 2026.',
    },
    mobileBanner: {
      src: `${BANNERS}/countertop-credit-mobile-dec26.webp`,
      width: 1254,
      height: 1254,
    },
  },
  {
    title: 'Granite from $49.99, quartz from $59.99 a sq ft',
    description:
      'Start with $3,000 in cabinets, then pick from three granites and nine quartz colors at these prices.',
    ends: DEC,
    href: '/offers-countertop-pricing',
    banner: {
      src: `${BANNERS}/countertop-pricing-dec26.webp`,
      width: 2048,
      height: 768,
      alt: 'Granite or quartz? Explore countertop options with a cabinet purchase of $3,000 or more. Granite $49.99 per square foot, quartz $59.99 per square foot, conditions apply. Valid through December 31, 2026.',
    },
    mobileBanner: {
      src: `${BANNERS}/countertop-pricing-mobile-dec26.webp`,
      width: 1254,
      height: 1254,
    },
  },
  {
    title: "We'll beat any quote, or give you a $500 credit",
    description:
      'Bring a competitor quote of $3,000 or more to a showroom. We price the same kitchen with plywood boxes, soft-close hinges and full-extension glides, and beat it.',
    ends: DEC,
    href: '/price-match-guarantee',
    banner: {
      src: `${BANNERS}/price-match-dec26.webp`,
      width: 2079,
      height: 756,
      alt: "We'll beat any competitor quote of $3,000 or more, or give you a $500 credit. Before we match it, we upgrade you to all-plywood cabinets with soft-close hinges and full-extension glides at no charge. Valid through December 31, 2026.",
    },
    mobileBanner: {
      src: `${BANNERS}/price-match-mobile-dec26.webp`,
      width: 1254,
      height: 1254,
    },
  },
  {
    title: 'First 2 quarter-door samples free',
    description:
      'Hold the real door before you choose. Any collection, code FREESAMPLES at checkout, and the samples are yours to keep.',
    ends: DEC,
    href: '/offers-freesamples',
    banner: {
      src: `${BANNERS}/free-samples-dec26.webp`,
      width: 2079,
      height: 756,
      alt: 'Cabinet door samples. Quality you can hold before you choose. Your first 2 quarter-door samples are free with code FREESAMPLES. Valid through December 31, 2026.',
    },
    mobileBanner: {
      src: `${BANNERS}/free-samples-mobile-dec26.webp`,
      width: 1254,
      height: 1254,
    },
  },
  {
    title: 'All-plywood cabinets from $299 a month',
    description:
      'Finance your kitchen through GreenSky in any showroom, with plans from 9.99% APR and terms up to 180 months. Your designer shows you the monthly figure for your order.',
    href: '/financing',
    ctaLabel: 'How financing works',
    banner: {
      src: `${BANNERS}/financing-299.webp`,
      width: 2079,
      height: 756,
      alt: 'All-plywood cabinets starting at $299 a month.',
    },
  },
];

export default async function Promotions({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs breadcrumbs={[{ label: 'Promotions', href: '/promotions' }]} />
      <PageHero
        description="Five ways to get more kitchen for your money. Open any offer for the details and how to claim it."
        kicker="Promotions"
        kickerIsHeading
        textOnly
        title="Current offers"
      />
      <OfferStack offers={OFFERS} />
    </>
  );
}
