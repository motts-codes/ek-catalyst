'use client';

import { type HeroCtaColor, HeroOfferCard } from '@/vibes/soul/sections/home-hero-split';
import { HERO_OFFERS } from '~/lib/home/home-content';

import { linkHref } from '../link-href';
import { useSectionDefaults } from '../section-defaults';

interface Props {
  className: string;
  kicker?: string;
  headline?: string;
  description?: string;
  imageSrc?: string;
  imageAlt?: string;
  link?: { href?: string; target?: string };
  showCta: boolean;
  ctaLabel?: string;
  ctaColor?: HeroCtaColor;
}

// The hero's right column: one offer card. Every field is optional and falls back to the page's
// default offer field by field, so marketing can change just the headline and keep the rest.
export function MSHomeHeroOffer({
  className,
  kicker,
  headline,
  description,
  imageSrc,
  imageAlt,
  link,
  showCta,
  ctaLabel,
  ctaColor,
}: Props) {
  const defaults = useSectionDefaults();
  const base = defaults.offers?.[0] ?? HERO_OFFERS[0];

  if (!base) return null;

  // A photo chosen in the builder replaces the default one; the description is the one field
  // that can be cleared on purpose, so a space (or any text) counts as set.
  const image = imageSrc ? { src: imageSrc, alt: imageAlt || base.kicker } : base.image;

  return (
    <HeroOfferCard
      className={className}
      offer={{
        kicker: kicker || base.kicker,
        headline: headline || base.headline,
        description: description ?? base.description,
        image,
        href: linkHref(link) ?? base.href,
        ctaLabel: ctaLabel || base.ctaLabel,
        showCta,
        ctaColor: ctaColor ?? base.ctaColor,
      }}
    />
  );
}
