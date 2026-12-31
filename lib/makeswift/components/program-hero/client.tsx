'use client';

import { ArrowRight, BookOpen } from 'lucide-react';

import { CategoryHero, type HeroPromiseIcon } from '@/vibes/soul/sections/category-hero';
import { Link } from '~/components/link';

import { linkHref } from '../link-href';
import { useSectionDefaults } from '../section-defaults';

interface Promise {
  icon: HeroPromiseIcon;
  label: string;
}

interface Props {
  className: string;
  kicker?: string;
  title?: string;
  description?: string;
  imageSrc?: string;
  imageAlt?: string;
  promises: Promise[];
  actionLabel?: string;
  actionLink?: { href?: string; target?: string };
  showGuide: boolean;
  guideRest?: string;
  guideHover?: string;
  guideLink?: { href?: string; target?: string };
}

// The frosted-glass chip top-right of the photo, to the explainer page. "New to …?" at rest; on
// hover it crossfades to "… explained". Both sit in the same grid cell so the chip keeps one width.
function GuideChip({ rest, hover, href }: { rest: string; hover: string; href: string }) {
  return (
    <Link
      aria-label={`${rest} ${hover}`}
      className="group inline-flex items-center gap-2 rounded-full bg-black/25 py-1.5 pl-3 pr-3.5 text-xs text-white shadow-sm ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-black/40"
      href={href}
    >
      <BookOpen size={15} strokeWidth={2} />
      <span className="grid font-semibold">
        <span className="col-start-1 row-start-1 whitespace-nowrap transition-[opacity,transform] duration-300 ease-smooth group-hover:-translate-y-1 group-hover:opacity-0 motion-reduce:transition-none">
          {rest}
        </span>
        <span
          aria-hidden
          className="col-start-1 row-start-1 translate-y-1 whitespace-nowrap opacity-0 transition-[opacity,transform] duration-300 ease-smooth group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none"
        >
          {hover}
        </span>
      </span>
      <ArrowRight size={14} strokeWidth={2.25} />
    </Link>
  );
}

// The Assembled / RTA listing hero: the tall deep-red panel with the page name pill (h1), a
// headline, a paragraph, the promises row and the photo. Every field falls back to the page's
// default (lib/cabinets/program-hero-content.ts) when left empty.
export function MSProgramHero({
  className,
  kicker,
  title,
  description,
  imageSrc,
  imageAlt,
  promises,
  actionLabel,
  actionLink,
  showGuide,
  guideRest,
  guideHover,
  guideLink,
}: Props) {
  const defaults = useSectionDefaults().programHero;

  if (!defaults) return null;

  const image = imageSrc ? { src: imageSrc, alt: imageAlt || defaults.image.alt } : defaults.image;
  const resolvedPromises = promises.filter((promise) => promise.label !== '');

  return (
    <div className={className}>
      <CategoryHero
        description={description || defaults.description}
        eyebrow={kicker || defaults.kicker}
        eyebrowIsHeading
        image={image}
        imageOverlay={
          showGuide ? (
            <GuideChip
              hover={guideHover || defaults.guide.hover}
              href={linkHref(guideLink) ?? defaults.guide.href}
              rest={guideRest || defaults.guide.rest}
            />
          ) : undefined
        }
        imageOverlayPosition="top-right"
        promises={resolvedPromises.length > 0 ? resolvedPromises : defaults.promises}
        promisesAction={{
          label: actionLabel || defaults.promisesAction.label,
          href: linkHref(actionLink) ?? defaults.promisesAction.href,
        }}
        tall
        title={title || defaults.title}
        tone="deep-red"
      />
    </div>
  );
}
