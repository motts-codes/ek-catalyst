import { getSiteVersion } from '@makeswift/runtime/next/server';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { clsx } from 'clsx';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { cache, PropsWithChildren } from 'react';

import '../../globals.css';

import { fonts } from '~/app/fonts';
import { CookieNotifications } from '~/app/notifications';
import { Providers } from '~/app/providers';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { WebAnalyticsFragment } from '~/components/analytics/fragment';
import { AnalyticsProvider } from '~/components/analytics/provider';
import { ConsentManager } from '~/components/consent-manager';
import { ScriptsFragment } from '~/components/consent-manager/scripts-fragment';
import { GoogleTagManager } from '~/components/google-tag-manager';
import { ContainerQueryPolyfill } from '~/components/polyfills/container-query';
import { ReveChat } from '~/components/revechat';
import { SiteSchema } from '~/components/seo/site-schema';
import { scriptsTransformer } from '~/data-transformers/scripts-transformer';
import { routing } from '~/i18n/routing';
import { BRAND_NAME } from '~/lib/brand';
import { SiteTheme } from '~/lib/makeswift/components/site-theme';
import { MakeswiftProvider } from '~/lib/makeswift/provider';
import { DEFAULT_SHARE_IMAGE } from '~/lib/seo/social';
import { getToastNotification } from '~/lib/server-toast';

import '~/lib/makeswift/components';

const RootLayoutMetadataQuery = graphql(
  `
    query RootLayoutMetadataQuery {
      site {
        settings {
          url {
            vanityUrl
          }
          privacy {
            cookieConsentEnabled
            privacyPolicyUrl
          }
          storeName
          seo {
            pageTitle
            metaDescription
            metaKeywords
          }
          ...WebAnalyticsFragment
        }
        content {
          ...ScriptsFragment
        }
      }
      channel {
        entityId
      }
    }
  `,
  [WebAnalyticsFragment, ScriptsFragment],
);

const fetchRootLayoutMetadata = cache(async () => {
  return await client.fetch({
    document: RootLayoutMetadataQuery,
    fetchOptions: { next: { revalidate } },
  });
});

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await fetchRootLayoutMetadata();

  const { pageTitle, metaDescription, metaKeywords } = data.site.settings?.seo || {};

  const vanityUrl = data.site.settings?.url.vanityUrl;

  // Use preview deployment URL so metadataBase (canonical, og:url) points at the preview, not production.
  let baseUrl: URL | undefined;
  const previewUrl =
    process.env.VERCEL_ENV === 'preview' ? `https://${process.env.VERCEL_URL}` : undefined;

  if (previewUrl && URL.canParse(previewUrl)) {
    baseUrl = new URL(previewUrl);
  } else if (vanityUrl && URL.canParse(vanityUrl)) {
    baseUrl = new URL(vanityUrl);
  }

  // Keep every non-production deployment (preview + local) out of search indexes with an explicit
  // `noindex, nofollow` robots meta tag. This is belt-and-suspenders alongside Vercel's
  // `X-Robots-Tag: noindex` header on previews — but it's also visible in View Source and travels
  // with the HTML. Production (VERCEL_ENV === 'production') stays indexable, unless
  // SITE_NOINDEX=true: set on the Vercel production environment while it serves the *.vercel.app
  // URL ahead of go-live (BigCommerce checkout links back to it), removed once the real domain is
  // attached. next.config.ts sends the matching X-Robots-Tag header.
  const isProduction =
    process.env.VERCEL_ENV === 'production' && process.env.SITE_NOINDEX !== 'true';

  return {
    metadataBase: baseUrl,
    robots: isProduction ? undefined : { index: false, follow: false },
    title: {
      template: `%s - ${BRAND_NAME}`,
      default: pageTitle || BRAND_NAME,
    },
    icons: {
      icon: '/favicon.ico', // app/favicon.ico/route.ts
    },
    description: metaDescription,
    keywords: metaKeywords ? metaKeywords.split(',') : null,
    // Share tags for every page; pages with a picture of their own (products, blog posts) replace
    // the image through lib/seo/social.ts. og:title / og:description come from each page's title.
    openGraph: {
      type: 'website',
      siteName: BRAND_NAME,
      locale: 'en_US',
      images: [DEFAULT_SHARE_IMAGE],
    },
    twitter: { card: 'summary_large_image' },
    other: {
      platform: 'bigcommerce.catalyst',
      build_sha: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? '',
      store_hash: process.env.BIGCOMMERCE_STORE_HASH ?? '',
    },
  };
}

const VercelComponents = () => {
  if (process.env.VERCEL !== '1') {
    return null;
  }

  return (
    <>
      {process.env.DISABLE_VERCEL_ANALYTICS !== 'true' && <Analytics />}
      {process.env.DISABLE_VERCEL_SPEED_INSIGHTS !== 'true' && <SpeedInsights />}
    </>
  );
};

interface Props extends PropsWithChildren {
  params: Promise<{ locale: string }>;
}

export default async function RootLayout({ params, children }: Props) {
  const { locale } = await params;

  const rootData = await fetchRootLayoutMetadata();
  const toastNotificationCookieData = await getToastNotification();
  const siteVersion = await getSiteVersion();

  if (!routing.locales.includes(locale)) {
    notFound();
  }

  // need to call this method everywhere where static rendering is enabled
  // https://next-intl-docs.vercel.app/docs/getting-started/app-router#add-setRequestLocale-to-all-layouts-and-pages
  setRequestLocale(locale);

  const scripts = scriptsTransformer(rootData.data.site.content.scripts);
  const isCookieConsentEnabled =
    rootData.data.site.settings?.privacy?.cookieConsentEnabled ?? false;
  const privacyPolicyUrl = rootData.data.site.settings?.privacy?.privacyPolicyUrl;

  return (
    <MakeswiftProvider locale={locale} siteVersion={siteVersion}>
      {/* data-scroll-behavior lets Next turn the page's smooth scrolling (globals.css) off for the
          instant of a route change, so a new page opens at the very top instead of a few pixels
          down; anchor links within a page still glide. */}
      <html
        className={clsx(fonts.map((f) => f.variable))}
        data-scroll-behavior="smooth"
        lang={locale}
      >
        <head>
          <SiteTheme />
        </head>
        <body className="flex min-h-screen flex-col">
          <NextIntlClientProvider>
            <ConsentManager
              isCookieConsentEnabled={isCookieConsentEnabled}
              privacyPolicyUrl={privacyPolicyUrl}
              scripts={scripts}
            >
              <NuqsAdapter>
                <AnalyticsProvider
                  channelId={rootData.data.channel.entityId}
                  isCookieConsentEnabled={isCookieConsentEnabled}
                  settings={rootData.data.site.settings}
                >
                  <Providers>
                    {toastNotificationCookieData && (
                      <CookieNotifications {...toastNotificationCookieData} />
                    )}
                    {children}
                  </Providers>
                </AnalyticsProvider>
                {/* EK's GTM container (Ads, second GA4 property, Clarity): consent-gated and
                    loaded after the page is idle; only where NEXT_PUBLIC_GTM_ID is set. */}
                <GoogleTagManager containerId={process.env.NEXT_PUBLIC_GTM_ID} />
                {/* REVE Chat: inside the consent provider, loads only with functionality consent. */}
                <ReveChat />
              </NuqsAdapter>
            </ConsentManager>
          </NextIntlClientProvider>
          <SiteSchema />
          <VercelComponents />
          <ContainerQueryPolyfill />
        </body>
      </html>
    </MakeswiftProvider>
  );
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const fetchCache = 'default-cache';
