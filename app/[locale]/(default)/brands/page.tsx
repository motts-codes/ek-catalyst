import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { BrandGrid } from '@/vibes/soul/sections/brand-grid';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { WebPageSchema } from '~/components/seo/web-page-schema';
import { getAllBrands } from '~/lib/brands/brands-data';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/brands');

// The brand index the old site had at /brands: every brand's logo in a grid, each one opening
// the brand page with all of its products.
export default async function Brands({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  const brands = await getAllBrands();

  return (
    <>
      <PageBreadcrumbs breadcrumbs={[{ label: 'Brands', href: '/brands' }]} />
      <WebPageSchema
        items={brands.map((brand) => ({ name: brand.name, path: brand.href }))}
        name="Shop by brand"
        path="/brands"
        type="CollectionPage"
      />
      <PageHero
        description="Every brand we stock, from the appliances and sinks to the hardware and windows. Pick one to see all of its products."
        kicker="Shop by Brand"
        kickerIsHeading
        textOnly
        title="Shop by brand"
      />
      <HomeSection compact>
        <BrandGrid brands={brands} />
      </HomeSection>
    </>
  );
}
