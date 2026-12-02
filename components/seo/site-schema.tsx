import 'server-only';

import { getSiteBaseUrl } from '~/lib/seo/canonical';
import { organizationNode, websiteNode } from '~/lib/seo/schema';

import { JsonLd } from './json-ld';

// The one business record and the one website record, on every page (root layout). Other nodes
// reference these by id. No sitelinks SearchAction (retired by Google) and no self-rating.
export async function SiteSchema() {
  const base = await getSiteBaseUrl();

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@graph': [organizationNode(base), websiteNode(base)],
      }}
    />
  );
}
