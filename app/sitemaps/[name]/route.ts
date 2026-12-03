/*
 * One child sitemap: /sitemaps/pages.xml (the code pages) or /sitemaps/<type>-<n>.xml, which is
 * BigCommerce's own child sitemap for the channel with every URL moved onto this site's host.
 */

import { getChannelIdFromLocale } from '~/channels.config';
import { defaultLocale } from '~/i18n/locales';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';
import { getSiteBaseUrl } from '~/lib/seo/canonical';
import {
  expandCollectionUrls,
  fetchStoreSitemap,
  parseChildSitemapName,
  rehostSitemap,
  staticPagesSitemap,
} from '~/lib/seo/sitemap';

const xmlResponse = (body: string) =>
  new Response(body, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });

export const GET = async (_request: Request, { params }: { params: Promise<{ name: string }> }) => {
  const { name } = await params;
  const key = name.replace(/\.xml$/, '');
  const baseUrl = await getSiteBaseUrl();

  if (key === 'pages') {
    return xmlResponse(staticPagesSitemap(baseUrl));
  }

  const child = parseChildSitemapName(key);

  if (!child) {
    return new Response('Not found', { status: 404 });
  }

  const channelId =
    getChannelIdFromLocale(defaultLocale) ?? process.env.BIGCOMMERCE_CHANNEL_ID ?? '';
  const storeXml = await fetchStoreSitemap(channelId, child.type, child.page);
  const rehosted = rehostSitemap(storeXml, baseUrl);

  if (child.type !== 'categories') return xmlResponse(rehosted);

  return xmlResponse(expandCollectionUrls(rehosted, baseUrl, await collectionPrograms()));
};

// slug -> the programs each cabinet collection is sold in, from the two program listings.
async function collectionPrograms(): Promise<Map<string, Array<'assembled' | 'rta'>>> {
  const map = new Map<string, Array<'assembled' | 'rta'>>();
  const slugOf = (href: string) => href.split('/').filter(Boolean).pop() ?? '';
  const [assembled, rta] = await Promise.all([
    getCabinetLines('assembled'),
    getCabinetLines('rta'),
  ]);

  assembled.forEach((line) => map.set(slugOf(line.href), ['assembled']));
  rta.forEach((line) => {
    const slug = slugOf(line.href);

    map.set(slug, [...(map.get(slug) ?? []), 'rta']);
  });

  return map;
}
