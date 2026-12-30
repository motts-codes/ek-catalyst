import { readFragment } from 'gql.tada';
import { cache } from 'react';

import { LayoutQuery } from '~/app/[locale]/(default)/page-data';
import { client } from '~/client';
import { revalidate } from '~/client/revalidate-target';
import { FooterFragment } from '~/components/footer/fragment';

export interface SocialLink {
  name: string;
  href: string;
}

// The store's social links (BigCommerce store settings), the same source the storefront footer
// reads, for the landing-page footer's legal strip.
export const getLandingSocialLinks = cache(async (): Promise<SocialLink[]> => {
  try {
    const { data } = await client.fetch({
      document: LayoutQuery,
      fetchOptions: { next: { revalidate } },
    });
    const site = readFragment(FooterFragment, data).site;

    return (site.settings?.socialMediaLinks ?? []).map((link) => ({
      name: link.name,
      href: link.url,
    }));
  } catch {
    return [];
  }
});
