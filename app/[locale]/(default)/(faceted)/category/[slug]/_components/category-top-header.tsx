import { SamplesHeader } from '@/vibes/soul/sections/samples-header';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';
import { EditableSection } from '~/lib/makeswift/components/editable-section';
import { CATEGORY_HEADER_TYPE } from '~/lib/makeswift/components/section-types';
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
}) {
  if (kind === 'samples') {
    const lines = await getCabinetLines('assembled');

    return (
      <SamplesHeader
        groups={groupSampleCollections(lines)}
        path={category.path}
        selectedCollection={term}
        selectedKind={sampleKind}
      />
    );
  }

  if (kind === 'generic') {
    return (
      <EditableSection
        defaults={{
          categoryHeader: getCategoryHeaderDefaults({ category, subcategories, seoIntro }),
        }}
        label={`${category.name} header`}
        snapshotId={`category-${categoryId}-header`}
        type={CATEGORY_HEADER_TYPE}
      />
    );
  }

  return null;
}
