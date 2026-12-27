import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CabinetFaq } from '@/vibes/soul/sections/cabinet-faq';
import { CategoryPoints } from '@/vibes/soul/sections/category-hero';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { FeatureRows } from '@/vibes/soul/sections/feature-rows';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { StepsAccordion } from '@/vibes/soul/sections/page-kit/steps-accordion';
import { ProgramCards } from '@/vibes/soul/sections/program-cards';
import { StoryBand } from '@/vibes/soul/sections/story-band';
import { Link } from '~/components/link';
import {
  BUILDING_CLOSING,
  BUILDING_FAQ,
  BUILDING_HERO,
  BUILDING_POINTS,
  BUILDING_STEPS,
  CATEGORIES_SECTION,
  CATEGORY_ROWS,
  PHONE_ACTION,
  SIDING_NOTE,
  STEPS_SECTION,
  TRADE_BAND,
  TWO_WAYS,
  TWO_WAYS_SECTION,
} from '~/lib/pages/building-materials-content';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/building-materials');

// The Building Materials hub (windows, siding, interior doors), on the /cabinets and /mykitchen
// layout: story-band hero, points row, one feature row per category, the two ways to buy (online
// first, outlet second), four steps, a trade band, FAQ and the outlet closing. Copy:
// lib/pages/building-materials-content.ts (Arun's brief, 29 Nov 2026).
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
        actions={BUILDING_HERO.actions}
        description={BUILDING_HERO.description}
        headingLevel={1}
        image={BUILDING_HERO.image}
        imageHeight="medium"
        imageLabel={BUILDING_HERO.imageLabel}
        kicker={BUILDING_HERO.kicker}
        kickerIsHeading
        plate={false}
        split="even"
        title={BUILDING_HERO.title}
      />

      {/* 2 · Points row */}
      <CategoryPoints fine={BUILDING_POINTS.fine} points={BUILDING_POINTS.points} />

      {/* 3 · Shop by category */}
      <FeatureRows
        className="bg-[#fdf8f8]"
        id="categories"
        kicker={CATEGORIES_SECTION.kicker}
        rows={CATEGORY_ROWS}
        stacked
        title={CATEGORIES_SECTION.title}
      />

      {/* 4 · Two ways to buy: the tinted pair, as on /mykitchen, so copy never sits on a photo. */}
      <ProgramCards
        cards={TWO_WAYS}
        kicker={TWO_WAYS_SECTION.kicker}
        palette="bold"
        title={TWO_WAYS_SECTION.title}
      />

      {/* 5 · How it works */}
      <HomeSection kicker={STEPS_SECTION.kicker} tint title={STEPS_SECTION.title}>
        <StepsAccordion photoHeight="match" steps={BUILDING_STEPS} />
        <p className="mt-6 text-sm text-contrast-500">
          {SIDING_NOTE.text}{' '}
          <Link
            className="font-medium text-[var(--button-primary-background,#d90716)] underline-offset-4 hover:underline"
            href={SIDING_NOTE.link.href}
          >
            {SIDING_NOTE.link.label} →
          </Link>
        </p>
      </HomeSection>

      {/* 6 · For contractors: the compact band, as the accessories band on /cabinets. */}
      <StoryBand
        actions={TRADE_BAND.actions}
        description={TRADE_BAND.description}
        image={TRADE_BAND.image}
        imageHeight="wide"
        imageLabel={TRADE_BAND.imageLabel}
        imagePosition="left"
        kicker={TRADE_BAND.kicker}
        plate={false}
        title={TRADE_BAND.title}
      />

      {/* 7 · FAQ */}
      <CabinetFaq data={BUILDING_FAQ} />

      {/* 8 · Closing: the outlet, not the showroom list. Showrooms are for kitchens. */}
      <ClosingBand
        description={BUILDING_CLOSING.description}
        phone={PHONE_ACTION}
        primary={BUILDING_CLOSING.primary}
        tint
        title={BUILDING_CLOSING.title}
      />
    </>
  );
}
