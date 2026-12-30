import { cache } from 'react';

import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { CABINETS_CATEGORY_ID } from '~/lib/cabinets/cabinet-lines-data';

import { parseClosures, type ShowroomClosure } from './showroom-closures';

// The showroom closures as visitors see them: the showrooms.closures metafield on the Cabinets
// parent, read through the storefront API so it is cached like the rest of the catalog (an hour,
// or until the admin saves: saveClosuresAction refreshes the tag). Never throws: with no
// metafield, or on any error, there are simply no closures.

export const SHOWROOM_CLOSURES_TAG = 'showroom-closures';

const ShowroomClosuresQuery = graphql(`
  query ShowroomClosuresQuery($entityId: Int!) {
    site {
      category(entityId: $entityId) {
        showrooms: metafields(namespace: "showrooms") {
          edges {
            node {
              key
              value
            }
          }
        }
      }
    }
  }
`);

export const getShowroomClosures = cache(async (): Promise<ShowroomClosure[]> => {
  try {
    const { data } = await client.fetch({
      document: ShowroomClosuresQuery,
      variables: { entityId: CABINETS_CATEGORY_ID },
      fetchOptions: { next: { revalidate, tags: [SHOWROOM_CLOSURES_TAG] } },
    });
    const raw = data.site.category?.showrooms.edges?.find((e) => e.node.key === 'closures')?.node
      .value;

    return parseClosures(raw);
  } catch {
    return [];
  }
});
