import { collectionProgramPath } from '~/lib/cabinets/collection-url';
import { PAGE_META } from '~/lib/seo/page-meta';
import { backendUserAgent } from '~/user-agent';

import { canonicalPath } from './social';

// The XML sitemap is served from this storefront, with this storefront's URLs:
//
//   /sitemap.xml                 index  -> /sitemaps/pages.xml + one child per BigCommerce child
//   /sitemaps/pages.xml          the code pages (home, showrooms, /mykitchen, policies...)
//   /sitemaps/products-1.xml ... BigCommerce's own product / category / brand / news sitemaps,
//                                fetched from the store and re-hosted on this site's base URL
//
// BigCommerce keeps the catalogue lists current (visibility, new products, removals); this code
// only changes the host, so Google reads every URL on the domain it is crawling instead of the
// store's internal mybigcommerce.com address, which it cannot follow.

const CHILD_TYPES = new Set(['products', 'categories', 'brands', 'news', 'pages']);

// Child names ("products-3", "news-1") from BigCommerce's sitemap index XML.
export function childSitemapNames(indexXml: string): string[] {
  return [...indexXml.matchAll(/type=([a-z]+)(?:&amp;|&)page=(\d+)/g)]
    .map((match) => `${match[1]}-${match[2]}`)
    .filter((name) => CHILD_TYPES.has(name.split('-')[0] ?? ''));
}

// "products-3" -> { type: 'products', page: 3 }; anything else -> null.
export function parseChildSitemapName(name: string): { type: string; page: number } | null {
  const match = /^([a-z]+)-(\d+)$/.exec(name);

  if (!match || !CHILD_TYPES.has(match[1] ?? '')) return null;

  return { type: match[1] ?? '', page: Number(match[2]) };
}

// One of BigCommerce's child sitemaps for this channel, as the store serves it (URLs on the
// channel's own host). Cached for an hour per child.
export async function fetchStoreSitemap(
  channelId: string,
  type: string,
  page: number,
): Promise<string> {
  const storeHash = process.env.BIGCOMMERCE_STORE_HASH ?? '';
  const domain = process.env.BIGCOMMERCE_GRAPHQL_API_DOMAIN ?? 'mybigcommerce.com';
  const url = new URL(`https://store-${storeHash}-${channelId}.${domain}/xmlsitemap.php`);

  url.searchParams.set('type', type);
  url.searchParams.set('page', String(page));

  const trustedProxySecret = process.env.BIGCOMMERCE_TRUSTED_PROXY_SECRET;
  const response = await fetch(url, {
    headers: {
      Accept: 'application/xml',
      'User-Agent': backendUserAgent,
      ...(trustedProxySecret && { 'X-BC-Trusted-Proxy-Secret': trustedProxySecret }),
    },
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`Unable to get sitemap ${type}/${page}: ${response.statusText}`);
  }

  return response.text();
}

// Every <loc> moved from the store's host to this site's base URL (no trailing slash on base),
// with the site's trailing-slash rule applied so each entry matches the page's canonical URL.
// Entries for paths that are code pages here (the home page, /cabinets, /doors, /siding, /samples,
// the brand index…) are dropped: pages.xml already lists them, and BigCommerce's category or
// web-page entry for the same URL would be a duplicate.
export function rehostSitemap(xml: string, baseUrl: string): string {
  const codePaths = new Set(
    [...staticPagePaths(), '/brands', '/'].map((path) => canonicalPath(path)),
  );

  return xml
    .replace(
      /<url>\s*<loc>\s*https?:\/\/[^/<\s]+(\/[^<\s]*)?\s*<\/loc>\s*<\/url>/g,
      (match, path: string | undefined) => {
        const canonical = canonicalPath(path ?? '/');

        if (codePaths.has(canonical)) return '';

        return match.replace(/<loc>[^<]*<\/loc>/, `<loc>${baseUrl}${canonical}</loc>`);
      },
    )
    .replace(
      // Entries with extra tags (lastmod, priority…) are re-hosted the plain way.
      /<loc>\s*https?:\/\/[^/<\s]+(\/[^<\s]*)?\s*<\/loc>/g,
      (_match, path: string | undefined) => `<loc>${baseUrl}${canonicalPath(path ?? '/')}</loc>`,
    );
}

// Code pages that are not in lib/seo/page-meta.ts (their copy lives in the page file).
const EXTRA_CODE_PAGES = [
  '/cabinets',
  '/cabinets/assembled-cabinets',
  '/cabinets/rta-cabinets',
  '/doors',
  '/siding',
  '/countertops/get-a-quote',
  '/offers-free-appliance',
  '/offers-countertop-pricing',
];

// Account, cart, sign-in, search and the "thanks" pages after a form are not for search engines.
// The visualizer is parked until the tool ships (20 Dec 2026) and Quick Ship is withdrawn
// (27 Dec 2026); see their page.tsx files.
const NOT_FOR_SITEMAP =
  /^\/(account|cart|login|register|gift-certificates|search|sitemap)(\/|$)|^\/(mykitchen\/visualize-my-kitchen|quick-ship-cabinets)$/;

export function staticPagePaths(): string[] {
  const paths = [...Object.keys(PAGE_META), ...EXTRA_CODE_PAGES].filter(
    (path) => !NOT_FOR_SITEMAP.test(path) && !path.endsWith('/confirmed'),
  );

  return [...new Set(paths)].sort();
}

const escapeXml = (value: string) => value.replace(/&/g, '&amp;');

// The code pages as a urlset on this site's base URL.
export function staticPagesSitemap(baseUrl: string): string {
  const urls = staticPagePaths()
    .map((path) => `  <url><loc>${escapeXml(`${baseUrl}${canonicalPath(path)}`)}</loc></url>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

// The index that points at every child above.
export function sitemapIndex(baseUrl: string, childNames: string[]): string {
  const entries = ['pages', ...childNames]
    .map((name) => `  <sitemap><loc>${baseUrl}/sitemaps/${name}.xml</loc></sitemap>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
}

// Cabinet collections live at one URL per program (/cabinets/rta-cabinets/avon), and their bare
// category path redirects, so BigCommerce's category entry for a collection is replaced by the
// program URLs the collection sells in; a collection sold in neither (inactive) is dropped.
export function expandCollectionUrls(
  xml: string,
  baseUrl: string,
  programsBySlug: ReadonlyMap<string, ReadonlyArray<'assembled' | 'rta'>>,
): string {
  return xml.replace(
    /<url>\s*<loc>([^<]*\/cabinets\/([a-z0-9-]+))\/?<\/loc>\s*<\/url>/g,
    (_match, _loc: string, slug: string) => {
      const programs = programsBySlug.get(slug);

      // Every child of /cabinets on the Catalyst tree is a collection; one the listings do not
      // carry (inactive or unpriced) has no page worth listing.
      if (programs == null) return '';

      return programs
        .map(
          (program) =>
            `<url><loc>${baseUrl}${canonicalPath(collectionProgramPath(`/cabinets/${slug}`, program))}</loc></url>`,
        )
        .join('');
    },
  );
}
