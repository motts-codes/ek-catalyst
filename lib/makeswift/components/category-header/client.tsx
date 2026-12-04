'use client';

import {
  BrandTiles,
  CategoryHero,
  CategoryPoints,
  FacetChips,
  SubcategoryTiles,
  SwatchTiles,
} from '@/vibes/soul/sections/category-hero';
import { type CategoryPointIcon } from '~/lib/category/category-content';

import { useSectionDefaults } from '../section-defaults';

interface Point {
  icon: CategoryPointIcon;
  label: string;
}

interface Props {
  className: string;
  title?: string;
  description?: string;
  imageSrc?: string;
  imageAlt?: string;
  points: Point[];
  fine?: string;
  showPoints: boolean;
  subTitle?: string;
  showTiles: boolean;
}

// Category page header as one editable component: the red hero, the points row and the
// subcategory tiles (subcategory pages get the compact hero). Every field falls back to the page's defaults (BigCommerce name, description
// and image; the per-category copy in lib/category/category-content.ts) when left empty.
export function MSCategoryHeader({
  className,
  title,
  description,
  imageSrc,
  imageAlt,
  points,
  fine,
  showPoints,
  subTitle,
  showTiles,
}: Props) {
  const defaults = useSectionDefaults().categoryHeader;

  if (!defaults) return null;

  const image = imageSrc ? { src: imageSrc, alt: imageAlt || defaults.title } : defaults.image;
  // Each row after the first trims its top padding so the rows read as one block.
  const hasSubcategories = defaults.subcategories.length > 0;
  const hasTileGroups = (defaults.tileGroups?.length ?? 0) > 0;
  const hasChipGroups = (defaults.chipGroups?.length ?? 0) > 0;
  const resolvedPoints = points.filter((point) => point.label !== '');

  return (
    <div className={className}>
      <CategoryHero
        compact={defaults.compact}
        description={description || defaults.description}
        eyebrow={defaults.eyebrow}
        eyebrowIsHeading={defaults.eyebrowIsHeading}
        image={image}
        imageLabel={defaults.imageLabel}
        title={title || defaults.title}
        tone={defaults.tone}
      />
      {showPoints && (
        <CategoryPoints
          fine={fine || defaults.fine}
          points={resolvedPoints.length > 0 ? resolvedPoints : defaults.points}
        />
      )}
      {showTiles && (
        <SubcategoryTiles
          // Phones: the subcategories are the first group in the filter drawer.
          className="max-sm:hidden"
          items={defaults.subcategories}
          title={subTitle || defaults.subTitle}
        />
      )}
      {showTiles &&
        defaults.tileGroups?.map((group, index) => {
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
      {showTiles &&
        defaults.chipGroups?.map((group, index) => (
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
      {showTiles && defaults.brands != null && defaults.brands.length > 0 && (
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
