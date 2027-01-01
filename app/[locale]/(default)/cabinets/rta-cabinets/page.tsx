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

export const metadata: Metadata = codePageMeta('/cabinets/rta-cabinets', {
  title: 'Ready-to-Assemble Kitchen Cabinets | 14 Collections',
  description:
    'Shop ready-to-assemble kitchen cabinets. Durable wood kitchen cabinets & RTA cabinetry designed for easy assembly, quality construction & affordable upgrades.',
});

// RTA (ready-to-assemble) cabinet lines landing page — same view as the Assembled page, driven by
// the child categories' BigCommerce metafields for the RTA program.
export default async function RtaCabinets({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  const filters = parseLineFilters(query);
  const selectedLine = filters.line;
  const showPanel = panelOpen(query, filters);

  setRequestLocale(locale);

  const [lines, faq] = await Promise.all([getCabinetLines('rta'), getCabinetProgramFaq('rta')]);

  // One filters panel, shown in the sidebar (desktop) or the "Shop by line" row's drawer (phones).
  const filterPanel = (
    <CabinetFilterPanel
      groups={lineFilterGroups(lines, filters, '/cabinets/rta-cabinets', query)}
      resetHref={
        hasPanelFilters(filters) ? lineFilterHref('/cabinets/rta-cabinets', query, null) : undefined
      }
    />
  );

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Cabinets', href: '/cabinets' },
          { label: 'RTA', href: '/cabinets/rta-cabinets' },
        ]}
      />
      {/* CollectionPage + every collection card as its ItemList (the unfiltered list; filters are a view). */}
      <WebPageSchema
        items={lines.map((line) => ({ name: line.name, path: line.href }))}
        name="RTA cabinets"
        path="/cabinets/rta-cabinets"
        type="CollectionPage"
      />
      {/* The tall deep-red hero. Editable in Makeswift ("Cabinets / Program Hero"); starting copy and
          photo in lib/cabinets/program-hero-content.ts. */}
      <EditableSection
        defaults={{ programHero: PROGRAM_HERO.rta }}
        label="RTA hero"
        snapshotId="cabinets-rta-hero"
        type={PROGRAM_HERO_TYPE}
      />
      <ListingFiltersProvider open={showPanel}>
        <CabinetLineFilter
          className="pt-8 @4xl:pt-10 max-sm:pt-4"
          descriptions={CABINET_LINE_COPY.rta}
          drawer={filterPanel}
          drawerActiveCount={countPanelFilters(filters)}
          hrefFor={(slug) => lineTabHref('/cabinets/rta-cabinets', query, slug)}
          options={cabinetLineOptions(lines)}
          panelToggle={{
            href: panelToggleHref('/cabinets/rta-cabinets', query, !showPanel),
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
          program="rta"
        />
      </ListingFiltersProvider>
      {/* The long-form content (Star vs Euro Max, build quality, styles, why Express Kitchens). */}
      {CABINET_PROGRAM_CONTENT.rta != null && (
        <CabinetProgramContentSection content={CABINET_PROGRAM_CONTENT.rta} id="about-rta" />
      )}
      <CabinetFaq data={faq} />
    </>
  );
}
