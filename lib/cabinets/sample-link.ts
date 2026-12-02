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
        availabilityV2 {
          status
        }
        inventory {
          isInStock
        }
        productOptions(first: 5) {
          edges {
            node {
              entityId
              displayName
              isRequired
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
export const getSampleTarget = cache(
  async (productId: number, finish: string | null): Promise<SampleTarget | null> => {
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
                  .map(({ node }) => ({ optionId: option.entityId, valueId: node.entityId }))
              : [],
          )[0];

    // Cartable only when the store will take the add: in stock, and no required option beyond
    // the colour we can name (a required modifier needs the product page's form).
    const required = (product.productOptions.edges ?? []).filter(
      ({ node }) => node.isRequired && !('values' in node && match),
    );
    const purchasable =
      product.availabilityV2.status === 'Available' &&
      product.inventory.isInStock &&
      required.length === 0;

    return {
      productId,
      href: match ? `${path}?${match.optionId}=${match.valueId}` : path,
      option: match ? `${match.optionId}:${match.valueId}` : undefined,
      purchasable,
    };
  },
);

// The same, as the link only.
export async function getSampleLink(productId: number, finish: string | null) {
  return (await getSampleTarget(productId, finish))?.href ?? null;
}

/** A sample ready to be carted or linked: the product on this channel, the colour as the
 *  "optionId:valueId" the add-to-cart action takes (when the product has that colour), and the
 *  product page link with that colour preselected. */
export interface SampleTarget {
  productId: number;
  href: string;
  option?: string;
  /** False when a direct add would be refused (out of stock, a required option we cannot set):
   *  the page then links to the product page instead of carting. */
  purchasable: boolean;
}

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

// The cartable sample for a collection page: the product on this channel with the page's colour
// (undefined when hidden / off-channel, or when the metafield holds only a URL).
export async function sampleTargetFor(
  sample: SampleInfo | undefined,
  finish: string | null,
): Promise<SampleTarget | undefined> {
  return sample?.product_id
    ? ((await getSampleTarget(sample.product_id, finish)) ?? undefined)
    : undefined;
}
