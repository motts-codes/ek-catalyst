'use client';

import { CategoryHero } from '@/vibes/soul/sections/category-hero';

import { useSectionDefaults } from '../section-defaults';

interface Props {
  className: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  imageSrc?: string;
  imageAlt?: string;
}

// The red (or black) category hero: eyebrow, headline, paragraph and photo. Every field falls
// back to the page's default (BigCommerce name, description and image; the per-category copy in
// lib/category/category-content.ts) when left empty.
export function MSCategoryHero({
  className,
  eyebrow,
  title,
  description,
  imageSrc,
  imageAlt,
}: Props) {
  const defaults = useSectionDefaults().categoryHeader;

  if (!defaults) return null;

  const image = imageSrc ? { src: imageSrc, alt: imageAlt || defaults.title } : defaults.image;

  return (
    <div className={className}>
      <CategoryHero
        compact={defaults.compact}
        description={description || defaults.description}
        eyebrow={eyebrow || defaults.eyebrow}
        eyebrowIsHeading={defaults.eyebrowIsHeading}
        image={image}
        imageLabel={defaults.imageLabel}
        title={title || defaults.title}
        tone={defaults.tone}
      />
    </div>
  );
}
