'use client';

import { useState, useTransition } from 'react';

import {
  type CategorySeo,
  type ProgramSeo,
  type SeoCategory,
} from '~/lib/cabinet-admin/category-seo-shape';
import { type SeoBlock } from '~/lib/category/category-seo';

import { saveCategorySeoAction } from '../actions';

import { FaqEditor, Field, Group } from './faq-editor';
import { showSaveResult } from './save-toast';

const BLOCK_TYPES: Array<SeoBlock['type']> = ['p', 'h3', 'ul'];
const PROGRAMS = ['assembled', 'rta'] as const;
const PROGRAM_LABEL = { assembled: 'Assembled', rta: 'RTA' } as const;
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

// The "About <category>" copy at the foot of one category page: headline, then blocks
// (paragraphs, subheadings, bullet lists) in order, plus the page's FAQ. The page h1 lives in
// Makeswift, not here. Cabinet collections get, per program, the page title, meta description
// and FAQ of their Assembled and RTA URLs instead of the single FAQ.
export function CategorySeoEditor({
  category,
  initial,
}: {
  category: SeoCategory;
  initial: CategorySeo;
}) {
  const [data, setData] = useState<CategorySeo>(initial);
  const [pending, startTransition] = useTransition();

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
    startTransition(async () => {
      const res = await saveCategorySeoAction(category.id, data);

      showSaveResult(res);
    });
  };

  return (
    <div>
      <a
        className="mb-3 inline-block text-sm text-gray-500 hover:text-gray-900"
        href="/cabinet-admin?tab=category-seo"
      >
        &larr; All categories
      </a>
      <h1 className="mb-1 text-2xl font-semibold">{category.name}</h1>
      <p className="mb-5 max-w-2xl text-sm text-gray-500">
        {category.path} &middot; the &ldquo;About &hellip;&rdquo; section at the foot of the page.
        The page updates within a minute of saving.
      </p>

      <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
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
        </div>

        {data.programs ? (
          PROGRAMS.map((prog) => {
            const side = data.programs?.[prog];

            if (!side) return null;

            const setSide = (patch: Partial<ProgramSeo>) =>
              setData((d) =>
                d.programs
                  ? { ...d, programs: { ...d.programs, [prog]: { ...d.programs[prog], ...patch } } }
                  : d,
              );

            return (
              <Group key={prog} title={`${PROGRAM_LABEL[prog]} page: title, description, FAQ`}>
                <p className="text-xs text-neutral-500">
                  /cabinets/{prog}-cabinets/{category.path.split('/').filter(Boolean).pop()}. Leave
                  the title empty to use the category&apos;s title with &ldquo;
                  {PROGRAM_LABEL[prog]}&rdquo; in front; leave the description empty to use the
                  category&apos;s. The site adds &ldquo;- Express Kitchens&rdquo; after every title.
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field
                    label={`Page title (${side.title.length}/60)`}
                    onChange={(v) => setSide({ title: v })}
                    value={side.title}
                  />
                  <Field
                    label={`Meta description (${side.description.length}/160)`}
                    onChange={(v) => setSide({ description: v })}
                    value={side.description}
                  />
                </div>
                <FaqEditor onChange={(next) => setSide({ faq: next })} value={side.faq} />
              </Group>
            );
          })
        ) : (
          <Group title="FAQ (the accordion above the “About …” section)">
            <FaqEditor
              onChange={(next) => setData((d) => ({ ...d, faq: next }))}
              value={data.faq}
            />
          </Group>
        )}

        <div className="flex items-center justify-end">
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
    </div>
  );
}
