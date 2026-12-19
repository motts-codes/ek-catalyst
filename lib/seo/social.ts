import type { Metadata } from 'next';

import { BRAND_NAME } from '~/lib/brand';

// The share image for pages that have no picture of their own (home, policies, forms...). A
// 1200x630 crop of the home hero kitchen, the size Facebook, WhatsApp and LinkedIn render best.
export const DEFAULT_SHARE_IMAGE = {
  url: '/images/og-default.jpg',
  width: 1200,
  height: 630,
  alt: 'A white shaker kitchen with a stone island by Express Kitchens',
};

interface ShareImage {
  url: string;
  alt?: string | null;
  width?: number;
  height?: number;
}

interface SocialOptions {
  /** The page's own path ("/financing", product.path). Resolved against the layout's metadataBase. */
  path: string;
  /** The page's own picture (product photo, blog thumbnail); the house image otherwise. */
  image?: ShareImage | null;
  type?: 'website' | 'article';
}

// The path as the canonical URL spells it: same trailing-slash rule as lib/seo/canonical.ts, so
// a code page's canonical and og:url match the BigCommerce pages' ones.
export function canonicalPath(path: string): string {
  const trailingSlash = process.env.TRAILING_SLASH !== 'false';
  let pathname = path.startsWith('/') ? path : `/${path}`;

  if (trailingSlash && !pathname.endsWith('/')) {
    pathname += '/';
  } else if (!trailingSlash && pathname.endsWith('/') && pathname !== '/') {
    pathname = pathname.slice(0, -1);
  }

  return pathname;
}

// Open Graph + Twitter card for a page. og:title and og:description are deliberately not set
// here: Next fills them from the page's resolved <title> and description, so the layout's
// " - Express Kitchens" template is kept and nothing is written twice. Relative URLs (og:url,
// the image) are made absolute by the layout's metadataBase: the preview host on previews, the
// channel URL in production.
export function socialMeta({
  path,
  image,
  type = 'website',
}: SocialOptions): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      type,
      siteName: BRAND_NAME,
      locale: 'en_US',
      url: canonicalPath(path),
      images: [image ? { ...image, alt: image.alt ?? undefined } : DEFAULT_SHARE_IMAGE],
    },
    twitter: { card: 'summary_large_image' },
  };
}

// Metadata for a code page: its own title / description plus a canonical URL and share tags.
// The static pages that read their copy from lib/seo/page-meta.ts get the same through pageMeta().
export function codePageMeta(path: string, meta: Metadata): Metadata {
  return {
    ...meta,
    // Authored titles are final (SEO sheet, 19 Dec 2026): no " - Express Kitchens" template.
    ...(typeof meta.title === 'string' && { title: { absolute: meta.title } }),
    alternates: { canonical: canonicalPath(path) },
    ...socialMeta({ path }),
  };
}
