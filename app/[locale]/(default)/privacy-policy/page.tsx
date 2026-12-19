import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { PageHero } from '@/vibes/soul/sections/page-kit';
import { LegalDocument } from '@/vibes/soul/sections/page-kit/legal';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { PRIVACY_SECTIONS } from '~/lib/pages/legal';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/privacy-policy');

export default async function Privacy({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs breadcrumbs={[{ label: 'Privacy Policy', href: '/privacy-policy' }]} />
      <PageHero
        description="This page sets out what we collect when you use the site, visit a showroom or contact us, what we do with it, and the choices you have. In short: we use your details to fulfil your order and, only if you ask us to, to keep in touch. We don't sell your personal information."
        kicker="Privacy"
        textOnly
        title="Privacy policy"
      />
      <LegalDocument sections={PRIVACY_SECTIONS} updated="December 20, 2026" />
    </>
  );
}
