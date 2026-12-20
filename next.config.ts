import createWithMakeswift from '@makeswift/runtime/next/plugin';
import bundleAnalyzer from '@next/bundle-analyzer';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

import { writeBuildConfig } from './build-config/writer';
import { client } from './client';
import { graphql } from './client/graphql';
import { cspHeader } from './lib/content-security-policy';

const withMakeswift = createWithMakeswift();
const withNextIntl = createNextIntlPlugin({
  experimental: {
    createMessagesDeclaration: './messages/en.json',
  },
});

const SettingsQuery = graphql(`
  query SettingsQuery {
    site {
      settings {
        url {
          vanityUrl
          cdnUrl
          checkoutUrl
        }
        locales {
          code
          isDefault
          path
        }
      }
    }
  }
`);

async function writeSettingsToBuildConfig() {
  const { data } = await client.fetch({ document: SettingsQuery });

  const cdnEnvHostnames = process.env.NEXT_PUBLIC_BIGCOMMERCE_CDN_HOSTNAME;

  const cdnUrls = (
    cdnEnvHostnames
      ? cdnEnvHostnames.split(',').map((s) => s.trim())
      : [data.site.settings?.url.cdnUrl]
  ).filter((url): url is string => !!url);

  if (!cdnUrls.length) {
    throw new Error(
      'No CDN URLs found. Please ensure that NEXT_PUBLIC_BIGCOMMERCE_CDN_HOSTNAME is set correctly.',
    );
  }

  return await writeBuildConfig({
    locales: data.site.settings?.locales,
    urls: {
      ...data.site.settings?.url,
      cdnUrls,
    },
  });
}

export default async (): Promise<NextConfig> => {
  const settings = await writeSettingsToBuildConfig();

  let nextConfig: NextConfig = {
    reactStrictMode: true,
    // Dev only: lets a phone on the LAN load the dev server's client assets (HMR, chunks); without
    // it Next blocks them as cross-origin and nothing hydrates. Set DEV_LAN_ORIGINS to the Mac's
    // address(es), comma-separated (e.g. 192.168.1.6). Ignored by production builds.
    allowedDevOrigins: (process.env.DEV_LAN_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    // No `X-Powered-By: Next.js` on responses (framework disclosure, EK security audit 26 Nov 2026).
    poweredByHeader: false,
    experimental: {
      optimizePackageImports: ['@icons-pack/react-simple-icons'],
      // Build-time prerendering hits the BigCommerce API for ~100 pages at once; a single 429
      // used to fail the whole build. Fewer workers, and a retry for the odd rate-limited page.
      staticGenerationMaxConcurrency: 4,
      staticGenerationRetryCount: 3,
    },
    typescript: {
      ignoreBuildErrors: !!process.env.CI,
    },
    // default URL generation in BigCommerce uses trailing slash
    trailingSlash: process.env.TRAILING_SLASH !== 'false',
    // Cabinet shop listing pages moved out of /cabinets/shop/* to /cabinets/* (the education
    // journey now owns /mykitchen/cabinets/*). Redirect the old URLs so shared links still work.
    // eslint-disable-next-line @typescript-eslint/require-await
    async redirects() {
      // WebDAV asset paths the live Stencil site served from its own domain (blog images at
      // /product_images/uploaded_images/..., 1,600+ of them). On this storefront they would 404,
      // so they go to the same files on the BigCommerce CDN. A redirect rather than a rewrite:
      // the image bytes come straight from the CDN instead of through this app.
      const cdnHost = settings.urls.cdnUrls[0] ?? '';
      const storeHash = process.env.BIGCOMMERCE_STORE_HASH ?? '';

      return [
        {
          source: '/product_images/:path*',
          destination: `https://${cdnHost}/s-${storeHash}/product_images/:path*`,
          permanent: true,
        },
        // The first custom-door route (a quote-style form) was superseded by the live product
        // page on 10 Dec 2026; the old URL goes to the product (route removed 18 Dec 2026).
        {
          source: '/custom-doors',
          destination: '/custom-cut-to-size-cabinet-doors-drawer-fronts',
          permanent: true,
        },
        // The About page keeps the live site's URL (/about-us); the build used /about for a while.
        { source: '/about', destination: '/about-us', permanent: true },
        // The placeholder Sale page was removed on 19 Dec 2026; Promotions carries the offers.
        { source: '/sale', destination: '/promotions', permanent: true },
        // Stencil's privacy URL is the canonical one; the short /privacy route was renamed 20 Dec 2026.
        { source: '/privacy', destination: '/privacy-policy', permanent: true },
        // The old site's gallery URL; the kitchen gallery is a code page (20 Dec 2026).
        { source: '/inspiration-gallery', destination: '/inspiration/gallery', permanent: true },
        // Pro Program removed at the client's request (8 Nov 2026); the Pro home carries trade info.
        { source: '/pro-program', destination: '/pro', permanent: true },
        { source: '/pro-program/confirmed', destination: '/pro', permanent: true },
        {
          source: '/cabinets/shop/assembled-cabinets',
          destination: '/cabinets/assembled-cabinets',
          // 307 (temporary) while the cabinet URL structure is still settling — flip to
          // permanent: true (308) at launch so search engines pass link equity.
          permanent: false,
        },
        {
          // The wireframe's URL for the 10×10 guide; the route folder cannot start with a digit.
          source: '/resources/10x10-kitchen',
          destination: '/resources/ten-by-ten-kitchen',
          permanent: true,
        },
        {
          source: '/cabinets/shop/rta-cabinets',
          destination: '/cabinets/rta-cabinets',
          // 307 (temporary) while the cabinet URL structure is still settling — flip to
          // permanent: true (308) at launch so search engines pass link equity.
          permanent: false,
        },
        // The three "my kitchen" tools live together under /mykitchen (Oct 2026).
        { source: '/free-design', destination: '/mykitchen/free-design-consult', permanent: true },
        {
          source: '/free-design/confirmed',
          destination: '/mykitchen/free-design-consult/confirmed',
          permanent: true,
        },
        {
          source: '/mykitchen/calculator',
          destination: '/mykitchen/price-my-kitchen',
          permanent: true,
        },
        // The visualizer page is parked (20 Dec 2026); its old URL lands on Explore meanwhile.
        {
          source: '/mykitchen/visualizer',
          destination: '/mykitchen',
          permanent: true,
        },
        // The program explainers moved to question-shaped URLs (Oct 2026).
        {
          source: '/mykitchen/cabinets/rta',
          destination: '/mykitchen/what-are-rta-cabinets',
          permanent: true,
        },
        {
          source: '/mykitchen/cabinets/assembled',
          destination: '/mykitchen/what-are-assembled-cabinets',
          permanent: true,
        },
      ];
    },
    // eslint-disable-next-line @typescript-eslint/require-await
    async headers() {
      const cdnLinks = settings.urls.cdnUrls.map((url) => ({
        key: 'Link',
        value: `<https://${url}>; rel=preconnect`,
      }));

      // SITE_NOINDEX=true keeps a production deployment out of search indexes before go-live
      // (the robots meta tag in app/[locale]/layout.tsx is the other half).
      const noindex =
        process.env.SITE_NOINDEX === 'true'
          ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
          : [];

      return [
        {
          source: '/(.*)',
          headers: [
            {
              key: 'Content-Security-Policy',
              value: cspHeader.replace(/\n/g, ''),
            },
            ...noindex,
            // Standard hardening set (EK security audit, 27 Nov 2026).
            // Browsers ignore X-Frame-Options when CSP frame-ancestors is present (above), so the
            // Makeswift builder keeps working; this only covers very old browsers.
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            // Two years, no includeSubDomains / preload: EK has other subdomains (e.g. the Laravel
            // system) that would have to be confirmed HTTPS-only first. Vercel adds its own HSTS
            // on HTTPS anyway; this makes the policy explicit and portable.
            { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
            // Geolocation is used by the ZIP / showroom "use my location" buttons on this origin.
            // Features the YouTube embeds delegate (autoplay, picture-in-picture, gyroscope…) are
            // deliberately not listed, so their default allowlists still apply.
            {
              key: 'Permissions-Policy',
              value:
                'camera=(), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()',
            },
            { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
            ...cdnLinks,
          ],
        },
      ];
    },
  };

  // Apply withNextIntl to the config
  nextConfig = withNextIntl(nextConfig);

  // Apply withMakeswift to the config
  nextConfig = withMakeswift(nextConfig);

  if (process.env.ANALYZE === 'true') {
    const withBundleAnalyzer = bundleAnalyzer();

    nextConfig = withBundleAnalyzer(nextConfig);
  }

  return nextConfig;
};
