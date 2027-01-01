import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { cache } from 'react';

import { BlogPostContent, BlogPostContentBlogPost } from '@/vibes/soul/sections/blog-post-content';
import { Breadcrumb } from '@/vibes/soul/sections/breadcrumbs';
import { FaqSchema } from '@/vibes/soul/sections/faq/faq-schema';
import { BlogPostingSchema } from '~/components/seo/blog-schema';
import { BreadcrumbSchema } from '~/components/seo/breadcrumb-schema';
import { WebPageSchema } from '~/components/seo/web-page-schema';
import { rewriteWysiwygContentUrls } from '~/data-transformers/html-content-transformer';
import { prepareBlogPostHtml } from '~/lib/blog/post-html';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { getMetadataAlternates } from '~/lib/seo/canonical';
import { socialMeta } from '~/lib/seo/social';

import { getBlogPageData } from './page-data';

const cachedBlogPageDataVariables = cache((blogId: string) => ({ entityId: Number(blogId) }));

interface Props {
  params: Promise<{
    locale: string;
    blogId: string;
  }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { blogId, locale } = await params;

  const variables = cachedBlogPageDataVariables(blogId);

  const blog = await getBlogPageData(variables);
  const blogPost = blog?.post;

  if (!blogPost) {
    return {};
  }

  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: blogPost.path, locale });
  const { pageTitle, metaDescription, metaKeywords } = blogPost.seo;

  return {
    title: makeswiftMetadata?.title || pageTitle || blogPost.name,
    ...((makeswiftMetadata?.description || metaDescription) && {
      description: makeswiftMetadata?.description || metaDescription,
    }),
    ...(metaKeywords && { keywords: metaKeywords.split(',') }),
    ...(blogPost.path && {
      alternates: await getMetadataAlternates({ path: blogPost.path, locale }),
      ...socialMeta({
        path: blogPost.path,
        type: 'article',
        image: blogPost.thumbnailImage
          ? {
              url: blogPost.thumbnailImage.url.replace('{:size}', '1200x630'),
              alt: blogPost.thumbnailImage.altText,
            }
          : undefined,
      }),
    }),
  };
}

async function getBlogPost(props: Props): Promise<BlogPostContentBlogPost> {
  const format = await getFormatter();

  const { blogId } = await props.params;

  const variables = cachedBlogPageDataVariables(blogId);

  const blog = await getBlogPageData(variables);
  const blogPost = blog?.post;

  if (!blog || !blogPost) {
    return notFound();
  }

  const { html, toc } = prepareBlogPostHtml(rewriteWysiwygContentUrls(blogPost.htmlBody));

  return {
    author: blogPost.author ?? undefined,
    title: blogPost.name,
    content: html,
    toc,
    date: format.dateTime(new Date(blogPost.publishedDate.utc)),
    image: blogPost.thumbnailImage
      ? { alt: blogPost.thumbnailImage.altText, src: blogPost.thumbnailImage.url }
      : undefined,
    tags: blogPost.tags.map((tag) => ({
      label: tag,
      link: {
        href: `${blog.path}?tag=${tag}`,
      },
    })),
  };
}

async function getBlogPostBreadcrumbs(props: Props): Promise<Breadcrumb[]> {
  const t = await getTranslations('Blog');

  const { blogId } = await props.params;

  const variables = cachedBlogPageDataVariables(blogId);

  const blog = await getBlogPageData(variables);
  const blogPost = blog?.post;

  if (!blog || !blogPost) {
    return notFound();
  }

  return [
    {
      label: t('home'),
      href: '/',
    },
    {
      label: blog.name,
      href: blog.path,
    },
    {
      label: blogPost.name,
      href: '#',
    },
  ];
}

export default async function Blog(props: Props) {
  const { blogId, locale } = await props.params;

  setRequestLocale(locale);

  // Resolve the post before anything streams, so an unknown post is a real 404 response rather
  // than a not-found body behind a 200 (the read is cached; the sections below reuse it).
  if (!(await getBlogPageData(cachedBlogPageDataVariables(blogId)))?.post) {
    return notFound();
  }

  return (
    <>
      <BlogPostSchemas props={props} />
      <BlogPostContent blogPost={getBlogPost(props)} breadcrumbs={getBlogPostBreadcrumbs(props)} />
    </>
  );
}

// The post's structured data: its breadcrumb trail, the WebPage node, the BlogPosting itself
// (with the post's summary, picture, date, author and tags), all joined by shared ids, and the
// FAQPage for posts whose body carries a FAQ (pasted JSON-LD or a visible Q&A section).
async function BlogPostSchemas({ props }: { props: Props }) {
  const { blogId } = await props.params;
  const blog = await getBlogPageData(cachedBlogPageDataVariables(blogId));
  const blogPost = blog?.post;

  if (!blog || !blogPost) return null;

  const crumbs = await getBlogPostBreadcrumbs(props);
  // The trail's last step links nowhere on screen; the schema names the page by its real path.
  const schemaCrumbs = crumbs.map((crumb, index) =>
    index === crumbs.length - 1 ? { ...crumb, href: blogPost.path } : crumb,
  );
  const { faq } = prepareBlogPostHtml(blogPost.htmlBody);

  return (
    <>
      <BreadcrumbSchema breadcrumbs={schemaCrumbs} />
      <FaqSchema faq={faq.length > 0 ? { headline: 'FAQ', items: faq } : null} />
      <WebPageSchema
        description={blogPost.seo.metaDescription || blogPost.plainTextSummary}
        name={blogPost.name}
        path={blogPost.path}
        type="WebPage"
      />
      <BlogPostingSchema
        author={blogPost.author}
        blogPath={blog.path}
        description={blogPost.seo.metaDescription || blogPost.plainTextSummary}
        image={blogPost.thumbnailImage ? { url: blogPost.thumbnailImage.url } : null}
        name={blogPost.name}
        path={blogPost.path}
        publishedAt={blogPost.publishedDate.utc}
        tags={blogPost.tags}
      />
    </>
  );
}
