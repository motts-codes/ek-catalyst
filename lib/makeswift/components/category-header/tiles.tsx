'use client';

import {
  BrandTiles,
  FacetChips,
  SubcategoryTiles,
  SwatchTiles,
} from '@/vibes/soul/sections/category-hero';

import { useSectionDefaults } from '../section-defaults';

interface Props {
  className: string;
  show: boolean;
  subTitle?: string;
}

// The "Shop by" rows: subcategory tiles, then any finish / type tile groups, chip rows and brand
// logos the page defines. The rows themselves come from the catalog; only the heading is editable.
export function MSCategoryTiles({ className, show, subTitle }: Props) {
  const defaults = useSectionDefaults().categoryHeader;

  if (!defaults || !show) return null;

  // Each row after the first trims its top padding so the rows read as one block.
  const hasSubcategories = defaults.subcategories.length > 0;
  const hasTileGroups = (defaults.tileGroups?.length ?? 0) > 0;
  const hasChipGroups = (defaults.chipGroups?.length ?? 0) > 0;

  return (
    <div className={className}>
      <SubcategoryTiles
        // Phones: the subcategories are the first group in the filter drawer.
        className="max-sm:hidden"
        items={defaults.subcategories}
        title={subTitle || defaults.subTitle}
      />
      {defaults.tileGroups?.map((group, index) => {
        const Tiles = group.look === 'swatch' ? SwatchTiles : SubcategoryTiles;

        return (
          <Tiles
            // Phones: the type and finish rows live in the filter drawer instead (Arun, 4 Dec
            // 2026), so the products start right under the points row.
            className="max-sm:hidden"
            items={group.items}
            key={group.title}
            stacked={hasSubcategories || index > 0}
            title={group.title}
          />
        );
      })}
      {defaults.chipGroups?.map((group, index) => (
        <FacetChips
          // Phones: the width / horsepower chips are a drawer group too.
          className="max-sm:hidden"
          items={group.items}
          key={group.title}
          look={group.look}
          stacked={hasSubcategories || hasTileGroups || index > 0}
          title={group.title}
        />
      ))}
      {defaults.brands != null && defaults.brands.length > 0 && (
        <BrandTiles
          brands={defaults.brands}
          // Phones: the Brand facet in the filter drawer covers this row.
          className="max-sm:hidden"
          stacked={hasSubcategories || hasTileGroups || hasChipGroups}
        />
      )}
    </div>
  );
}
