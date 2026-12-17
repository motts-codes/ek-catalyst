import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CardsRow } from '@/vibes/soul/sections/cards-row';
import {
  CategoryHero,
  CategoryPoints,
  SubcategoryTiles,
} from '@/vibes/soul/sections/category-hero';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { CODE_PAGE_HERO_IMAGES } from '~/lib/category/category-content';
import { FREE_DESIGN_HREF, SHOWROOMS } from '~/lib/home/home-content';
import { codePageMeta } from '~/lib/seo/social';

export const metadata: Metadata = codePageMeta('/doors', {
  title: 'Interior Doors in Stock: Slab & Prehung',
  description:
    'Hollow core, solid core and fire-rated interior doors, as a slab or pre-hung. Primed and paint-ready, in stock for pickup in Bristol, CT, from $59.',
});

export default async function Doors({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Building materials', href: '/building-materials' },
          { label: 'Doors', href: '/doors' },
        ]}
      />
      <CategoryHero
        description="Interior doors in stock in Bristol: measure, order and collect without waiting weeks."
        eyebrow="Interior Doors"
        eyebrowIsHeading
        image={CODE_PAGE_HERO_IMAGES.doors}
        imageLabel="A white shaker interior door in a hallway"
        title="Doors that fit, the first time"
      />
      <CategoryPoints
        fine="Doors are pickup only, from Bristol."
        points={[
          { icon: 'stock', label: 'In stock in Bristol' },
          { icon: 'tag', label: 'Primed and paint-ready' },
          { icon: 'returns', label: 'Easy returns' },
        ]}
      />
      {/* The three BigCommerce door types under Interior Doors (tree-3 899, docs/INTERIOR-DOORS.md). */}
      <SubcategoryTiles
        items={[
          {
            name: 'Pre-hung',
            href: '/doors/interior-doors/pre-hung-doors',
            image: {
              src: '/images/nav/doors-pre-hung.webp',
              alt: 'A white six-panel interior door',
            },
          },
          {
            name: 'Slab',
            href: '/doors/interior-doors/slab-doors',
            image: {
              src: '/images/nav/doors-slab.webp',
              alt: 'A white one-panel shaker door slab',
            },
          },
          {
            name: 'Fire-rated',
            href: '/doors/interior-doors/fire-rated-doors',
            image: {
              src: '/images/nav/doors-fire-rated.webp',
              alt: 'A white six-panel fire-rated door',
            },
          },
        ]}
        title="Shop by door type"
      />
      <CardsRow
        cards={[
          {
            title: 'Hollow core',
            description: 'Light and affordable. The standard for bedrooms, closets and most rooms.',
            image: {
              src: '/images/pages/doors/hollow-core.jpg',
              alt: 'A hollow-core door with its honeycomb core shown',
            },
            imageLabel: 'A hollow-core slab',
          },
          {
            title: 'Solid core',
            description:
              'Dense for sound control and a solid feel. Ideal for bedrooms, baths and offices.',
            image: {
              src: '/images/pages/doors/solid-core.jpg',
              alt: 'A solid-core door with its dense core shown',
            },
            imageLabel: 'A solid-core door',
          },
          {
            title: 'Fire-rated',
            description:
              'A 20-minute rated assembly for code-required openings, supplied primed and paint-ready.',
            image: {
              src: '/images/pages/doors/fire-rated.jpg',
              alt: 'A fire-rated door in a steel frame at a garage entry',
            },
            imageLabel: 'A fire-rated door to a garage',
          },
        ]}
        description="Core is the decision that changes the price and the feel."
        kicker="Interior doors by core type"
        tint
        title="Three cores"
      />
      <SubcategoryTiles
        items={[
          ['1-Panel Shaker', '1-panel-shaker'],
          ['2-Panel Square', '2-panel-square'],
          ['2-Panel Shaker', '2-panel-shaker'],
          ['3-Panel Craftsman', '3-panel-craftsman'],
          ['6-Panel', '6-panel'],
        ].map(([name, file]) => ({
          name: name ?? '',
          href: `/doors/interior-doors?term=${encodeURIComponent(name ?? '')}`,
          image: {
            src: `/images/category/tiles/doors-style-${file}.webp`,
            alt: `A white ${(name ?? '').toLowerCase()} interior door`,
          },
        }))}
        title="Shop by style"
      />
      <ClosingBand
        description="Pick the core, the style and the size, choose left- or right-hand, and collect from Bristol. Not sure which door you need? Call and we will talk it through."
        primary={{ label: 'Shop all interior doors', href: '/doors/interior-doors' }}
        secondary={{ label: 'Free design consult', href: FREE_DESIGN_HREF }}
        showrooms={SHOWROOMS}
        tint
        title="Ready to order?"
      />
    </>
  );
}
