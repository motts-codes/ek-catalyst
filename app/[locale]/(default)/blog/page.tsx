import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SearchParams } from 'nuqs';
import { createSearchParamsCache, parseAsInteger, parseAsString } from 'nuqs/server';

import { Streamable } from '@/vibes/soul/lib/streamable';
import { FeaturedBlogPostList } from '@/vibes/soul/sections/featured-blog-post-list';
import { defaultPageInfo, pageInfoTransformer } from '~/data-transformers/page-info-transformer';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { getMetadataAlternates } from '~/lib/seo/canonical';
import { pageMeta } from '~/lib/seo/page-meta';
import { socialMeta } from '~/lib/seo/social';

import { getBlog, getBlogPosts } from './page-data';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}

const defaultPostLimit = 9;

const searchParamsCache = createSearchParamsCache({
  tag: parseAsString,
  before: parseAsString,
  after: parseAsString,
  limit: parseAsInteger.withDefault(defaultPostLimit),
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const blog = await getBlog();
  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: '/blog', locale });
  const seo = pageMeta('/blog');

  // BigCommerce names the blog plain "Blog" with no description, so the SEO team's copy
  // (lib/seo/page-meta.ts) is used unless Makeswift sets its own.
  return {
    title: makeswiftMetadata?.title ? { absolute: makeswiftMetadata.title } : seo.title,
    description: makeswiftMetadata?.description || seo.description,
    ...(blog?.path && {
      alternates: await getMetadataAlternates({ path: blog.path, locale }),
      ...socialMeta({ path: blog.path }),
    }),
  };
}

async function listBlogPosts(searchParamsPromise: Promise<SearchParams>) {
  const searchParamsParsed = searchParamsCache.parse(await searchParamsPromise);
  const blogPosts = await getBlogPosts(searchParamsParsed);
  const posts = blogPosts?.posts ?? [];

  return posts;
}

async function getEmptyStateTitle(): Promise<string | null> {
  const t = await getTranslations('Blog.Empty');

  return t('title');
}

async function getEmptyStateSubtitle(): Promise<string | null> {
  const t = await getTranslations('Blog.Empty');

  return t('subtitle');
}

async function getPaginationInfo(searchParamsPromise: Promise<SearchParams>) {
  const searchParamsParsed = searchParamsCache.parse(await searchParamsPromise);
  const blogPosts = await getBlogPosts(searchParamsParsed);

  return pageInfoTransformer(blogPosts?.pageInfo ?? defaultPageInfo);
}

export default async function Blog(props: Props) {
  const { locale } = await props.params;

  setRequestLocale(locale);

  const t = await getTranslations('Blog');

  const searchParamsParsed = searchParamsCache.parse(await props.searchParams);
  const { tag } = searchParamsParsed;
  const blog = await getBlog();

  if (!blog) {
    return notFound();
  }

  const tagCrumb = tag ? [{ label: tag, href: '#' }] : [];

  return (
    <FeaturedBlogPostList
      breadcrumbs={[
        {
          label: t('home'),
          href: '/',
        },
        {
          label: blog.name,
          href: tag ? blog.path : '#',
        },
        ...tagCrumb,
      ]}
      description={
        blog.description ||
        'Practical help with planning, pricing and living with a new kitchen, from the people who build the cabinets.'
      }
      emptyStateSubtitle={Streamable.from(getEmptyStateSubtitle)}
      emptyStateTitle={Streamable.from(getEmptyStateTitle)}
      kicker="Blog"
      paginationInfo={Streamable.from(() => getPaginationInfo(props.searchParams))}
      placeholderCount={6}
      posts={Streamable.from(() => listBlogPosts(props.searchParams))}
      title="Ideas and guides for the kitchen you're planning"
    />
  );
}
