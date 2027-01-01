import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { KitchenGallery } from '@/vibes/soul/sections/kitchen-gallery';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { ReviewMarquee } from '@/vibes/soul/sections/review-marquee';
import { WebPageSchema } from '~/components/seo/web-page-schema';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';
import { FREE_DESIGN_HREF, HOME_REVIEWS, SHOWROOMS } from '~/lib/home/home-content';
import { galleryKitchens, resolveGalleryColumns } from '~/lib/inspiration/kitchen-gallery-data';
import { getBestSellersGallery } from '~/lib/inspiration/kitchen-gallery-read';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/inspiration/best-sellers');

export default async function BestSellers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  // The admin's hand-picked layout when one is saved; otherwise the page's own Star-led mix.
  const [lines, config] = await Promise.all([
    getCabinetLines('assembled'),
    getBestSellersGallery(),
  ]);
  const layout = config ? resolveGalleryColumns(config, lines) : [];
  const kitchens = layout.length > 0 ? layout.flat() : galleryKitchens(lines);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Inspiration', href: '/inspiration/best-sellers' },
          { label: 'Best-selling designs', href: '/inspiration/best-sellers' },
        ]}
      />
      <WebPageSchema
        items={kitchens.map((kitchen) => ({ name: kitchen.name, path: kitchen.href }))}
        name="Best-selling designs"
        path="/inspiration/best-sellers"
        type="CollectionPage"
      />
      <PageHero
        actions={[
          { label: 'Shop all collections', href: '/cabinets/assembled-cabinets', primary: true },
        ]}
        description="The collections our customers order most, in real kitchens. Tap a kitchen to see the collection, finish and how it's built, then view the collection."
        kicker="Best-selling designs"
        kickerIsHeading
        textOnly
        title="The kitchens people order most"
      />
      {kitchens.length === 0 ? (
        <p className="mx-auto max-w-screen-2xl px-6 py-10 text-contrast-500">
          Kitchens will appear here as collections are added.
        </p>
      ) : (
        <KitchenGallery kitchens={kitchens} layout={layout.length > 0 ? layout : undefined} />
      )}
      <ReviewMarquee
        action={{ label: 'Read all reviews', href: '/reviews' }}
        reviews={HOME_REVIEWS}
        summary="4.5 · 360+ Google reviews"
        title="In their words"
      />
      <ClosingBand
        primary={{ label: 'Free design consult', href: FREE_DESIGN_HREF }}
        showrooms={SHOWROOMS}
        tint
      />
    </>
  );
}
