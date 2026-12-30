import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { LandingContactSection } from '@/vibes/soul/sections/landing/contact-section';
import { LandingCounter } from '@/vibes/soul/sections/landing/counter';
import { LandingFaqSection } from '@/vibes/soul/sections/landing/faq';
import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { LandingHero } from '@/vibes/soul/sections/landing/hero';
import { KitchenTransformation } from '@/vibes/soul/sections/landing/kitchen-transformation';
import { LandingNavbar } from '@/vibes/soul/sections/landing/navbar';
import { NotSeeingStyle } from '@/vibes/soul/sections/landing/not-seeing-style';
import { PopularStyles } from '@/vibes/soul/sections/landing/popular-styles';
import { ProcessSteps } from '@/vibes/soul/sections/landing/process-steps';
import { LandingTestimonials } from '@/vibes/soul/sections/landing/testimonials';
import { getLandingAssembledLines } from '~/lib/landing/assembled-lines';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// The "Shop Online Assembled Cabinets" ad landing page, ported from the Astro project EK ran on
// the Stencil store (Express-Kitchen/src/pages/assembled-cabinets-lp). Same copy and styling;
// the sections are shared with the other landing pages. Same URL the ads use; the BigCommerce
// copy of the page is hidden and the path is code-owned (proxies/with-routes.ts), so the proxy
// never asks BigCommerce for it. Approved and cut over 30 Dec 2026.
export const metadata: Metadata = codePageMeta('/shop-assembled-cabinets-lp', {
  title: 'Shop Online Assembled Cabinets - Express Kitchens',
  description:
    "The kitchen you've always pictured, without the stress, the wait, or the price you were dreading.",
  robots: { index: false, follow: false },
});

export default async function AssembledCabinetsLanding({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  const [lines, social] = await Promise.all([getLandingAssembledLines(), getLandingSocialLinks()]);

  return (
    <>
      <LandingNavbar ctaHref="#productSection" ctaLabel="Shop Assembled Cabinets" />
      <LandingHero
        ctaHref="#productSection"
        ctaLabel="Shop Cabinets"
        description={
          <>
            The kitchen you&apos;ve always pictured, without
            <br /> the stress, the wait, or the price you were dreading.
          </>
        }
        pills={[
          { label: 'Thoughtfully designed', tone: 'cream' },
          { label: 'Robotically Built', tone: 'blue' },
          { label: 'Expertly Installed', tone: 'pink' },
        ]}
        poster="/images/landing/ek_hero_video_frame.webp"
        title={
          <>
            <span className="ek-text-red">Buy Assembled Cabinets,</span>
            <br />
            minus the gamble.
          </>
        }
        video="/videos/landing/ek_hero_video.webm"
      />
      <LandingCounter />
      <KitchenTransformation />
      <LandingTestimonials />
      <ProcessSteps />
      <PopularStyles lines={lines} />
      <NotSeeingStyle />
      <LandingFaqSection />
      <LandingContactSection
        form="lp-assembled-cabinets"
        source="EK Landing Page – Assembled Cabinets"
      />
      <LandingFooter social={social} />
    </>
  );
}
