import 'server-only';

import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';
import { breadcrumbId, organizationId, webPageId, websiteId } from '~/lib/seo/schema';

import { JsonLd } from './json-ld';

export interface WebPageListItem {
  name: string;
  path: string;
}

interface Props {
  type: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  path: string;
  name: string;
  description?: string;
  // Points the page at the business (About, Contact, home): `about` for the company pages.
  aboutBusiness?: boolean;
  // The page's main list in display order (a category's products, the showroom directory).
  items?: WebPageListItem[];
  // Whether the page renders a breadcrumb trail (the list then references it by id).
  hasBreadcrumb?: boolean;
}

// The page-type node: identifies the page, ties it to the WebSite (and to the business where it
// is about the business), and carries the page's main list as an ItemList when there is one.
export async function WebPageSchema({
  type,
  path,
  name,
  description,
  aboutBusiness = false,
  items,
  hasBreadcrumb = true,
}: Props) {
  const base = await getSiteBaseUrl();

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': type,
        '@id': webPageId(base, path),
        url: absoluteUrl(base, path),
        name,
        ...(description ? { description } : {}),
        isPartOf: { '@id': websiteId(base) },
        ...(hasBreadcrumb && path !== '/'
          ? { breadcrumb: { '@id': breadcrumbId(base, path) } }
          : {}),
        ...(aboutBusiness ? { about: { '@id': organizationId(base) } } : {}),
        ...(items && items.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                itemListElement: items.map((item, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  name: item.name,
                  url: absoluteUrl(base, item.path),
                })),
              },
            }
          : {}),
      }}
    />
  );
}
