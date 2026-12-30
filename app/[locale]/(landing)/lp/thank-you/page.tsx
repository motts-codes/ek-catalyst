import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { LandingThankYou } from '@/vibes/soul/sections/landing/thank-you';
import { codePageMeta } from '~/lib/seo/social';

export const metadata: Metadata = codePageMeta('/lp/thank-you', {
  title: 'Thank You | Express Kitchens',
  description: 'Thank you — a member of our team will be in touch shortly.',
  robots: { index: false, follow: false },
});

// Shared thank-you for the landing-page forms (?name=&next=); forwards to `next` after a moment.
export default async function LandingThankYouPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const query = await searchParams;

  setRequestLocale(locale);

  const first = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value) ?? '';

  return <LandingThankYou name={first(query.name).slice(0, 60)} next={first(query.next)} />;
}
