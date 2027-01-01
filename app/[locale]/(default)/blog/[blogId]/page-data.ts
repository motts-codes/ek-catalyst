import { cache } from 'react';

import { client } from '~/client';
import { graphql, VariablesOf } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';

const BlogPageQuery = graphql(`
  query BlogPageQuery($entityId: Int!) {
    site {
      content {
        blog {
          name
          path
          post(entityId: $entityId) {
            author
            htmlBody
            name
            path
            plainTextSummary(characterLimit: 220)
            publishedDate {
              utc
            }
            tags
            thumbnailImage {
              altText
              url: urlTemplate(lossy: true)
            }
            seo {
              pageTitle
              metaDescription
              metaKeywords
            }
          }
        }
      }
    }
  }
`);

type Variables = VariablesOf<typeof BlogPageQuery>;

export const getBlogPageData = cache(async (variables: Variables) => {
  // A slug the router could not resolve lands here as the raw text; the API rejects a non-integer
  // id with a 400, which surfaced as a 500 page. Unknown posts are a 404 like everything else.
  if (!Number.isInteger(variables.entityId) || variables.entityId <= 0) {
    return null;
  }

  const response = await client.fetch({
    document: BlogPageQuery,
    variables,
    fetchOptions: { next: { revalidate } },
  });

  const { blog } = response.data.site.content;

  if (!blog?.post) {
    return null;
  }

  return blog;
});
