import { type ReactNode } from 'react';

import { SamplesHeader } from '@/vibes/soul/sections/samples-header';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';
import { EditableSection } from '~/lib/makeswift/components/editable-section';
import {
  CATEGORY_HERO_TYPE,
  CATEGORY_POINTS_TYPE,
  CATEGORY_TILES_TYPE,
} from '~/lib/makeswift/components/section-types';
import { groupSampleCollections, isSamplesPath, type SampleKind } from '~/lib/samples/samples-page';

import { getCategoryHeaderDefaults } from './category-header';

export type CategoryHeaderKind = 'cabinet' | 'samples' | 'generic';

// Which header a category page opens with: a cabinet collection draws its own (the metafield
// header the page renders further down), the /samples pages the samples hero, everything else the
// Makeswift-editable category header.
export function categoryHeaderKind(isCabinet: boolean, path: string): CategoryHeaderKind {
  if (isCabinet) return 'cabinet';

  return isSamplesPath(path) ? 'samples' : 'generic';
}

export async function CategoryTopHeader({
  kind,
  categoryId,
  category,
  subcategories,
  seoIntro,
  term,
  sampleKind,
  topSlot,
}: {
  kind: CategoryHeaderKind;
  categoryId: number;
  category: Parameters<typeof getCategoryHeaderDefaults>[0]['category'];
  subcategories: Parameters<typeof getCategoryHeaderDefaults>[0]['subcategories'];
  seoIntro: string | undefined;
  /** The search-within term (?term=), which the samples collection picker reflects. */
  term: string;
  /** The samples page's kind chip in force (?kind=), null for all samples. */
  sampleKind: SampleKind | null;
  /** The page's empty "top content" Makeswift slot; placed after the points row. */
  topSlot: ReactNode;
}) {
  if (kind === 'samples') {
    const lines = await getCabinetLines('assembled');

    return (
      <>
        <SamplesHeader
          groups={groupSampleCollections(lines)}
          path={category.path}
          selectedCollection={term}
          selectedKind={sampleKind}
        />
        {topSlot}
      </>
    );
  }

  if (kind === 'generic') {
    // Three components so the hero, the points row and the "Shop by" tiles are edited separately.
    const defaults = {
      categoryHeader: getCategoryHeaderDefaults({ category, subcategories, seoIntro }),
    };

    return (
      <>
        <EditableSection
          defaults={defaults}
          label={`${category.name} hero`}
          snapshotId={`category-${categoryId}-hero`}
          type={CATEGORY_HERO_TYPE}
        />
        <EditableSection
          defaults={defaults}
          label={`${category.name} points`}
          snapshotId={`category-${categoryId}-points`}
          type={CATEGORY_POINTS_TYPE}
        />
        {topSlot}
        <EditableSection
          defaults={defaults}
          label={`${category.name} shop by`}
          snapshotId={`category-${categoryId}-tiles`}
          type={CATEGORY_TILES_TYPE}
        />
      </>
    );
  }

  return null;
}
