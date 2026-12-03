import { cache } from 'react';

import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';

import { brandDisplayName, brandLogoFor } from './brand-logos';

const BrandsPageQuery = graphql(`
  query BrandsPageQuery($after: String) {
    site {
      brands(first: 50, after: $after) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          node {
            entityId
            name
            path
            defaultImage {
              url: urlTemplate(lossy: true)
              altText
            }
            products(first: 1) {
              edges {
                node {
                  entityId
                }
              }
            }
          }
        }
      }
    }
  }
`);

export interface BrandIndexItem {
  entityId: number;
  name: string;
  href: string;
  logo?: { src: string; alt: string; scale?: number };
}

// One page of brands (50) from the storefront API, cached like the rest of the catalogue.
async function fetchBrandsPage(after: string | null) {
  const { data } = await client.fetch({
    document: BrandsPageQuery,
    variables: { after },
    fetchOptions: { next: { revalidate } },
  });

  return data.site.brands;
}

// Every brand with products on the channel, A to Z, for the /brands index. BigCommerce pages brands 50 at a
// time; the store has about 70, so this is two requests.
export const getAllBrands = cache(async (): Promise<BrandIndexItem[]> => {
  const items: BrandIndexItem[] = [];
  let after: string | null = null;

  do {
    // eslint-disable-next-line no-await-in-loop
    const brands = await fetchBrandsPage(after);

    brands.edges?.forEach(({ node }) => {
      // A brand with nothing to sell on this channel (20 of ~70 today) would open an empty page.
      if ((node.products.edges?.length ?? 0) === 0) return;

      items.push({
        entityId: node.entityId,
        name: brandDisplayName(node.name),
        href: node.path,
        logo: brandLogoFor(
          node.name,
          node.defaultImage
            ? {
                url: node.defaultImage.url.replace('{:size}', '400w'),
                altText: node.defaultImage.altText,
              }
            : null,
        ),
      });
    });

    after = brands.pageInfo.hasNextPage ? (brands.pageInfo.endCursor ?? null) : null;
  } while (after);

  return items.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
});
