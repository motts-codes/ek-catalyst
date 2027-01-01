import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CabinetFaq } from '@/vibes/soul/sections/cabinet-faq';
import { CabinetFilterPanel } from '@/vibes/soul/sections/cabinet-filter-panel';
import { CabinetLineFilter } from '@/vibes/soul/sections/cabinet-line-filter';
import { CabinetLines } from '@/vibes/soul/sections/cabinet-lines';
import { ListingFiltersProvider } from '@/vibes/soul/sections/cabinet-lines/filters-visibility';
import { CabinetProgramContentSection } from '@/vibes/soul/sections/cabinet-program-content';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { WebPageSchema } from '~/components/seo/web-page-schema';
import { CABINET_LINE_COPY } from '~/lib/cabinets/cabinet-line-copy';
import {
  cabinetLineOptions,
  getCabinetLines,
  getCabinetProgramFaq,
} from '~/lib/cabinets/cabinet-lines-data';
import {
  applyLineFilters,
  countPanelFilters,
  hasPanelFilters,
  lineFilterGroups,
  lineFilterHref,
  lineTabHref,
  panelOpen,
  panelToggleHref,
  parseLineFilters,
} from '~/lib/cabinets/cabinet-lines-filter';
import { CABINET_PROGRAM_CONTENT } from '~/lib/cabinets/program-content';
import { PROGRAM_HERO } from '~/lib/cabinets/program-hero-content';
import { EditableSection } from '~/lib/makeswift/components/editable-section';
import { PROGRAM_HERO_TYPE } from '~/lib/makeswift/components/section-types';
import { codePageMeta } from '~/lib/seo/social';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = codePageMeta('/cabinets/assembled-cabinets', {
  title: 'Assembled Kitchen Cabinets, Ships Next Day | 0% Financing',
  description:
    'Shop assembled kitchen cabinets online, including pre built, fully assembled, premade, and pre finished options. Easy installation, durable quality, affordable prices.',
});

// Assembled cabinet lines landing page. A card per cabinet line/finish (Avon, Dover, …), driven by
// the child categories' BigCommerce metafields (pricing_10x10 / fulfillment / sample) for the
// Assembled program. The RTA sibling page (../rta-cabinets) is the same view with program="rta".
export default async function AssembledCabinets({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  const filters = parseLineFilters(query);
  const selectedLine = filters.line;
  const showPanel = panelOpen(query, filters);

  setRequestLocale(locale);

  const [lines, faq] = await Promise.all([
    getCabinetLines('assembled'),
    getCabinetProgramFaq('assembled'),
  ]);

  // One filters panel, shown in the sidebar (desktop) or the "Shop by line" row's drawer (phones).
  const filterPanel = (
    <CabinetFilterPanel
      groups={lineFilterGroups(lines, filters, '/cabinets/assembled-cabinets', query)}
      resetHref={
        hasPanelFilters(filters)
          ? lineFilterHref('/cabinets/assembled-cabinets', query, null)
          : undefined
      }
    />
  );

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Cabinets', href: '/cabinets' },
          { label: 'Assembled', href: '/cabinets/assembled-cabinets' },
        ]}
      />
      {/* CollectionPage + every collection card as its ItemList (the unfiltered list; filters are a view). */}
      <WebPageSchema
        items={lines.map((line) => ({ name: line.name, path: line.href }))}
        name="Assembled cabinets"
        path="/cabinets/assembled-cabinets"
        type="CollectionPage"
      />
      {/* The tall deep-red hero. Editable in Makeswift ("Cabinets / Program Hero"); starting copy and
          photo in lib/cabinets/program-hero-content.ts. */}
      <EditableSection
        defaults={{ programHero: PROGRAM_HERO.assembled }}
        label="Assembled hero"
        snapshotId="cabinets-assembled-hero"
        type={PROGRAM_HERO_TYPE}
      />
      <ListingFiltersProvider open={showPanel}>
        <CabinetLineFilter
          className="pt-8 @4xl:pt-10 max-sm:pt-4"
          descriptions={CABINET_LINE_COPY.assembled}
          drawer={filterPanel}
          drawerActiveCount={countPanelFilters(filters)}
          hrefFor={(slug) => lineTabHref('/cabinets/assembled-cabinets', query, slug)}
          options={cabinetLineOptions(lines)}
          panelToggle={{
            href: panelToggleHref('/cabinets/assembled-cabinets', query, !showPanel),
            open: showPanel,
          }}
          selected={selectedLine}
          total={lines.length}
        />
        {/* The grey band meets the filter's rule; the cards start a little lower inside it. */}
        <CabinetLines
          aside={filterPanel}
          className="pt-2 @4xl:pt-3"
          lines={applyLineFilters(lines, filters)}
          program="assembled"
        />
      </ListingFiltersProvider>
      {/* The long-form content (styles, build quality, why Express Kitchens, how to choose). */}
      {CABINET_PROGRAM_CONTENT.assembled != null && (
        <CabinetProgramContentSection
          content={CABINET_PROGRAM_CONTENT.assembled}
          id="about-assembled"
        />
      )}
      <CabinetFaq data={faq} />
    </>
  );
}
