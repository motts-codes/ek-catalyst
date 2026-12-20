'use server';

import { BigCommerceGQLError, removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { SubmissionResult } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod';
import { getTranslations } from 'next-intl/server';
import { z } from 'zod';

import { SearchResult } from '@/vibes/soul/primitives/navigation';
import { getSessionCustomerAccessToken } from '~/auth';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { searchResultsTransformer } from '~/data-transformers/search-results-transformer';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { quickSiteMatches } from '~/lib/search/quick-matches';

import { SearchProductFragment } from './fragment';

const GetQuickSearchResultsQuery = graphql(
  `
    query getQuickSearchResults(
      $filters: SearchProductsFiltersInput!
      $currencyCode: currencyCode
    ) {
      site {
        settings {
          tax {
            plp
          }
        }
        search {
          searchProducts(filters: $filters) {
            products(first: 5) {
              edges {
                node {
                  ...SearchProductFragment
                }
              }
            }
          }
        }
      }
    }
  `,
  [SearchProductFragment],
);

export async function search(
  prevState: {
    lastResult: SubmissionResult | null;
    searchResults: SearchResult[] | null;
    emptyStateTitle?: string;
    emptyStateSubtitle?: string;
  },
  formData: FormData,
): Promise<{
  lastResult: SubmissionResult | null;
  searchResults: SearchResult[] | null;
  emptyStateTitle: string;
  emptyStateSubtitle: string;
}> {
  const t = await getTranslations('Components.Header.Search');
  const submission = parseWithZod(formData, { schema: z.object({ term: z.string() }) });
  const emptyStateTitle = t('pressEnterTitle', {
    term: submission.status === 'success' ? submission.value.term : '',
  });
  const emptyStateSubtitle = t('pressEnterSubtitle');

  if (submission.status !== 'success') {
    return {
      lastResult: submission.reply(),
      searchResults: prevState.searchResults,
      emptyStateTitle,
      emptyStateSubtitle,
    };
  }

  if (submission.value.term.length < 3) {
    return {
      lastResult: submission.reply(),
      searchResults: null,
      emptyStateTitle,
      emptyStateSubtitle,
    };
  }

  const customerAccessToken = await getSessionCustomerAccessToken();

  const currencyCode = await getPreferredCurrencyCode();

  // Our own matches run beside the product query; they are static data plus the cached
  // collection list, so they never slow the dropdown down.
  const siteMatches = quickSiteMatches(submission.value.term);

  try {
    const response = await client.fetch({
      document: GetQuickSearchResultsQuery,
      variables: { filters: { searchTerm: submission.value.term }, currencyCode },
      customerAccessToken,
      fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
    });

    const { products } = response.data.site.search.searchProducts;
    const taxDisplay = response.data.site.settings?.tax?.plp;
    const productResults = await searchResultsTransformer(
      removeEdgesAndNodes(products),
      taxDisplay,
    );

    // Suggestions only while typing: our matches plus BigCommerce's category and brand links.
    // Product tiles are left to the results page, which lays them out properly (Arun, 20 Dec 2026).
    const links = productResults.filter((result) => result.type === 'links');
    const allProducts = {
      type: 'links' as const,
      title: t('products'),
      links: [
        {
          label: t('seeAllProducts', { term: submission.value.term }),
          href: `/search?term=${encodeURIComponent(submission.value.term)}`,
        },
      ],
    };

    return {
      lastResult: submission.reply(),
      searchResults: [...(await siteMatches), ...links, allProducts],
      emptyStateTitle,
      emptyStateSubtitle,
    };
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    if (error instanceof BigCommerceGQLError) {
      return {
        lastResult: submission.reply({
          formErrors: error.errors.map(({ message }) => message),
        }),
        searchResults: prevState.searchResults,
        emptyStateTitle,
        emptyStateSubtitle,
      };
    }

    if (error instanceof Error) {
      return {
        lastResult: submission.reply({ formErrors: [error.message] }),
        searchResults: prevState.searchResults,
        emptyStateTitle,
        emptyStateSubtitle,
      };
    }

    return {
      lastResult: submission.reply({
        formErrors: [t('somethingWentWrong')],
      }),
      searchResults: prevState.searchResults,
      emptyStateTitle,
      emptyStateSubtitle,
    };
  }
}
