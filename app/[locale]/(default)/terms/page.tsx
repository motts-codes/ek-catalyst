import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { PageHero } from '@/vibes/soul/sections/page-kit';
import { LegalDocument } from '@/vibes/soul/sections/page-kit/legal';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { TERMS_SECTIONS } from '~/lib/pages/legal';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/terms');

export default async function Terms({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs breadcrumbs={[{ label: 'Terms', href: '/terms' }]} />
      <PageHero
        description="These terms cover using this site and buying from Express Kitchens. The plain-language versions of our delivery, returns and warranty terms are on their own pages; where anything differs, this page applies."
        kicker="Terms"
        textOnly
        title="Terms of use"
      />
      <LegalDocument sections={TERMS_SECTIONS} updated="December 20, 2026" />
    </>
  );
}
