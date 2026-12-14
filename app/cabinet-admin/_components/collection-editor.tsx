'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';

import { type CabinetAttributes } from '~/lib/cabinet-admin/attributes-shape';
import {
  type AssemblyVideo,
  type CollectionMetafields,
} from '~/lib/cabinet-admin/collection-shape';
import { emptyFinishEntry, type FinishEntry } from '~/lib/cabinet-admin/finish-entry';

import { saveCollectionAction } from '../actions';

import { FaqEditor, Field, Group } from './faq-editor';
import { validatePrice, validateProductId, validateUrl } from './validators';

const PROGRAM_LABEL = { assembled: 'Assembled', rta: 'RTA' } as const;

/** The collection's live 10×10 for one program, as the cards show it (lib/estimator/live-prices.ts). */
interface LiveFromPrice {
  price: string;
  strikePrice?: string;
  emiText: string;
  live: boolean;
}

interface CollectionData {
  id: number;
  name: string;
  metafields: CollectionMetafields;
  /** Summed live from the catalog; shown read-only in place of the old typed-in pricing. */
  livePricing?: Partial<Record<'assembled' | 'rta', LiveFromPrice>>;
}

export function CollectionEditor({
  collection,
  attributes,
}: {
  collection: CollectionData;
  attributes: CabinetAttributes;
}) {
  const [data, setData] = useState<CollectionMetafields>(collection.metafields);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const save = () => {
    setStatus(null);
    startTransition(async () => {
      const res = await saveCollectionAction(collection.id, data);

      setStatus({ ok: res.ok, msg: res.ok ? 'Saved.' : (res.error ?? 'Save failed.') });
    });
  };

  // Save is blocked when any critical field is malformed. Derived from the STATE object so fields in
  // sub-components can't slip past (empty is always allowed — see validators).
  const hasErrors =
    validateUrl(data.doorImage) != null ||
    validateUrl(data.kitchenImage) != null ||
    validateProductId(data.sample.product_id) != null ||
    validatePrice(data.sample.price) != null ||
    validateUrl(data.specSheets.assembled) != null ||
    validateUrl(data.specSheets.rta) != null ||
    validateUrl(data.shopNowUrl.assembled) != null ||
    validateUrl(data.shopNowUrl.rta) != null ||
    data.images.some((u) => validateUrl(u) != null) ||
    Object.values(data.finishes).some(
      (f) => validateUrl(f.door_image) != null || validateUrl(f.kitchen_image) != null,
    ) ||
    [...data.assembly.rta, ...data.assembly.assembled].some((v) => validateUrl(v.url) != null);

  // Prism prices each finish; the Euro lines only photograph each colour. The per-finish pricing
  // rows show only where a finish is already priced, so a photo-only collection can't be switched
  // to one-finish-at-a-time (which filters its grid by a field its products don't have) by typing
  // a price here.
  const pricedByFinish = Object.values(data.finishes).some((f) =>
    (['assembled', 'rta'] as const).some((p) => f[p].price.trim() !== ''),
  );

  return (
    <div>
      <Link
        className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
        href="/cabinet-admin?tab=collections"
      >
        ← Back to collections
      </Link>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900">
          {collection.name}{' '}
          <span className="font-normal text-gray-400">(category {collection.id})</span>
        </h2>

        <Group title="Status">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              checked={data.merch.active}
              className="mt-0.5 h-4 w-4 accent-[#d90716]"
              onChange={(e) =>
                setData((d) => ({ ...d, merch: { ...d.merch, active: e.target.checked } }))
              }
              type="checkbox"
            />
            <span>
              <span className="block text-sm font-medium text-gray-900">
                Active: shown on the website
              </span>
              <span className="block text-xs text-gray-500">
                Untick to hide this collection from the Assembled and RTA listings, the Cabinets
                overview, and every other place collections are listed (home, Pro, samples,
                estimator). Its own page stays reachable by URL. Takes effect after Save.
              </span>
            </span>
          </label>
          {!data.merch.active && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              This collection is inactive and hidden from shoppers.
            </p>
          )}
        </Group>

        <Group title="10×10 Kitchen Pricing">
          <p className="mb-3 text-xs text-gray-600">
            Summed live from the 13 cabinets&apos; catalog prices (regular and sale), refreshed
            hourly. Nothing to type here: change a cabinet price in BigCommerce, or use Recalculate
            now on the{' '}
            <Link className="underline" href="/cabinet-admin?tab=estimator">
              10×10 prices tab
            </Link>
            .
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {(['assembled', 'rta'] as const).map((prog) => {
              const live = collection.livePricing?.[prog];

              return (
                <div
                  className={`rounded-lg border p-4 ${
                    prog === 'assembled'
                      ? 'border-green-100 bg-green-50'
                      : 'border-red-100 bg-red-50'
                  }`}
                  key={prog}
                >
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {PROGRAM_LABEL[prog]}
                  </p>
                  {live ? (
                    <dl className="space-y-1 text-sm">
                      <div className="flex justify-between gap-4">
                        <dt className="text-gray-500">From</dt>
                        <dd className="font-semibold">${live.price}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-gray-500">Strike price</dt>
                        <dd>{live.strikePrice ? `$${live.strikePrice}` : '—'}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-gray-500">Financing</dt>
                        <dd>{live.emiText}</dd>
                      </div>
                      {!live.live && (
                        <p className="pt-1 text-xs text-amber-800">
                          Workbook figure: the catalog has no priced set for this program yet.
                        </p>
                      )}
                    </dl>
                  ) : (
                    <p className="text-sm text-gray-600">
                      Not sold in this program (no 13-cabinet set in the catalog).
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Group>

        {/* Per-finish pricing (multi-finish collections such as Prism): one row per finish, both
            programs. The storefront uses a finish's price when the visitor picks that finish and
            falls back to the 10×10 price above. Finishes themselves come from the import. */}
        {pricedByFinish && (
          <Group title="Pricing by finish">
            <div className="space-y-3">
              {Object.entries(data.finishes).map(([name, entry]) => (
                <div className="rounded-lg border border-gray-200 p-3" key={name}>
                  <p className="mb-2 text-sm font-semibold">{name}</p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {(['assembled', 'rta'] as const).map((prog) => (
                      <div className="grid grid-cols-3 gap-2" key={prog}>
                        <Field
                          error={validatePrice(entry[prog].price)}
                          label={`${prog} price`}
                          onChange={(v) =>
                            setData((d) => set(d, ['finishes', name, prog, 'price'], v))
                          }
                          value={entry[prog].price}
                        />
                        <Field
                          error={validatePrice(entry[prog].strike_price)}
                          label="Strike"
                          onChange={(v) =>
                            setData((d) => set(d, ['finishes', name, prog, 'strike_price'], v))
                          }
                          value={entry[prog].strike_price}
                        />
                        <Field
                          label="EMI text"
                          onChange={(v) =>
                            setData((d) => set(d, ['finishes', name, prog, 'emi_text'], v))
                          }
                          value={entry[prog].emi_text}
                        />
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    {entry.images.length} door photo{entry.images.length === 1 ? '' : 's'} (from the
                    import)
                  </p>
                </div>
              ))}
            </div>
          </Group>
        )}

        <Group title="Specification">
          <Select
            emptyLabel="Select a product line…"
            label="Product Line"
            onChange={(v) => setData((d) => ({ ...d, spec: { ...d.spec, productLineId: v } }))}
            options={attributes.productLines}
            value={data.spec.productLineId}
          />
          <Select
            emptyLabel="Select a construction…"
            label="Construction"
            onChange={(v) => setData((d) => ({ ...d, spec: { ...d.spec, constructionId: v } }))}
            options={attributes.constructions}
            value={data.spec.constructionId}
          />
          {attributes.productLines.length === 0 && attributes.constructions.length === 0 && (
            <p className="text-xs text-gray-400">
              Add options in the Attributes tab to populate these dropdowns.
            </p>
          )}
          {/* Door style is its own dimension (the storefront shows it as a chip beside Construction
              and Product Line); free text, imported from the live site's collection tag. */}
          <Field
            label="Door style"
            onChange={(v) => setData((d) => set(d, ['merch', 'door_style'], v))}
            placeholder="Shaker Full Overlay"
            value={data.merch.door_style}
          />
        </Group>

        <Group title="Colors / Finishes">
          <ColorPicker
            colors={attributes.colors}
            defaultColorId={data.spec.defaultColorId}
            onChange={(spec) => setData((d) => ({ ...d, spec: { ...d.spec, ...spec } }))}
            selectedIds={data.spec.colorIds}
          />
        </Group>

        {data.spec.colorIds.length > 1 && (
          <Group title="Photos by color">
            <p className="text-xs text-gray-500">
              One kitchen photo (and, if you have one, a door photo) per color. When a shopper picks
              that color on the collection page, its kitchen photo leads the gallery; colors without
              one show the collection&rsquo;s own photos below. Paste an image URL or a path on this
              site such as /images/cabinets/kitchens/euro-max-manhattan-hg/black-high-gloss.webp.
            </p>
            <FinishPhotosEditor
              colors={attributes.colors}
              finishes={data.finishes}
              onChange={(finishes) => setData((d) => ({ ...d, finishes }))}
              selectedIds={data.spec.colorIds}
            />
          </Group>
        )}

        <Group title="Photos">
          <p className="text-xs text-gray-500">
            The door sample is shown contained (never cropped) in the gallery, on the listing card
            and as the swatch fallback; the kitchen photo leads the gallery for homeowners.
          </p>
          <Field
            error={validateUrl(data.doorImage)}
            label="Door sample photo URL"
            onChange={(v) => setData((d) => ({ ...d, doorImage: v }))}
            value={data.doorImage}
          />
          <Field
            error={validateUrl(data.kitchenImage)}
            label="Kitchen photo URL"
            onChange={(v) => setData((d) => ({ ...d, kitchenImage: v }))}
            value={data.kitchenImage}
          />
        </Group>

        <Group title="Gallery Images">
          <p className="text-xs text-gray-500">
            Up to 5 image URLs for the rest of the gallery (spec sheets, details). Shown fitted, not
            cropped.
          </p>
          {data.images.map((url, i) => (
            <Field
              error={validateUrl(url)}
              key={i}
              label={i === 0 ? 'Main image URL' : `Image ${i + 1} URL`}
              onChange={(v) =>
                setData((d) => ({ ...d, images: d.images.map((u, idx) => (idx === i ? v : u)) }))
              }
              value={url}
            />
          ))}
        </Group>

        <Group title="Content">
          <Textarea
            label="Overview (HTML)"
            onChange={(v) => setData((d) => ({ ...d, content: { ...d.content, overview: v } }))}
            rows={6}
            value={data.content.overview}
          />
          <Textarea
            label="Short description (HTML)"
            onChange={(v) =>
              setData((d) => ({ ...d, content: { ...d.content, short_description: v } }))
            }
            rows={3}
            value={data.content.short_description}
          />
          {(['assembled', 'rta'] as const).map((prog) => (
            <Textarea
              key={prog}
              label={`Specifications: ${prog === 'assembled' ? 'Assembled' : 'RTA'} (HTML)`}
              onChange={(v) =>
                setData((d) => ({
                  ...d,
                  content: {
                    ...d.content,
                    specifications: { ...d.content.specifications, [prog]: v },
                  },
                }))
              }
              rows={5}
              value={data.content.specifications[prog]}
            />
          ))}
          {(['assembled', 'rta'] as const).map((prog) => (
            <Textarea
              key={`how-built-${prog}`}
              label={`How it's built: ${prog === 'assembled' ? 'Assembled' : 'RTA'} (one row per line as "Feature: what it means for you". Leave empty to derive from the specifications)`}
              onChange={(v) =>
                setData((d) => ({
                  ...d,
                  content: { ...d.content, howBuilt: { ...d.content.howBuilt, [prog]: v } },
                }))
              }
              rows={5}
              value={data.content.howBuilt[prog]}
            />
          ))}
          <Textarea
            label="Disclaimer (HTML), the small print shown at the bottom"
            onChange={(v) => setData((d) => ({ ...d, content: { ...d.content, disclaimer: v } }))}
            rows={3}
            value={data.content.disclaimer}
          />
        </Group>

        {(['assembled', 'rta'] as const).map((prog) => (
          <Group
            key={prog}
            title={`Assembly Instructions: ${prog === 'assembled' ? 'Assembled' : 'RTA'}`}
          >
            <AssemblyEditor
              onChange={(videos) =>
                setData((d) => ({ ...d, assembly: { ...d.assembly, [prog]: videos } }))
              }
              videos={data.assembly[prog]}
            />
          </Group>
        ))}

        <Group title="SEO: page title and meta description, per program">
          <p className="text-xs text-neutral-500">
            Each collection has two pages, /cabinets/assembled-cabinets/… and
            /cabinets/rta-cabinets/…. Leave a title empty to use the category's title with
            &ldquo;Assembled&rdquo; or &ldquo;RTA&rdquo; in front; leave a description empty to use
            the category's. The site adds &ldquo;- Express Kitchens&rdquo; after every title.
          </p>
          {(['assembled', 'rta'] as const).map((prog) => (
            <div className="grid gap-3 md:grid-cols-2" key={prog}>
              <Field
                label={`${PROGRAM_LABEL[prog]} title (${data.seo.title[prog].length}/60)`}
                onChange={(v) => setData((d) => set(d, ['seo', 'title', prog], v))}
                value={data.seo.title[prog]}
              />
              <Field
                label={`${PROGRAM_LABEL[prog]} description (${data.seo.description[prog].length}/160)`}
                onChange={(v) => setData((d) => set(d, ['seo', 'description', prog], v))}
                value={data.seo.description[prog]}
              />
            </div>
          ))}
        </Group>

        <Group title="Shop-now URLs (reference)">
          <Field
            error={validateUrl(data.shopNowUrl.assembled)}
            label="Assembled"
            onChange={(v) =>
              setData((d) => ({ ...d, shopNowUrl: { ...d.shopNowUrl, assembled: v } }))
            }
            value={data.shopNowUrl.assembled}
          />
          <Field
            error={validateUrl(data.shopNowUrl.rta)}
            label="RTA"
            onChange={(v) => setData((d) => ({ ...d, shopNowUrl: { ...d.shopNowUrl, rta: v } }))}
            value={data.shopNowUrl.rta}
          />
        </Group>

        <Group title="Delivery">
          <Field
            label="Assembled"
            onChange={(v) => setData((d) => set(d, ['delivery', 'assembled'], v))}
            value={data.delivery.assembled}
          />
          <Field
            label="RTA"
            onChange={(v) => setData((d) => set(d, ['delivery', 'rta'], v))}
            value={data.delivery.rta}
          />
        </Group>

        <Group title="Spec Sheet URLs">
          <Field
            error={validateUrl(data.specSheets.assembled)}
            label="Assembled"
            onChange={(v) => setData((d) => set(d, ['specSheets', 'assembled'], v))}
            value={data.specSheets.assembled}
          />
          <Field
            error={validateUrl(data.specSheets.rta)}
            label="RTA"
            onChange={(v) => setData((d) => set(d, ['specSheets', 'rta'], v))}
            value={data.specSheets.rta}
          />
        </Group>

        <Group title="Order Sample">
          <Field
            error={validateProductId(data.sample.product_id)}
            label="Sample product ID"
            onChange={(v) => setData((d) => set(d, ['sample', 'product_id'], v))}
            value={data.sample.product_id}
          />
          <Field
            error={validatePrice(data.sample.price)}
            label="Sample price"
            onChange={(v) => setData((d) => set(d, ['sample', 'price'], v))}
            value={data.sample.price}
          />
          {/* Where "Order sample" goes (collection page + listing cards): a path on this store or a URL. */}
          <Field
            label="Sample link (path or URL)"
            onChange={(v) => setData((d) => set(d, ['sample', 'url'], v))}
            placeholder="/avon-quarter-cut-door-sample-assembled/"
            value={data.sample.url}
          />
        </Group>

        {/* FAQ — one editor per program (RTA and Assembled have different questions). */}
        {(['assembled', 'rta'] as const).map((prog) => (
          <Group key={prog} title={`FAQ: ${prog === 'assembled' ? 'Assembled' : 'RTA'}`}>
            <FaqEditor
              onChange={(next) => setData((d) => ({ ...d, faq: { ...d.faq, [prog]: next } }))}
              value={data.faq[prog]}
            />
          </Group>
        ))}

        <div className="mt-6 flex items-center gap-3">
          <button
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
            disabled={pending || hasErrors}
            onClick={save}
            type="button"
          >
            {pending ? 'Saving…' : 'Save changes'}
          </button>
          {hasErrors && (
            <span className="text-sm text-red-600">Fix the highlighted fields to save.</span>
          )}
          {status && !hasErrors && (
            <span className={status.ok ? 'text-sm text-green-600' : 'text-sm text-red-600'}>
              {status.msg}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

function set<T>(obj: T, path: string[], value: string): T {
  const record = obj as Record<string, unknown>;
  const head = path[0];

  if (head === undefined) return obj;
  if (path.length === 1) return { ...record, [head]: value } as T;

  return { ...record, [head]: set(record[head], path.slice(1), value) } as T;
}

// Multi-line text input for rich-text HTML fields (Overview / Specifications / Disclaimer).
function Textarea({
  label,
  value,
  onChange,
  rows,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-600">{label}</span>
      <textarea
        className="w-full rounded-lg border border-gray-300 px-3 py-1.5 font-mono text-xs focus:border-gray-900 focus:outline-none"
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        value={value}
      />
    </label>
  );
}

// Single-select dropdown fed by an attribute master-list ({id, name}).
function Select({
  label,
  value,
  options,
  onChange,
  emptyLabel,
}: {
  label: string;
  value: string;
  options: Array<{ id: string; name: string }>;
  onChange: (v: string) => void;
  emptyLabel: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-600">{label}</span>
      <select
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-gray-900 focus:outline-none"
        onChange={(e) => onChange(e.target.value)}
        value={value}
      >
        <option value="">{emptyLabel}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
}

// Multi-select of colors from the master palette, with one marked as the default (lead) finish.
function ColorPicker({
  colors,
  selectedIds,
  defaultColorId,
  onChange,
}: {
  colors: Array<{ id: string; name: string; hex: string; image: string }>;
  selectedIds: string[];
  defaultColorId: string;
  onChange: (spec: { colorIds: string[]; defaultColorId: string }) => void;
}) {
  if (colors.length === 0) {
    return (
      <p className="text-xs text-gray-400">Add colors in the Attributes tab to pick finishes.</p>
    );
  }

  const toggle = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id];
    // Keep default valid: clear it if it was just removed; adopt the first if none set.
    const def = next.includes(defaultColorId) ? defaultColorId : (next[0] ?? '');

    onChange({ colorIds: next, defaultColorId: def });
  };

  const setDefault = (id: string) => {
    const next = selectedIds.includes(id) ? selectedIds : [...selectedIds, id];

    onChange({ colorIds: next, defaultColorId: id });
  };

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        {colors.map((c) => {
          const selected = selectedIds.includes(c.id);
          const isDefault = defaultColorId === c.id;

          return (
            <div
              className={`flex items-center gap-3 rounded-lg border p-2 ${
                selected ? 'border-gray-900' : 'border-gray-200'
              }`}
              key={c.id}
            >
              <label className="flex flex-1 items-center gap-2">
                <input checked={selected} onChange={() => toggle(c.id)} type="checkbox" />
                <span
                  aria-hidden
                  className="inline-block size-5 rounded-full border border-gray-200 bg-cover bg-center"
                  style={{
                    backgroundColor: c.hex || undefined,
                    backgroundImage: c.image ? `url(${c.image})` : undefined,
                  }}
                />
                <span className="text-sm">{c.name}</span>
              </label>
              {selected &&
                (isDefault ? (
                  <span className="rounded bg-gray-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">
                    Default
                  </span>
                ) : (
                  <button
                    className="text-[10px] text-gray-500 hover:text-gray-900 hover:underline"
                    onClick={() => setDefault(c.id)}
                    type="button"
                  >
                    Set default
                  </button>
                ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// The named photo slots of each selected color (finishes.by_finish[name].kitchen_image /
// door_image). Rows follow the color picker's selection; an entry is created on first edit and
// dropped again on save when everything in it is empty (collection-shape.ts).
function FinishPhotosEditor({
  colors,
  selectedIds,
  finishes,
  onChange,
}: {
  colors: Array<{ id: string; name: string; hex: string; image: string }>;
  selectedIds: string[];
  finishes: Record<string, FinishEntry>;
  onChange: (next: Record<string, FinishEntry>) => void;
}) {
  const selected = selectedIds
    .map((id) => colors.find((c) => c.id === id))
    .filter((c): c is (typeof colors)[number] => c != null);
  const patch = (name: string, p: Partial<Pick<FinishEntry, 'door_image' | 'kitchen_image'>>) =>
    onChange({ ...finishes, [name]: { ...(finishes[name] ?? emptyFinishEntry()), ...p } });

  return (
    <div className="space-y-2">
      {selected.map((c) => {
        const entry = finishes[c.name];
        const kitchen = entry?.kitchen_image ?? '';

        return (
          <div className="rounded-lg border border-gray-200 p-3" key={c.id}>
            <div className="mb-2 flex items-center gap-3">
              {kitchen.trim() !== '' && validateUrl(kitchen) == null ? (
                // Decorative: a thumbnail of the URL typed beside it.
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="" className="h-12 w-16 shrink-0 rounded object-cover" src={kitchen} />
              ) : (
                <span
                  aria-hidden
                  className="h-12 w-16 shrink-0 rounded border border-gray-200 bg-cover bg-center"
                  style={{
                    backgroundColor: c.hex || undefined,
                    backgroundImage: c.image ? `url(${c.image})` : undefined,
                  }}
                />
              )}
              <p className="text-sm font-semibold">{c.name}</p>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <Field
                error={validateUrl(kitchen)}
                label="Kitchen photo URL"
                onChange={(v) => patch(c.name, { kitchen_image: v })}
                value={kitchen}
              />
              <Field
                error={validateUrl(entry?.door_image ?? '')}
                label="Door photo URL"
                onChange={(v) => patch(c.name, { door_image: v })}
                value={entry?.door_image ?? ''}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Repeatable assembly video rows (name + YouTube URL) — authored per collection.
function AssemblyEditor({
  videos,
  onChange,
}: {
  videos: AssemblyVideo[];
  onChange: (next: AssemblyVideo[]) => void;
}) {
  const patch = (i: number, p: Partial<AssemblyVideo>) =>
    onChange(videos.map((v, idx) => (idx === i ? { ...v, ...p } : v)));
  const remove = (i: number) => onChange(videos.filter((_, idx) => idx !== i));
  const add = () => onChange([...videos, { name: '', url: '' }]);

  return (
    <div className="space-y-3">
      {videos.length === 0 && <p className="text-sm text-gray-400">No videos yet.</p>}
      {videos.map((v, i) => (
        <div className="rounded-lg border border-gray-100 p-3" key={i}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Video {i + 1}
            </span>
            <button
              className="text-xs text-red-600 hover:underline"
              onClick={() => remove(i)}
              type="button"
            >
              Remove
            </button>
          </div>
          <Field label="Title" onChange={(val) => patch(i, { name: val })} value={v.name} />
          <div className="mt-2">
            <Field
              error={validateUrl(v.url)}
              label="YouTube URL"
              onChange={(val) => patch(i, { url: val })}
              value={v.url}
            />
          </div>
        </div>
      ))}
      <button
        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
        onClick={add}
        type="button"
      >
        + Add video
      </button>
    </div>
  );
}
