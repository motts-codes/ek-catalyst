import 'server-only';

import type { Breadcrumb } from '@/vibes/soul/sections/breadcrumbs';
import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';
import { breadcrumbId } from '~/lib/seo/schema';

import { JsonLd } from './json-ld';

// BreadcrumbList for the trail the page shows: positions from 1, absolute URLs, and only when
// there are at least two steps (Google ignores a Home-only trail). The current page is the last
// step, named without a link target.
export async function BreadcrumbSchema({ breadcrumbs }: { breadcrumbs: Breadcrumb[] }) {
  if (breadcrumbs.length < 2) return null;

  const base = await getSiteBaseUrl();
  const last = breadcrumbs.length - 1;
  const pagePath = breadcrumbs[last]?.href ?? '/';

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId(base, pagePath),
        itemListElement: breadcrumbs.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.label,
          ...(index < last && crumb.href !== '#' ? { item: absoluteUrl(base, crumb.href) } : {}),
        })),
      }}
    />
  );
}
