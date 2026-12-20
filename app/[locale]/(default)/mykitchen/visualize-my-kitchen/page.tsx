import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';

import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { LinkCards, PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { FREE_DESIGN_HREF, SAMPLES_HREF, SHOWROOMS } from '~/lib/home/home-content';
import { pageMeta } from '~/lib/seo/page-meta';

// Parked 20 Dec 2026 (Arun): the visualizer is about two months out, so the page is withdrawn
// (404, noindex, out of the sitemaps) but the design below is kept as the backup. To bring it
// back set VISUALIZER_LIVE=1 in the environment (or delete this gate) and drop the exclusions
// in lib/seo/sitemap.ts + lib/pages/sitemap.ts.
const VISUALIZER_LIVE = process.env.VISUALIZER_LIVE === '1';

export const metadata: Metadata = pageMeta('/mykitchen/visualize-my-kitchen', {
  robots: VISUALIZER_LIVE ? undefined : { index: false, follow: false },
});

// Reserved for the third-party visualizer embed (final phase). Until it's chosen, this page
// sends people to the two things that answer the same question today.
export default async function Visualizer({ params }: { params: Promise<{ locale: string }> }) {
  if (!VISUALIZER_LIVE) notFound();

  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Explore', href: '/mykitchen' },
          { label: 'Visualizer', href: '/mykitchen/visualize-my-kitchen' },
        ]}
      />
      <PageHero
        description="We're building a tool that lets you try our finishes on a photo of your own kitchen. It isn't ready yet, and we'd rather tell you that than show you something half-done. In the meantime, the two links below answer the same question: the gallery shows every finish in real rooms, and a free sample door shows it in your light."
        kicker="Visualizer"
        kickerIsHeading
        textOnly
        title="See a finish in your room"
      />
      <LinkCards
        cards={[
          {
            title: 'See our best-selling kitchens',
            description:
              'Real rooms, named collections and finishes, so you can find the look you’re after and see what it’s made of.',
            href: '/inspiration/best-sellers',
            linkLabel: 'Browse the gallery',
          },
          {
            title: 'Order a sample door',
            description:
              'Your first two quarter doors are free with the code FREESAMPLES. Nothing beats the real finish on your own counter.',
            href: SAMPLES_HREF,
            linkLabel: 'Order free samples',
          },
        ]}
        columns={2}
      />
      <ClosingBand
        primary={{ label: 'Free design consult', href: FREE_DESIGN_HREF }}
        showrooms={SHOWROOMS}
      />
    </>
  );
}
