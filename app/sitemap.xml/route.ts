/* eslint-disable check-file/folder-naming-convention */
/*
 * The sitemap index, on this storefront's own URLs. See lib/seo/sitemap.ts for the layout.
 * BigCommerce's index is read only to learn how many child sitemaps of each type exist.
 */

import { getChannelIdFromLocale } from '~/channels.config';
import { client } from '~/client';
import { defaultLocale } from '~/i18n/locales';
import { getSiteBaseUrl } from '~/lib/seo/canonical';
import { childSitemapNames, sitemapIndex } from '~/lib/seo/sitemap';

export const GET = async () => {
  const [storeIndex, baseUrl] = await Promise.all([
    client.fetchSitemapIndex(getChannelIdFromLocale(defaultLocale)),
    getSiteBaseUrl(),
  ]);

  return new Response(sitemapIndex(baseUrl, childSitemapNames(storeIndex)), {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
};
