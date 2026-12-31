'use client';

import { useState, useTransition } from 'react';

import { type CategorySeo, type SeoCategory } from '~/lib/cabinet-admin/category-seo-shape';
import { type SeoBlock } from '~/lib/category/category-seo';

import { saveCategorySeoAction } from '../actions';

import { Field } from './faq-editor';
import { showSaveResult } from './save-toast';

const BLOCK_TYPES: Array<SeoBlock['type']> = ['p', 'h3', 'ul'];
const BLOCK_LABELS: Record<SeoBlock['type'], string> = {
  p: 'Paragraph',
  h3: 'Subheading',
  ul: 'Bullet list',
};

function blockText(block: SeoBlock): string {
  return block.type === 'ul' ? block.items.join('\n') : block.text;
}

function withText(block: SeoBlock, text: string): SeoBlock {
  return block.type === 'ul' ? { type: 'ul', items: text.split('\n') } : { ...block, text };
}

function withType(block: SeoBlock, type: SeoBlock['type']): SeoBlock {
  const text = blockText(block);

  return type === 'ul' ? { type: 'ul', items: text.split('\n') } : { type, text };
}

// The "About <category>" copy at the foot of a category page: keyword h1, headline, then blocks
// (paragraphs, subheadings, bullet lists) in order. One category at a time, picked from the list.
export function CategorySeoEditor({
  categories,
  selectedId,
  initial,
}: {
  categories: SeoCategory[];
  selectedId: number | null;
  initial: CategorySeo | null;
}) {
  const [data, setData] = useState<CategorySeo>(initial ?? { h1: '', headline: '', blocks: [] });
  const [pending, startTransition] = useTransition();
  const selected = categories.find((c) => c.id === selectedId);

  const setBlock = (i: number, next: SeoBlock) =>
    setData((d) => ({ ...d, blocks: d.blocks.map((b, idx) => (idx === i ? next : b)) }));
  const move = (i: number, dir: -1 | 1) =>
    setData((d) => {
      const blocks = [...d.blocks];
      const j = i + dir;
      const here = blocks[i];
      const there = blocks[j];

      if (here == null || there == null) return d;

      blocks[i] = there;
      blocks[j] = here;

      return { ...d, blocks };
    });
  const remove = (i: number) =>
    setData((d) => ({ ...d, blocks: d.blocks.filter((_, idx) => idx !== i) }));
  const add = (type: SeoBlock['type']) =>
    setData((d) => ({
      ...d,
      blocks: [...d.blocks, type === 'ul' ? { type, items: [] } : { type, text: '' }],
    }));

  const save = () => {
    if (selectedId == null) return;

    startTransition(async () => {
      const res = await saveCategorySeoAction(selectedId, data);

      showSaveResult(res);
    });
  };

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">Category SEO copy</h1>
      <p className="mb-5 max-w-2xl text-sm text-gray-500">
        The &ldquo;About &hellip;&rdquo; section at the foot of each category page, and the
        page&apos;s keyword heading. Pick a category, edit, save. The page updates within a minute.
      </p>

      <label className="mb-6 block max-w-xl">
        <span className="mb-1 block text-xs font-medium text-gray-600">Category</span>
        <select
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          // Plain navigation: cabinet-admin sits outside the locale provider the site router needs.
          onChange={(e) =>
            window.location.assign(`/cabinet-admin?tab=category-seo&id=${e.target.value}`)
          }
          value={selectedId ?? ''}
        >
          <option value="">Choose a category…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {`${'— '.repeat(Math.max(0, c.depth - 1))}${c.name}  (${c.path})`}
            </option>
          ))}
        </select>
      </label>

      {selected != null && initial != null && (
        <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <Field
            label="Page heading (h1). Blank = the BigCommerce category name."
            onChange={(v) => setData((d) => ({ ...d, h1: v }))}
            value={data.h1}
          />
          <Field
            label="Section headline (under the “About …” kicker)"
            onChange={(v) => setData((d) => ({ ...d, headline: v }))}
            value={data.headline}
          />

          <div className="space-y-3">
            {data.blocks.map((block, i) => (
              <div className="rounded-xl border border-gray-200 p-3" key={i}>
                <div className="mb-2 flex items-center gap-2">
                  <select
                    className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs"
                    onChange={(e) => {
                      const type = e.target.value;

                      if (type === 'p' || type === 'h3' || type === 'ul') {
                        setBlock(i, withType(block, type));
                      }
                    }}
                    value={block.type}
                  >
                    {BLOCK_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {BLOCK_LABELS[type]}
                      </option>
                    ))}
                  </select>
                  <span className="flex-1" />
                  <button
                    className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    type="button"
                  >
                    Up
                  </button>
                  <button
                    className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    disabled={i === data.blocks.length - 1}
                    onClick={() => move(i, 1)}
                    type="button"
                  >
                    Down
                  </button>
                  <button
                    className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                    onClick={() => remove(i)}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
                <textarea
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                  onChange={(e) => setBlock(i, withText(block, e.target.value))}
                  placeholder={block.type === 'ul' ? 'One bullet per line' : ''}
                  rows={block.type === 'h3' ? 1 : 4}
                  value={blockText(block)}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {BLOCK_TYPES.map((type) => (
              <button
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
                key={type}
                onClick={() => add(type)}
                type="button"
              >
                + {BLOCK_LABELS[type]}
              </button>
            ))}
            <span className="flex-1" />
            <button
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
              disabled={pending}
              onClick={save}
              type="button"
            >
              {pending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
