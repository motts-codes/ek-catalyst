import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { clsx } from 'clsx';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { PropsWithChildren } from 'react';

import '../../../globals.css';
import '@/vibes/soul/sections/landing/landing.css';

import { TrackingCapture } from '@/vibes/soul/form/tracking-fields';
import { fonts, gilroyDisplay } from '~/app/fonts';
import { AnalyticsProvider } from '~/components/analytics/provider';
import { ConsentManager } from '~/components/consent-manager';
import { GoogleTagManager } from '~/components/google-tag-manager';
import { ReveChat } from '~/components/revechat';
import { scriptsTransformer } from '~/data-transformers/scripts-transformer';
import { routing } from '~/i18n/routing';
import { BRAND_NAME } from '~/lib/brand';
import { getLandingRootData } from '~/lib/landing/root-data';
import { BaseColors } from '~/lib/makeswift/components/site-theme/base-colors';
import { DEFAULT_SHARE_IMAGE } from '~/lib/seo/social';

// The ad landing pages' own root layout (a second root beside app/[locale]): what an ad visitor
// needs and nothing of the storefront shell. Kept: fonts, the brand palette, cookie consent,
// the store's web analytics, EK's GTM container (Ads conversions), the chat widget, Vercel
// analytics. Left out: the Makeswift runtime, search, cart drawer, toasts, nuqs, the container-
// query polyfill, site schema — none of which a landing page uses, together most of the
// storefront's JavaScript. Every page here brings its own bar and footer; everything is scoped
// under `.ek-lp` (landing.css); TrackingCapture stores utm_* / gclid / fbclid for the forms.
export function generateMetadata(): Metadata {
  const previewUrl =
    process.env.VERCEL_ENV === 'preview' ? `https://${process.env.VERCEL_URL}` : undefined;
  const isProduction =
    process.env.VERCEL_ENV === 'production' && process.env.SITE_NOINDEX !== 'true';

  return {
    metadataBase:
      previewUrl && URL.canParse(previewUrl)
        ? new URL(previewUrl)
        : new URL('https://expresskitchens.com'),
    robots: isProduction ? undefined : { index: false, follow: false },
    title: { template: `%s - ${BRAND_NAME}`, default: BRAND_NAME },
    icons: { icon: '/favicon.ico' },
    openGraph: {
      type: 'website',
      siteName: BRAND_NAME,
      locale: 'en_US',
      images: [DEFAULT_SHARE_IMAGE],
    },
    twitter: { card: 'summary_large_image' },
  };
}

interface Props extends PropsWithChildren {
  params: Promise<{ locale: string }>;
}

export default async function LandingRootLayout({ params, children }: Props) {
  const { locale } = await params;

  if (!routing.locales.includes(locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const { data } = await getLandingRootData();
  const scripts = scriptsTransformer(data.site.content.scripts);
  const isCookieConsentEnabled = data.site.settings?.privacy?.cookieConsentEnabled ?? false;
  const privacyPolicyUrl = data.site.settings?.privacy?.privacyPolicyUrl;

  return (
    <html
      className={clsx(
        fonts.map((f) => f.variable),
        gilroyDisplay.variable,
      )}
      data-scroll-behavior="smooth"
      lang={locale}
    >
      <head>
        <BaseColors />
      </head>
      <body className="flex min-h-screen flex-col">
        <NextIntlClientProvider>
          <ConsentManager
            isCookieConsentEnabled={isCookieConsentEnabled}
            privacyPolicyUrl={privacyPolicyUrl}
            scripts={scripts}
          >
            <AnalyticsProvider
              channelId={data.channel.entityId}
              isCookieConsentEnabled={isCookieConsentEnabled}
              settings={data.site.settings}
            >
              <main className="ek-lp">
                <TrackingCapture />
                {children}
              </main>
            </AnalyticsProvider>
            <GoogleTagManager containerId={process.env.NEXT_PUBLIC_GTM_ID} />
            <ReveChat />
          </ConsentManager>
        </NextIntlClientProvider>
        {process.env.VERCEL === '1' && process.env.DISABLE_VERCEL_ANALYTICS !== 'true' && (
          <Analytics />
        )}
        {process.env.VERCEL === '1' && process.env.DISABLE_VERCEL_SPEED_INSIGHTS !== 'true' && (
          <SpeedInsights />
        )}
      </body>
    </html>
  );
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const fetchCache = 'default-cache';
