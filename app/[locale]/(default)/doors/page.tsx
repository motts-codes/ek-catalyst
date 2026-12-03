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
    'Hollow core, solid core and fire-rated interior doors, as slabs, slab and jamb, or prehung. Primed and paint-ready, in stock for pickup in Bristol, CT.',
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
      <SubcategoryTiles
        items={[
          {
            name: 'Slab',
            href: '#products',
            image: { src: '/images/pages/doors/slab.jpg', alt: 'A plain white slab interior door' },
          },
          {
            name: 'Slab + jamb',
            href: '#products',
            image: {
              src: '/images/pages/doors/slab-jamb.jpg',
              alt: 'A white slab door hung in its jamb',
            },
          },
          {
            name: 'Prehung',
            href: '#products',
            image: {
              src: '/images/pages/doors/prehung.jpg',
              alt: 'A white prehung door unit with jamb and hinges',
            },
          },
        ]}
        title="Interior doors"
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
        items={['1-panel', '2-panel', '3-panel', '5-panel', '6-panel'].map((name) => ({
          name,
          href: '#products',
          image: {
            src: `/images/pages/doors/panel-${name.split('-')[0]}.jpg`,
            alt: `A white ${name} interior door`,
          },
        }))}
        title="By number of panels"
      />
      <SubcategoryTiles
        items={['18 × 80', '24 × 80', '28 × 80', '30 × 80', '32 × 80', '36 × 80'].map((name) => ({
          name: `${name} in.`,
          href: '#products',
        }))}
        title="Shop popular sizes"
      />
      <div id="products" />
      <ClosingBand
        description="Door products will appear here as the category is set up in the store. Until then, call us to order."
        phone={null}
        primary={{ label: 'Call 860-247-1000', href: 'tel:+18602471000' }}
        secondary={{ label: 'Free design consult', href: FREE_DESIGN_HREF }}
        showrooms={SHOWROOMS}
        tint
        title="Order by phone for now"
      />
    </>
  );
}
