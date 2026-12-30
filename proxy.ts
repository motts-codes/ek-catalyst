import { composeProxies } from './proxies/compose-proxies';
import { withAnalyticsCookies } from './proxies/with-analytics-cookies';
import { withAuth } from './proxies/with-auth';
import { withCanonicalHost } from './proxies/with-canonical-host';
import { withChannelId } from './proxies/with-channel-id';
import { withGraphqlProxy } from './proxies/with-graphql-proxy';
import { withIntl } from './proxies/with-intl';
import { withMakeswift } from './proxies/with-makeswift';
import { withPreviewGate } from './proxies/with-preview-gate';
import { withRoutes } from './proxies/with-routes';

export const proxy = composeProxies(
  // First: on preview deployments with PREVIEW_PASSWORD set, nothing below runs until the
  // visitor has entered the password (see proxies/with-preview-gate.ts).
  withPreviewGate,
  // Production on a *.vercel.app host → the real domain (see proxies/with-canonical-host.ts).
  withCanonicalHost,
  withAuth,
  withMakeswift,
  withIntl,
  withAnalyticsCookies,
  withChannelId,
  withGraphqlProxy,
  withRoutes,
);

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - _vercel (vercel internals, eg: web vitals)
     * - favicon.ico (favicon file)
     * - admin (admin panel)
     * - sitemap.xml (sitemap index route) and sitemaps/* (its child sitemaps)
     * - xmlsitemap.php (legacy sitemap route)
     * - robots.txt (robots route)
     * - product_images (redirected to the BigCommerce CDN in next.config.ts)
     * - images, videos (files under public/)
     * - images (static assets in /public/images — otherwise withRoutes tries to resolve them as
     *   BigCommerce entities and 404s)
     * - cabinet-admin (internal admin panel — a top-level route, not locale-prefixed or a BC entity)
     */
    '/((?!api|admin|cabinet-admin|_next/static|_next/image|_vercel|favicon.ico|xmlsitemap.php|sitemap.xml|sitemaps|robots.txt|images|videos|product_images).*)',
  ],
};
