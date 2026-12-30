import { cache } from 'react';

import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { WebAnalyticsFragment } from '~/components/analytics/fragment';
import { ScriptsFragment } from '~/components/consent-manager/scripts-fragment';

// What the lean landing-page root layout (app/(lp)) needs from the store: the cookie-consent
// settings and scripts for ConsentManager, and the web-analytics settings and channel for
// AnalyticsProvider. The storefront's own root layout asks for more (SEO, logo, …).
const LandingRootQuery = graphql(
  `
    query LandingRootQuery {
      site {
        settings {
          privacy {
            cookieConsentEnabled
            privacyPolicyUrl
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

export const getLandingRootData = cache(async () => {
  return await client.fetch({
    document: LandingRootQuery,
    fetchOptions: { next: { revalidate } },
  });
});
