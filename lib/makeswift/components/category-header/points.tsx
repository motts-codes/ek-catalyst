'use client';

import { CategoryPoints } from '@/vibes/soul/sections/category-hero';
import { type CategoryPointIcon } from '~/lib/category/category-content';

import { useSectionDefaults } from '../section-defaults';

interface Point {
  icon: CategoryPointIcon;
  label: string;
}

interface Props {
  className: string;
  show: boolean;
  points: Point[];
  fine?: string;
}

// The icon points row under the hero ("In stock", "Ships in 3 weeks", …) with the small print on
// the right. An empty list keeps the page's default points.
export function MSCategoryPoints({ className, show, points, fine }: Props) {
  const defaults = useSectionDefaults().categoryHeader;

  if (!defaults || !show) return null;

  const resolvedPoints = points.filter((point) => point.label !== '');

  return (
    <div className={className}>
      <CategoryPoints
        fine={fine || defaults.fine}
        points={resolvedPoints.length > 0 ? resolvedPoints : defaults.points}
      />
    </div>
  );
}
