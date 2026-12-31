import 'server-only';

import { parseSeoContent, type SeoBlock, type SeoContent } from '~/lib/category/category-seo';

import { CABINETS_PARENT_CATEGORY_ID } from './collection-shape-const';
import { listCategoryTree, listMetafields, upsertMetafield } from './metafields-api';

// The "About <category>" copy at the foot of every category page: the `seo.content` metafield
// ({ headline, blocks }), owned by the SEO team. Seeded from their sheet by scripts; edited here so
// they no longer need a developer for a wording change. (The page h1 / kicker is edited in
// Makeswift's Category / Hero, not here.)

export interface SeoCategory {
  id: number;
  name: string;
  path: string;
  depth: number;
}

export interface CategorySeo {
  headline: string;
  blocks: SeoBlock[];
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
    }))
    .filter((row) => row.path !== '')
    .sort((a, b) => a.path.localeCompare(b.path));
}

export async function readCategorySeo(categoryId: number): Promise<CategorySeo> {
  const mfs = await listMetafields('categories', categoryId);
  const edges = mfs
    .filter((m) => m.namespace === 'seo')
    .map((m) => ({ node: { key: m.key, value: m.value } }));
  const content: SeoContent | null = parseSeoContent(edges);

  return {
    headline: content?.headline ?? '',
    blocks: content?.blocks ?? [],
  };
}

// Drops empty blocks and empty bullet items; an empty section clears the metafield so the page
// hides the band.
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

  return { headline: data.headline.trim(), blocks };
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
}
