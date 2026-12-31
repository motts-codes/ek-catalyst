'use client';

import {
  type HeroCtaColor,
  type HeroSlide,
  HeroSlideshow,
} from '@/vibes/soul/sections/home-hero-split';
import { HERO_SLIDES } from '~/lib/home/home-content';

import { linkHref } from '../link-href';
import { useSectionDefaults } from '../section-defaults';

interface SlideEdit {
  hidden?: boolean;
  title?: string;
  imageSrc?: string;
  imagePath?: string;
  mobileImageSrc?: string;
  mobileImagePath?: string;
  imageAlt?: string;
  link?: { href?: string; target?: string };
  ctaLabel?: string;
  showCta?: boolean;
  ctaColor?: HeroCtaColor;
  textPosition?: 'bottom' | 'top';
  imagePosition?: 'left' | 'center' | 'right';
}

interface Props {
  className: string;
  slides: SlideEdit[];
  slideInterval: number;
}

// One builder item laid over one current slide: every empty field keeps the current value. A new
// desktop photo also drops the current phone photo (they would no longer be the same picture).
function mergeSlide(edit: SlideEdit, base: HeroSlide | undefined): HeroSlide {
  // An uploaded photo wins; otherwise a typed site path (reusing a photo already on the site).
  const src = edit.imageSrc || edit.imagePath?.trim();
  const image = src ? { src, alt: edit.imageAlt || base?.image?.alt || 'Kitchen' } : base?.image;
  const mobileSrc = edit.mobileImageSrc || edit.mobileImagePath?.trim();
  const mobileImage = mobileSrc
    ? { src: mobileSrc, alt: edit.imageAlt || base?.image?.alt || 'Kitchen' }
    : (!src && base?.mobileImage) || undefined;

  return {
    kicker: base?.kicker,
    title: edit.title || base?.title || '',
    image,
    mobileImage,
    href: linkHref(edit.link) ?? base?.href,
    ctaLabel: edit.ctaLabel || base?.ctaLabel,
    showCta: edit.showCta ?? base?.showCta,
    ctaColor: edit.ctaColor ?? base?.ctaColor,
    textPosition: edit.textPosition ?? base?.textPosition,
    imagePosition: edit.imagePosition ?? base?.imagePosition,
  };
}

// The hero's left column. The builder's list cannot be pre-filled with the current slides (the
// List and Image controls have no defaults), so its items are laid over the page's current slides
// in order: item 1 edits the first slide, item 2 the second, and items past the current count add
// new slides. "Hide" on an item removes that slide. With no items the page's slides show as-is.
export function MSHomeHeroSlides({ className, slides, slideInterval }: Props) {
  const defaults = useSectionDefaults();
  const base = defaults.slides ?? HERO_SLIDES;
  const count = Math.max(base.length, slides.length);
  const merged = Array.from({ length: count }, (_, index) => {
    const edit = slides[index];
    const current = base[index];

    if (edit?.hidden) return null;

    if (!edit) return current ?? null;

    return mergeSlide(edit, current);
  }).filter((slide) => slide != null);

  return (
    <HeroSlideshow className={className} slideInterval={slideInterval * 1000} slides={merged} />
  );
}
