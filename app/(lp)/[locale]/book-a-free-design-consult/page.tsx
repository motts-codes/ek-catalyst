import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { BottomCta } from '@/vibes/soul/sections/landing/bottom-cta';
import { ConsultHero } from '@/vibes/soul/sections/landing/consult-hero';
import { LandingCounter } from '@/vibes/soul/sections/landing/counter';
import { CONSULT_FAQS, LandingFaqSection } from '@/vibes/soul/sections/landing/faq';
import { LandingFooter } from '@/vibes/soul/sections/landing/footer';
import { KitchenTransformation } from '@/vibes/soul/sections/landing/kitchen-transformation';
import { LandingNavbar } from '@/vibes/soul/sections/landing/navbar';
import { NotSeeingStyle } from '@/vibes/soul/sections/landing/not-seeing-style';
import { PhotoBanner } from '@/vibes/soul/sections/landing/photo-banner';
import { CONSULT_STEPS, ProcessSteps } from '@/vibes/soul/sections/landing/process-steps';
import { ServicesGrid } from '@/vibes/soul/sections/landing/services-grid';
import { LandingTestimonials } from '@/vibes/soul/sections/landing/testimonials';
import { getLandingSocialLinks } from '~/lib/landing/footer-data';
import { codePageMeta } from '~/lib/seo/social';

// The "Book a Free Design Consult" ad landing page, ported from the Astro project
// (Express-Kitchen/src/pages/book-a-design-consult.astro). Same URL the ads use; the
// BigCommerce copy is hidden and the path is code-owned (proxies/with-routes.ts). Approved and
// cut over 31 Dec 2026.
export const metadata: Metadata = codePageMeta('/book-a-free-design-consult', {
  title: 'Book a Free Design Consult | 3D Kitchen Design | Express Kitchens',
  description:
    'Book a FREE 3D kitchen design consult with Express Kitchens — virtual or at home. Sit down with an expert designer to plan your remodel around your space, style, and budget. No obligation.',
  robots: { index: false, follow: false },
});

export default async function BookADesignConsultLanding({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  const social = await getLandingSocialLinks();

  return (
    <>
      <LandingNavbar
        ctaHref="#book-consult"
        ctaLabel="Book free consult"
        logoHref="/cabinets/assembled-cabinets"
      />
      <ConsultHero
        form="lp-book-a-design-consult"
        next="/cabinets/assembled-cabinets"
        source="Kitchen Remodeling - Single Page"
      />
      <PhotoBanner
        headline={
          <>
            All-plywood assembled cabinets,
            <br />
            ready to ship in days — not months.
          </>
        }
        image="/images/landing/consult/kitchen-tr-banner.webp"
        subheadline="THOUGHTFULLY DESIGNED · ROBOTICALLY BUILT · EXPERTLY INSTALLED"
      />
      <LandingCounter />
      <KitchenTransformation />
      <ServicesGrid />
      <ProcessSteps steps={CONSULT_STEPS} />
      <LandingTestimonials showCta={false} />
      <NotSeeingStyle
        ctaLabel="Book a showroom visit →"
        description="Touch the finishes, open the soft-close drawers, and sit down with a designer. Choose a showroom in your consult and we'll confirm your nearest location."
        href="#book-consult"
        image="/images/landing/consult/km_banner_kitchen.webp"
        tagline="SEE IT IN PERSON?"
        title="6 showrooms across Connecticut"
        wide
      />
      <LandingFaqSection faqs={CONSULT_FAQS} />
      <BottomCta />
      <LandingFooter social={social} />
    </>
  );
}
