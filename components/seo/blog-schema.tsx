import 'server-only';

import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';
import { organizationId, webPageId } from '~/lib/seo/schema';

import { JsonLd } from './json-ld';

export const blogId = (base: string, blogPath: string) => `${absoluteUrl(base, blogPath)}#blog`;

const blogPostingId = (base: string, path: string) => `${absoluteUrl(base, path)}#blogposting`;

interface PostSummary {
  name: string;
  path: string;
  /** ISO date, the post's publishedDate.utc from BigCommerce. */
  publishedAt: string;
  image?: { url: string; alt?: string } | null;
}

interface BlogPostingProps extends PostSummary {
  description?: string | null;
  author?: string | null;
  tags?: string[];
  /** The blog's own path ("/blog"), so the post points back at the Blog node. */
  blogPath: string;
}

// The 1200px rendition of a BigCommerce image URL template (Google wants >= 1200px wide).
const imageUrl = (url: string) => url.replace('{:size}', '1200w');

// BlogPosting for one post: headline, summary, picture, dates, who wrote and published it, and
// the WebPage it is the main entity of. BigCommerce gives no modified date, so none is claimed;
// a named author is a Person, otherwise the business is the author.
export async function BlogPostingSchema({
  name,
  path,
  publishedAt,
  image,
  description,
  author,
  tags = [],
  blogPath,
}: BlogPostingProps) {
  const base = await getSiteBaseUrl();

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        '@id': blogPostingId(base, path),
        headline: name,
        url: absoluteUrl(base, path),
        ...(description ? { description } : {}),
        ...(image ? { image: [imageUrl(image.url)] } : {}),
        datePublished: publishedAt,
        author: author ? { '@type': 'Person', name: author } : { '@id': organizationId(base) },
        publisher: { '@id': organizationId(base) },
        mainEntityOfPage: { '@id': webPageId(base, path) },
        isPartOf: { '@id': blogId(base, blogPath) },
        ...(tags.length > 0 ? { keywords: tags.join(', ') } : {}),
        inLanguage: 'en-US',
      }}
    />
  );
}

interface BlogProps {
  name: string;
  path: string;
  description?: string | null;
  /** The posts this view of the index lists, in display order. */
  posts: PostSummary[];
}

// The Blog node for the index, with the listed posts as BlogPosting summaries that share the
// ids the post pages use, so the two join up.
export async function BlogSchema({ name, path, description, posts }: BlogProps) {
  const base = await getSiteBaseUrl();

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'Blog',
        '@id': blogId(base, path),
        name,
        url: absoluteUrl(base, path),
        ...(description ? { description } : {}),
        publisher: { '@id': organizationId(base) },
        inLanguage: 'en-US',
        blogPost: posts.map((post) => ({
          '@type': 'BlogPosting',
          '@id': blogPostingId(base, post.path),
          headline: post.name,
          url: absoluteUrl(base, post.path),
          datePublished: post.publishedAt,
          ...(post.image ? { image: imageUrl(post.image.url) } : {}),
        })),
      }}
    />
  );
}
