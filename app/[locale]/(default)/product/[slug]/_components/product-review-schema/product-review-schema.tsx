import { Product as ProductSchemaType, WithContext } from 'schema-dts';

import { FragmentOf } from '~/client/graphql';
import { JsonLd } from '~/components/seo/json-ld';
import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';

import { ProductReviewSchemaFragment } from './fragment';

interface Props {
  productPath: string;
  reviews: Array<FragmentOf<typeof ProductReviewSchemaFragment>>;
}

// The page's reviews as Review nodes on the same Product id the main product markup uses
// (`<url>#product`), so processors merge them into one record. Rendered on the server; the JSON
// is escaped by JsonLd so review text cannot break out of the script tag.
export const ProductReviewSchema = async ({ reviews, productPath }: Props) => {
  const base = await getSiteBaseUrl();

  const productReviewSchema: WithContext<ProductSchemaType> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${absoluteUrl(base, productPath)}#product`,
    review: reviews.map((review) => ({
      '@type': 'Review' as const,
      datePublished: review.createdAt.utc,
      ...(review.title ? { name: review.title } : {}),
      reviewBody: review.text,
      author: {
        '@type': 'Person' as const,
        name: review.author.name,
      },
      reviewRating: {
        '@type': 'Rating' as const,
        bestRating: 5,
        ratingValue: review.rating,
        worstRating: 1,
      },
    })),
  };

  return <JsonLd data={productReviewSchema} />;
};
