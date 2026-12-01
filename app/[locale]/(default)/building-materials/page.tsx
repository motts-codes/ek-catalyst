import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CabinetFaq } from '@/vibes/soul/sections/cabinet-faq';
import { CategoryPoints } from '@/vibes/soul/sections/category-hero';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { FeatureRows } from '@/vibes/soul/sections/feature-rows';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit';
import { StepsAccordion } from '@/vibes/soul/sections/page-kit/steps-accordion';
import { ProgramSplit } from '@/vibes/soul/sections/program-split';
import { StoryBand } from '@/vibes/soul/sections/story-band';
import { Link } from '~/components/link';
import {
  BM_CLOSING,
  BM_FAQ,
  BM_HERO,
  BM_POINTS,
  BM_STEPS,
  CATEGORY_ROWS,
  SHOP_SECTION,
  SIDING_NOTE,
  STEPS_SECTION,
  TRADE_BAND,
  TWO_WAYS,
  TWO_WAYS_SECTION,
} from '~/lib/pages/building-materials-content';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/building-materials');

// The Building Materials hub, on the /cabinets and /mykitchen layout: story-band hero, points row,
// one feature row per category, the two ways to buy (online first, the Factory Outlet second),
// four steps, the trade band, FAQ and the outlet closing. Copy: lib/pages/building-materials-content.
export default async function BuildingMaterials({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[{ label: 'Building materials', href: '/building-materials' }]}
      />

      {/* 1 · Hero */}
      <StoryBand
        actions={BM_HERO.actions}
        description={BM_HERO.description}
        headingLevel={1}
        image={BM_HERO.image}
        imageLabel={BM_HERO.imageLabel}
        kicker={BM_HERO.kicker}
        plate={false}
        split="even"
        title={BM_HERO.title}
      />

      {/* 2 · Points row */}
      <CategoryPoints fine={BM_POINTS.fine} points={BM_POINTS.points} />

      {/* 3 · Shop by category */}
      <FeatureRows
        className="bg-[#fdf8f8]"
        id="shop"
        kicker={SHOP_SECTION.kicker}
        rows={CATEGORY_ROWS}
        stacked
        title={SHOP_SECTION.title}
      />

      {/* 4 · Two ways to buy: online first, then the outlet. */}
      <ProgramSplit
        cards={TWO_WAYS}
        kicker={TWO_WAYS_SECTION.kicker}
        title={TWO_WAYS_SECTION.title}
      />

      {/* 5 · How it works, with the siding exception under the steps. */}
      <HomeSection kicker={STEPS_SECTION.kicker} tint title={STEPS_SECTION.title}>
        <StepsAccordion photoHeight="match" steps={BM_STEPS} />
        <p className="mt-6 text-sm text-contrast-500">
          {SIDING_NOTE.text}{' '}
          <Link
            className="font-semibold text-foreground underline-offset-4 hover:underline"
            href={SIDING_NOTE.link.href}
          >
            {SIDING_NOTE.link.label} →
          </Link>
        </p>
      </HomeSection>

      {/* 6 · For contractors: the compact band, as the cost band on /cabinets. */}
      <StoryBand
        actions={TRADE_BAND.actions}
        description={TRADE_BAND.description}
        image={TRADE_BAND.image}
        imageHeight="short"
        imageLabel={TRADE_BAND.imageLabel}
        imagePosition="left"
        kicker={TRADE_BAND.kicker}
        plate={false}
        title={TRADE_BAND.title}
        tone="red"
      />

      {/* 7 · FAQ */}
      <CabinetFaq data={BM_FAQ} />

      {/* 8 · Closing: the outlet, not the showroom list (showrooms are for kitchens). */}
      <ClosingBand
        description={BM_CLOSING.description}
        phone={BM_CLOSING.phone}
        primary={BM_CLOSING.primary}
        tint
        title={BM_CLOSING.title}
      />
    </>
  );
}
