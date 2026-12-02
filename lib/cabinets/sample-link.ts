import { cache } from 'react';

import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';

const SampleProductQuery = graphql(`
  query CabinetSampleProductQuery($entityId: Int!) {
    site {
      product(entityId: $entityId) {
        entityId
        path
        productOptions(first: 5) {
          edges {
            node {
              entityId
              displayName
              ... on MultipleChoiceOption {
                values(first: 50) {
                  edges {
                    node {
                      entityId
                      label
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

const sameFinish = (a: string, b: string) =>
  a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * The "Order sample" link for a sample product (sample.order_sample.product_id or a finish's own
 * sample.by_finish entry), shared by the collection header and the listing cards. The storefront
 * returns null for a product that is hidden or off this channel, and a link to that would 404
 * (the six Euro Max door samples were hidden on the live store, 2 Dec 2026), so no product → null
 * and the caller shows no sample button (or falls back to the collection page). The Euro samples
 * carry one Color option with a value per finish; when `finish` matches a value, the link
 * preselects it (?<optionId>=<valueId>, as the product cards do) so the shopper lands on the right
 * colour, not the first one. A failed lookup is a null too, never a thrown page.
 */
export const getSampleLink = cache(
  async (productId: number, finish: string | null): Promise<string | null> => {
    const product = await client
      .fetch({
        document: SampleProductQuery,
        variables: { entityId: productId },
        fetchOptions: { next: { revalidate } },
      })
      .then(({ data }) => data.site.product)
      .catch(() => null);

    if (!product) return null;

    const path = product.path.replace(/\/$/, '');
    const match =
      finish == null
        ? undefined
        : (product.productOptions.edges ?? []).flatMap(({ node: option }) =>
            'values' in option
              ? (option.values.edges ?? [])
                  .filter(({ node }) => sameFinish(node.label, finish))
                  .map(({ node }) => `${path}?${option.entityId}=${node.entityId}`)
              : [],
          )[0];

    return match ?? path;
  },
);

/** sample.order_sample / one entry of sample.by_finish: a sample product on the live store. */
export interface SampleInfo {
  product_id?: number;
  price?: string;
  /** The stored link (a path on this store, or a full URL); used only when no product id is set. */
  url?: string;
}

/** sample.by_finish: a finish's own sample product (Prism: one 13x13 door sample per colour on
 *  the live store), written by scripts/live/set-prism-finish-samples.py. Wins over order_sample. */
export type SamplesByFinish = Record<string, SampleInfo | undefined>;

// The finish's own sample when the collection has one per colour, else the collection's.
export function sampleForFinish(
  sample: SampleInfo | undefined,
  byFinish: SamplesByFinish | undefined,
  finish: string | null,
): SampleInfo | undefined {
  const own = finish == null ? undefined : byFinish?.[finish];

  return own?.product_id ? own : sample;
}

// The link for a sample: the channel-resolved product link (with the finish preselected when the
// product has that colour), else the stored URL; undefined when there is nothing to link.
export async function sampleHrefFor(
  sample: SampleInfo | undefined,
  finish: string | null,
): Promise<string | undefined> {
  if (sample?.product_id) return (await getSampleLink(sample.product_id, finish)) ?? undefined;

  return sample?.url || undefined;
}
