/* eslint-disable check-file/folder-naming-convention */
/*
 * Robots.txt route
 *
 * The rules come from the channel's robots.txt setting in BigCommerce; the Sitemap line is this
 * storefront's own (lib/seo/sitemap.ts), on the site's base URL: the preview host on previews,
 * the channel URL in production. Any Sitemap line typed into the BigCommerce setting is dropped
 * so robots.txt never names two hosts.
 */

import { getChannelIdFromLocale } from '~/channels.config';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { defaultLocale } from '~/i18n/locales';
import { getSiteBaseUrl } from '~/lib/seo/canonical';

const RobotsTxtQuery = graphql(`
  query RobotsTxtQuery {
    site {
      settings {
        robotsTxt
      }
    }
  }
`);

export const GET = async () => {
  const [{ data }, baseUrl] = await Promise.all([
    client.fetch({
      document: RobotsTxtQuery,
      channelId: getChannelIdFromLocale(defaultLocale),
      fetchOptions: { cache: 'no-store' }, // disable caching to get the latest robots.txt at build time
    }),
    getSiteBaseUrl(),
  ]);

  const rules = (data.site.settings?.robotsTxt ?? '')
    .split('\n')
    .filter((line) => !/^\s*sitemap\s*:/i.test(line))
    .join('\n')
    .trimEnd();

  const robotsTxt = `${rules}\n\nSitemap: ${baseUrl}/sitemap.xml\n`;

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=UTF-8',
    },
  });
};

export const dynamic = 'force-static';
