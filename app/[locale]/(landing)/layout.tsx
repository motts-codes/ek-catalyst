import { clsx } from 'clsx';
import { setRequestLocale } from 'next-intl/server';
import { PropsWithChildren } from 'react';

import { TrackingCapture } from '@/vibes/soul/form/tracking-fields';
import { gilroyDisplay } from '~/app/fonts';

import '@/vibes/soul/sections/landing/landing.css';

interface Props extends PropsWithChildren {
  params: Promise<{ locale: string }>;
}

// Ad landing pages: no storefront header or footer (each page brings its own bar and footer),
// but still inside the locale layout, so consent, GTM, analytics and the chat widget apply.
// Everything is scoped under `.ek-lp` (landing.css). TrackingCapture stores utm_* / gclid /
// fbclid for the page's form, as the storefront footer does elsewhere.
export default async function LandingLayout({ params, children }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <main className={clsx('ek-lp', gilroyDisplay.variable)}>
      <TrackingCapture />
      {children}
    </main>
  );
}
