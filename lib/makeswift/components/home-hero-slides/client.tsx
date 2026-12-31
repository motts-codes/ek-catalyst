'use client';

import { type HeroCtaColor, HeroSlideshow } from '@/vibes/soul/sections/home-hero-split';
import { HERO_SLIDES } from '~/lib/home/home-content';

import { useSectionDefaults } from '../section-defaults';

interface Slide {
  title: string;
  imageSrc?: string;
  mobileImageSrc?: string;
  imageAlt: string;
  link?: { href?: string; target?: string };
  ctaLabel: string;
  showCta: boolean;
  ctaColor: HeroCtaColor;
  textPosition?: 'bottom' | 'top';
  imagePosition?: 'left' | 'center' | 'right';
}

interface Props {
  className: string;
  slides: Slide[];
  slideInterval: number;
}

// The hero's left column. An empty list (not edited yet, or freshly dropped) shows the page's
// default slides — or the homeowner wireframe slides when there is no page context — so the
// builder never renders an empty banner.
export function MSHomeHeroSlides({ className, slides, slideInterval }: Props) {
  const defaults = useSectionDefaults();

  return (
    <HeroSlideshow
      className={className}
      slideInterval={slideInterval * 1000}
      slides={
        slides.length > 0
          ? slides.map(
              ({
                title,
                imageSrc,
                mobileImageSrc,
                imageAlt,
                link,
                ctaLabel,
                showCta,
                ctaColor,
                textPosition,
                imagePosition,
              }) => ({
                title,
                image: imageSrc ? { src: imageSrc, alt: imageAlt } : undefined,
                mobileImage: mobileImageSrc ? { src: mobileImageSrc, alt: imageAlt } : undefined,
                href: link?.href,
                ctaLabel,
                showCta,
                ctaColor,
                textPosition,
                imagePosition,
              }),
            )
          : (defaults.slides ?? HERO_SLIDES)
      }
    />
  );
}
