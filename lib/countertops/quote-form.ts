import { type Field } from '@/vibes/soul/form/dynamic-form/schema';
import { heroImageFor } from '~/lib/category/category-content';
import { ZIP_MESSAGE, ZIP_PATTERN } from '~/lib/forms/fields';

// Countertops are quoted, not carted (they're cut to the kitchen). These pieces are shared by the
// countertop category pages, the countertop PDPs and the /countertops content page so the quote
// path reads the same everywhere.

/** In-page anchor of the quote form on the quote page. */
export const QUOTE_ANCHOR = 'request-a-quote';

/** The one countertop quote page; cards, PDPs and category bands all send shoppers here. */
export const QUOTE_PAGE_HREF = '/countertops/get-a-quote';

// The quote page with the stone being quoted carried in the URL (the form names it and
// pre-selects its material).
export function quotePageHref(product?: string, material?: string): string {
  const params = new URLSearchParams();

  if (product) params.set('product', product);
  if (material) params.set('material', material);

  const query = params.toString();

  return query ? `${QUOTE_PAGE_HREF}?${query}` : QUOTE_PAGE_HREF;
}

export const COUNTERTOP_PHONE = { label: 'Call to order', href: 'tel:+18602471000' };

/** Shown after a quoted countertop's price when the product has no __price_unit custom field. */
export const COUNTERTOP_PRICE_UNIT = 'sq. ft.';

/** The quote form's material choices; cards and PDPs pre-select one from the product's category. */
export const COUNTERTOP_MATERIALS = [
  { label: 'Granite', value: 'granite' },
  { label: 'Quartz', value: 'quartz' },
  { label: 'Laminate', value: 'laminate' },
  { label: 'Prefabricated', value: 'prefab' },
  { label: 'Sample', value: 'sample' },
  { label: 'Not sure yet', value: 'unsure' },
] as const;

export type CountertopMaterial = (typeof COUNTERTOP_MATERIALS)[number]['value'];

export function asCountertopMaterial(value?: string | null): CountertopMaterial | undefined {
  const v = value?.trim().toLowerCase();

  return COUNTERTOP_MATERIALS.find((m) => m.value === v)?.value;
}

// Material from the product's category paths. Samples and prefab first: a sample also sits in its
// stone's category, and a prefab slab in both Granite and Prefabricated > Granite.
export function materialFromCategoryPaths(
  paths: ReadonlyArray<string | null | undefined>,
): CountertopMaterial | undefined {
  const has = (segment: string) =>
    paths.some((p) => typeof p === 'string' && p.startsWith(`/countertops/${segment}`));

  if (has('samples')) return 'sample';
  if (has('prefabricated')) return 'prefab';
  if (has('granite')) return 'granite';
  if (has('quartz')) return 'quartz';
  if (has('laminate')) return 'laminate';

  return undefined;
}

// Fallback when the quote link carries only the product name (older links, typed URLs).
export function materialFromProductName(name?: string): CountertopMaterial | undefined {
  const n = name?.toLowerCase() ?? '';

  if (n.includes('sample')) return 'sample';
  if (n.includes('pre-fab') || n.includes('prefab') || n.includes('pre fab')) return 'prefab';
  if (n.includes('granite')) return 'granite';
  if (n.includes('quartz')) return 'quartz';
  if (n.includes('laminate')) return 'laminate';

  return undefined;
}

// Any category path inside Countertops. Samples included: on the live store they carry the same
// "contact for pricing" / not-purchasable setup as the slabs, so a cart would only render
// "Unavailable". A sample EK does open for online sale gets `__quote_only = no` on the product.
export const isCountertopPath = (path: string | null | undefined): boolean =>
  typeof path === 'string' && path.startsWith('/countertops');

// Quoted, not carted: a product in any Countertops category (slabs, prefab, laminate, samples).
// Derived from the live store's categories so no per-product field is needed; the __quote_only
// custom field ("yes" / "no") is an explicit override either way.
export function isQuotedCountertop(
  categoryPaths: ReadonlyArray<string | null | undefined>,
  quoteOnlyField?: string,
): boolean {
  const field = quoteOnlyField?.trim().toLowerCase();

  if (field === 'yes') return true;
  if (field === 'no') return false;

  return categoryPaths.some(isCountertopPath);
}

// Live countertop descriptions end with "<p><a href=\"tel:…\">Please call 860-247-1000 for
// pricing</a></p>", and most hold nothing else but the product name. The PDP has its own quote
// and call buttons, so that line goes, and the description goes entirely when only the name is
// left (no "About this item" block for a one-line echo of the title).
export function stripCountertopPricingNote(html: string, productName: string): string {
  const stripped = html
    .replace(/<p>\s*(?:<a[^>]*>)?\s*Please call[^<]*for pricing\s*(?:<\/a>)?\s*<\/p>/gi, '')
    .replace(/(?:<a[^>]*>)?\s*Please call[^<]*for pricing\s*(?:<\/a>)?/gi, '')
    .trim();
  const text = stripped
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Nothing left, or only (part of) the product name ("White Valley" under "Sample Granite
  // White Valley"): no description at all.
  if (text === '' || productName.toLowerCase().includes(text.toLowerCase())) return '';

  return stripped;
}

/** One photo for the quote card everywhere (listing, PDP): the countertops hero, not the swatch. */
export const COUNTERTOP_QUOTE_IMAGE = heroImageFor('/countertops');

/** The quote form, as rows: related fields share a line so the form stays short. */
export type QuoteFields = Array<Field | Field[]>;

export const COUNTERTOP_QUOTE_FIELDS: QuoteFields = [
  [
    { type: 'text', name: 'name', label: 'Your name', required: true },
    { type: 'email', name: 'email', label: 'Email', required: true },
  ],
  [
    { type: 'tel', name: 'phone', label: 'Phone', required: true },
    {
      type: 'text',
      name: 'zip',
      label: 'ZIP code',
      pattern: ZIP_PATTERN,
      patternMessage: ZIP_MESSAGE,
      required: true,
    },
  ],
  [
    {
      type: 'select',
      name: 'material',
      label: 'Material',
      options: [...COUNTERTOP_MATERIALS],
    },
    {
      type: 'text',
      name: 'sqft',
      label: 'Approx. square feet',
      pattern: String.raw`^\d{1,3}(,\d{3})*(\.\d+)?$|^\d+(\.\d+)?$`,
      patternMessage: 'Please enter square feet as a number, like 45',
    },
  ],
  {
    type: 'select',
    name: 'cutouts',
    label: 'Cut-outs',
    options: [
      { label: 'Sink', value: 'sink' },
      { label: 'Cooktop', value: 'hob' },
      { label: 'Sink and cooktop', value: 'both' },
      { label: 'None', value: 'none' },
    ],
  },
  { type: 'textarea', name: 'notes', label: 'Anything else: color, edge, timing' },
];

// The same form with the chosen stone carried along (card / PDP link), so the quote names the
// product and opens on its material.
export function countertopQuoteFields(
  product?: string,
  material?: CountertopMaterial,
): QuoteFields {
  const withMaterial: QuoteFields = material
    ? COUNTERTOP_QUOTE_FIELDS.map((row) =>
        Array.isArray(row)
          ? row.map((f): Field =>
              f.type === 'select' && f.name === 'material' ? { ...f, defaultValue: material } : f,
            )
          : row,
      )
    : COUNTERTOP_QUOTE_FIELDS;

  if (!product) return withMaterial;

  return [{ type: 'hidden', name: 'product', defaultValue: product }, ...withMaterial];
}
