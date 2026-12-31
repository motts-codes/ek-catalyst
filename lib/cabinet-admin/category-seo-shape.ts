import 'server-only';

import { parseCategoryFaq } from '~/lib/category/category-faq';
import { parseSeoContent, type SeoBlock, type SeoContent } from '~/lib/category/category-seo';

import { CABINETS_PARENT_CATEGORY_ID } from './collection-shape-const';
import { listCategoryTree, listMetafields, upsertMetafield } from './metafields-api';

// The "About <category>" copy at the foot of every category page (the `seo.content` metafield,
// { headline, blocks }) and the page's FAQ (`faq.list`, { headline, items }), owned by the SEO
// team. Seeded from their sheet by scripts; edited here so they no longer need a developer for a
// wording change. (The page h1 / kicker is edited in
// Makeswift's Category / Hero, not here.)

export interface SeoCategory {
  id: number;
  name: string;
  path: string;
  depth: number;
  /** A cabinet collection (child of the Cabinets parent): its FAQ is per program, in Collections. */
  isCabinetCollection: boolean;
}

export interface CategoryFaqItem {
  q: string;
  a: string;
}

export interface CategorySeo {
  headline: string;
  blocks: SeoBlock[];
  faq: { headline: string; items: CategoryFaqItem[] };
}

// Every category in the storefront's tree (the one holding the Cabinets parent), ordered by URL so
// subcategories sit under their parent.
export async function listSeoCategories(): Promise<SeoCategory[]> {
  const rows = await listCategoryTree(CABINETS_PARENT_CATEGORY_ID);

  return rows
    .map((row) => ({
      id: row.category_id,
      name: row.name,
      path: row.url?.path ?? '',
      depth: (row.url?.path ?? '').split('/').filter(Boolean).length,
      isCabinetCollection: row.parent_id === CABINETS_PARENT_CATEGORY_ID,
    }))
    .filter((row) => row.path !== '')
    .sort((a, b) => a.path.localeCompare(b.path));
}

export async function readCategorySeo(categoryId: number): Promise<CategorySeo> {
  const mfs = await listMetafields('categories', categoryId);
  const edgesOf = (namespace: string) =>
    mfs
      .filter((m) => m.namespace === namespace)
      .map((m) => ({ node: { key: m.key, value: m.value } }));
  const content: SeoContent | null = parseSeoContent(edgesOf('seo'));
  const faq = parseCategoryFaq(edgesOf('faq'));

  return {
    headline: content?.headline ?? '',
    blocks: content?.blocks ?? [],
    faq: { headline: faq?.headline ?? '', items: faq?.items ?? [] },
  };
}

// Drops empty blocks, empty bullet items and empty questions; an empty section clears its
// metafield so the page hides that band.
export function cleanCategorySeo(data: CategorySeo): CategorySeo {
  const blocks = data.blocks
    .map((block): SeoBlock | null => {
      if (block.type === 'ul') {
        const items = block.items.map((item) => item.trim()).filter((item) => item !== '');

        return items.length > 0 ? { type: 'ul', items } : null;
      }

      const text = block.text.trim();

      return text !== '' ? { type: block.type, text } : null;
    })
    .filter((block): block is SeoBlock => block !== null);
  const faqItems = data.faq.items
    .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
    .filter((item) => item.q !== '' || item.a !== '');

  return {
    headline: data.headline.trim(),
    blocks,
    faq: { headline: data.faq.headline.trim(), items: faqItems },
  };
}

export async function writeCategorySeo(categoryId: number, data: CategorySeo): Promise<void> {
  const clean = cleanCategorySeo(data);

  await upsertMetafield(
    'categories',
    categoryId,
    'seo',
    'content',
    clean.blocks.length > 0
      ? JSON.stringify({ headline: clean.headline, blocks: clean.blocks })
      : '',
  );
  await upsertMetafield(
    'categories',
    categoryId,
    'faq',
    'list',
    clean.faq.items.length > 0 ? JSON.stringify(clean.faq) : '',
  );
}
