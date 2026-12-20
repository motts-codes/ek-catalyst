import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { KitchenWall } from '@/vibes/soul/sections/kitchen-wall';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';
import { FREE_DESIGN_HREF, SHOWROOMS } from '~/lib/home/home-content';
import { galleryWall, WALL_COLORS } from '~/lib/inspiration/gallery-wall-data';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/inspiration/gallery');

// Every kitchen photo the collections have, filterable by door style, colour and line. The old
// site's /inspiration-gallery lands here (next.config redirect).
export default async function Gallery({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  const [assembled, rta] = await Promise.all([
    getCabinetLines('assembled'),
    getCabinetLines('rta'),
  ]);
  const kitchens = galleryWall(assembled, rta);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Inspiration', href: '/inspiration/best-sellers' },
          { label: 'Kitchen gallery', href: '/inspiration/gallery' },
        ]}
      />
      <PageHero
        description="Every collection and color we make, in real kitchens. Filter by door style, color or line. Hover a kitchen to see its door, and tap it for the details and the collection."
        kicker="Kitchen gallery"
        kickerIsHeading
        textOnly
        title="Find the kitchen you keep picturing"
      />
      {kitchens.length === 0 ? (
        <p className="mx-auto max-w-screen-2xl px-6 py-10 text-contrast-500">
          Kitchens will appear here as collections are added.
        </p>
      ) : (
        <KitchenWall className="pb-16" colors={WALL_COLORS} kitchens={kitchens} />
      )}
      <ClosingBand
        primary={{ label: 'Free design consult', href: FREE_DESIGN_HREF }}
        showrooms={SHOWROOMS}
        tint
      />
    </>
  );
}
