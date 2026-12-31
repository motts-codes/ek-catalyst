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

export interface CategoryFaq {
  headline: string;
  items: CategoryFaqItem[];
}

// A cabinet collection's per-program page: title, meta description and FAQ for its Assembled and
// RTA URLs (seo.title_<program>, seo.description_<program>, faq.by_program).
export interface ProgramSeo {
  title: string;
  description: string;
  faq: CategoryFaq;
}

export interface CategorySeo {
  headline: string;
  blocks: SeoBlock[];
  faq: CategoryFaq;
  /** Only on cabinet collections. */
  programs?: { assembled: ProgramSeo; rta: ProgramSeo };
}

// Hidden per-program children (Avon > Assembled, …/assembled-pricing/) exist only so customer-group
// discount rules can target one program; they have no page (scripts/live/create-program-subcategories.py).
const isPricingOnly = (path: string) => path.endsWith('-pricing/');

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
    .filter((row) => row.path !== '' && !isPricingOnly(row.path))
    .sort((a, b) => a.path.localeCompare(b.path));
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const str = (value: unknown) => (typeof value === 'string' ? value : '');

function faqSide(value: unknown): CategoryFaq {
  if (!isRecord(value) || !Array.isArray(value.items)) return { headline: '', items: [] };

  return {
    headline: str(value.headline),
    items: value.items.filter(isRecord).map((item) => ({ q: str(item.q), a: str(item.a) })),
  };
}

function programSeo(
  mfs: Array<{ namespace: string; key: string; value: string }>,
  program: 'assembled' | 'rta',
): ProgramSeo {
  const raw = (namespace: string, key: string) =>
    mfs.find((m) => m.namespace === namespace && m.key === key)?.value ?? '';
  let byProgram: unknown;

  try {
    byProgram = JSON.parse(raw('faq', 'by_program') || 'null');
  } catch {
    byProgram = null;
  }

  return {
    title: raw('seo', `title_${program}`),
    description: raw('seo', `description_${program}`),
    faq: faqSide(isRecord(byProgram) ? byProgram[program] : undefined),
  };
}

export async function readCategorySeo(category: SeoCategory): Promise<CategorySeo> {
  const mfs = await listMetafields('categories', category.id);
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
    ...(category.isCabinetCollection && {
      programs: { assembled: programSeo(mfs, 'assembled'), rta: programSeo(mfs, 'rta') },
    }),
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
  const cleanFaq = (faq: CategoryFaq): CategoryFaq => ({
    headline: faq.headline.trim(),
    items: faq.items
      .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
      .filter((item) => item.q !== '' || item.a !== ''),
  });
  const cleanProgram = (side: ProgramSeo): ProgramSeo => ({
    title: side.title.trim(),
    description: side.description.trim(),
    faq: cleanFaq(side.faq),
  });

  return {
    headline: data.headline.trim(),
    blocks,
    faq: cleanFaq(data.faq),
    ...(data.programs && {
      programs: {
        assembled: cleanProgram(data.programs.assembled),
        rta: cleanProgram(data.programs.rta),
      },
    }),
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

  if (!clean.programs) return;

  // Cabinet collections: the per-program title / description (an empty value removes the field,
  // so the storefront falls back to the category's own copy) and the per-program FAQ.
  const { assembled, rta } = clean.programs;

  await upsertMetafield('categories', categoryId, 'seo', 'title_assembled', assembled.title);
  await upsertMetafield('categories', categoryId, 'seo', 'title_rta', rta.title);
  await upsertMetafield(
    'categories',
    categoryId,
    'seo',
    'description_assembled',
    assembled.description,
  );
  await upsertMetafield('categories', categoryId, 'seo', 'description_rta', rta.description);
  await upsertMetafield(
    'categories',
    categoryId,
    'faq',
    'by_program',
    JSON.stringify({ assembled: assembled.faq, rta: rta.faq }),
  );
}
