import { cache } from 'react';

import { CabinetAssemblyVideo } from '@/vibes/soul/sections/cabinet-assembly';
import { CabinetCollectionHeaderData } from '@/vibes/soul/sections/cabinet-collection-header';
import { CabinetFaqData } from '@/vibes/soul/sections/cabinet-faq';
import { type CollectionFinish } from '@/vibes/soul/sections/cabinet-finish/context';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { type FinishFamily, finishFamily, finishLabels } from '~/lib/cabinets/finish-label';
import { getAudienceMode } from '~/lib/navigation/audience-mode';

import { type CabinetProgram, CABINETS_CATEGORY_ID } from './cabinet-lines-data';
import { isPerFinish } from './finish-mode';
import {
  type BuildPoint,
  howItsBuilt,
  parseHowBuiltText,
  parseSpecLines,
  schemaProperties,
  type SpecLine,
} from './spec-translate';

// Child categories of Cabinets are the cabinet collections (Avon, Dover, …). Only these get the
// collection header. Fetched once (small), cached per request.
const getCabinetCollectionIds = cache(async (): Promise<Set<number>> => {
  const { data } = await client.fetch({
    document: graphql(`
      query CabinetCollectionIdsQuery($rootEntityId: Int!) {
        site {
          categoryTree(rootEntityId: $rootEntityId) {
            entityId
            children {
              entityId
            }
          }
        }
      }
    `),
    variables: { rootEntityId: CABINETS_CATEGORY_ID },
    fetchOptions: { next: { revalidate } },
  });

  const root = data.site.categoryTree.find((c) => c.entityId === CABINETS_CATEGORY_ID);

  return new Set((root?.children ?? []).map((c) => c.entityId));
});

/** True when this category is a cabinet collection (a child of Cabinets) that should show the header. */
export async function isCabinetCollection(categoryId: number): Promise<boolean> {
  return (await getCabinetCollectionIds()).has(categoryId);
}

/**
 * Whether a product belongs to the given program's listing. The RTA/Assembled split lives in the
 * product NAME (e.g. "Avon Assembled …" / "Avon RTA …"); products with neither in the name are
 * accessories (moldings, panels, fillers, samples) shown under BOTH programs. Non-collection items
 * (e.g. mis-categorized closet products without the collection prefix) are excluded by requiring the
 * name to start with the collection name.
 */
export function productMatchesProgram(
  productName: string,
  program: CabinetProgram,
  collectionName: string,
): boolean {
  if (!productName.toLowerCase().startsWith(`${collectionName.toLowerCase()} `)) {
    return false;
  }

  const hasRta = / RTA /i.test(productName);
  const hasAssembled = / Assembled /i.test(productName);

  // Accessory (neither program named) -> show under both programs.
  if (!hasRta && !hasAssembled) {
    return true;
  }

  return program === 'rta' ? hasRta : hasAssembled;
}

/** Parse the ?program= search param, defaulting to Assembled. Used for the header/pricing, which
 *  always needs a concrete program to show. */
export function parseCabinetProgram(value: string | string[] | undefined): CabinetProgram {
  const v = Array.isArray(value) ? value[0] : value;

  return v === 'rta' ? 'rta' : 'assembled';
}

/** The EXPLICITLY-selected program, or null when ?program= is absent/invalid. Used for the grid
 *  filter: no param -> null -> show ALL products (both programs). */
export function selectedCabinetProgram(
  value: string | string[] | undefined,
): CabinetProgram | null {
  const v = Array.isArray(value) ? value[0] : value;

  if (v === 'rta') return 'rta';
  if (v === 'assembled') return 'assembled';

  return null;
}

// The BigCommerce product custom field + faceted-search filter that carries the program (must match
// the "Program" custom field set on products — see docs/CABINET-FACETS.md). The faceted search reads
// URL params prefixed `attr_`, so ?program=assembled is injected as attr_Program=Assembled. Until the
// facet is configured in BC (custom field on products + Faceted Search filter enabled), this filter
// simply matches nothing extra — the grid is unaffected. Once configured, it filters server-side
// (correctly paginated).
export const CABINET_PROGRAM_ATTRIBUTE = 'Program';

/** The custom-field value for a program, e.g. 'assembled' -> 'Assembled'. */
export function cabinetProgramAttributeValue(program: CabinetProgram): string {
  return program === 'rta' ? 'RTA' : 'Assembled';
}

/**
 * Build the faceted-search URL param that filters the grid to a program, e.g.
 * { attr_Program: ['Assembled'] }. Spread into the searchParams passed to fetchFacetedSearch.
 */
export function cabinetProgramSearchParam(program: CabinetProgram): Record<string, string[]> {
  return { [`attr_${CABINET_PROGRAM_ATTRIBUTE}`]: [cabinetProgramAttributeValue(program)] };
}

const CabinetCollectionQuery = graphql(`
  query CabinetCollectionQuery($entityId: Int!) {
    site {
      category(entityId: $entityId) {
        name
        description
        pricing: metafields(namespace: "pricing_10x10") {
          edges {
            node {
              key
              value
            }
          }
        }
        merch: metafields(namespace: "merch") {
          edges {
            node {
              key
              value
            }
          }
        }
        fulfillment: metafields(namespace: "fulfillment") {
          edges {
            node {
              key
              value
            }
          }
        }
        assets: metafields(namespace: "assets") {
          edges {
            node {
              key
              value
            }
          }
        }
        sample: metafields(namespace: "sample") {
          edges {
            node {
              key
              value
            }
          }
        }
        faq: metafields(namespace: "faq") {
          edges {
            node {
              key
              value
            }
          }
        }
        spec: metafields(namespace: "spec") {
          edges {
            node {
              key
              value
            }
          }
        }
        assembly: metafields(namespace: "assembly") {
          edges {
            node {
              key
              value
            }
          }
        }
        content: metafields(namespace: "content") {
          edges {
            node {
              key
              value
            }
          }
        }
        finishes: metafields(namespace: "finishes") {
          edges {
            node {
              key
              value
            }
          }
        }
        media: metafields(namespace: "media") {
          edges {
            node {
              key
              value
            }
          }
        }
      }
    }
  }
`);

// Attribute master-lists live on the Cabinets parent (863) under namespace "attributes". Fetched
// once per request and joined against each collection's spec selections.
const CabinetAttributesQuery = graphql(`
  query CabinetAttributesQuery($entityId: Int!) {
    site {
      category(entityId: $entityId) {
        attributes: metafields(namespace: "attributes") {
          edges {
            node {
              key
              value
            }
          }
        }
        offers: metafields(namespace: "offers") {
          edges {
            node {
              key
              value
            }
          }
        }
      }
    }
  }
`);

// offers.list on the Cabinets parent — see lib/cabinet-admin/offers-shape.ts for the shape.
interface OfferRow {
  text?: string;
  highlight?: string;
  url?: string;
  scope?: 'all' | 'line' | 'collection';
  lineId?: string;
  collectionId?: string;
  program?: 'both' | 'assembled' | 'rta';
  active?: boolean;
  startsOn?: string;
  endsOn?: string;
}

export interface CabinetOfferLine {
  text: string;
  highlight?: string;
  /** Link to the full offer / terms. */
  href?: string;
}

const getCabinetOffersRegistry = cache(async (): Promise<OfferRow[]> => {
  const { data } = await client.fetch({
    document: CabinetAttributesQuery,
    variables: { entityId: CABINETS_CATEGORY_ID },
    fetchOptions: { next: { revalidate } },
  });
  const raw = data.site.category?.offers.edges?.find((e) => e.node.key === 'list')?.node.value;
  const rows = parseJson<OfferRow[]>(raw);

  return Array.isArray(rows) ? rows : [];
});

/** The offers that apply to a collection in a program: all-cabinet offers, then its product
 *  line's, then its own — active ones within their dates, in registry order. */
export const getCabinetOffers = cache(
  async (categoryId: number, program: CabinetProgram | undefined): Promise<CabinetOfferLine[]> => {
    if (program == null) return [];

    const [rows, cat] = await Promise.all([
      getCabinetOffersRegistry(),
      fetchCabinetCollection(categoryId),
    ]);
    const lineId = parseJson<{ product_line_id?: string }>(
      cat?.spec.edges?.find((e) => e.node.key === 'info')?.node.value,
    )?.product_line_id;
    const today = new Date().toISOString().slice(0, 10);
    const live = rows.filter(
      (o) =>
        o.active !== false &&
        typeof o.text === 'string' &&
        o.text.trim() !== '' &&
        (!o.startsOn || o.startsOn <= today) &&
        (!o.endsOn || o.endsOn >= today),
    );
    const applies = (o: OfferRow) => {
      if (o.scope === 'line') return o.lineId != null && o.lineId !== '' && o.lineId === lineId;
      if (o.scope === 'collection')
        return (
          o.collectionId === String(categoryId) &&
          (o.program == null || o.program === 'both' || o.program === program)
        );

      return true;
    };
    const RANK = { all: 0, line: 1, collection: 2 } as const;
    const rank = (o: OfferRow) => RANK[o.scope ?? 'all'];

    return live
      .filter(applies)
      .sort((a, b) => rank(a) - rank(b))
      .map((o) => ({
        text: o.text ?? '',
        highlight: o.highlight || undefined,
        href: o.url || undefined,
      }));
  },
);

interface AttrOption {
  id: string;
  name: string;
}

interface ColorOption {
  id: string;
  name: string;
  hex?: string;
  image?: string;
  /** Woodgrain or solid, set in the admin for colours whose name carries no decor code. */
  family?: string;
}

interface CabinetAttributeLists {
  productLines: AttrOption[];
  constructions: AttrOption[];
  colors: ColorOption[];
  /** The collection pages' "Recommended" type order (attributes.recommended_type_order), if set. */
  recommendedTypeOrder: string[];
}

const getCabinetAttributes = cache(async (): Promise<CabinetAttributeLists> => {
  const { data } = await client.fetch({
    document: CabinetAttributesQuery,
    variables: { entityId: CABINETS_CATEGORY_ID },
    fetchOptions: { next: { revalidate } },
  });

  const attrs = data.site.category?.attributes.edges ?? [];
  const val = (key: string) => attrs.find((e) => e.node.key === key)?.node.value;

  return {
    productLines: parseJson<AttrOption[]>(val('product_lines')) ?? [],
    constructions: parseJson<AttrOption[]>(val('constructions')) ?? [],
    colors: parseJson<ColorOption[]>(val('colors')) ?? [],
    recommendedTypeOrder: (parseJson<string[]>(val('recommended_type_order')) ?? []).filter(
      (t) => typeof t === 'string' && t.trim() !== '',
    ),
  };
});

/** A colour in the cabinet master list, for callers that match by name (the 10x10 estimator). */
export interface CabinetPaletteColor {
  name: string;
  hex?: string;
  image?: string;
}

/** The cabinet colour master list (attributes.colors on the Cabinets parent): name, hex, swatch. */
export async function getCabinetPalette(): Promise<CabinetPaletteColor[]> {
  return (await getCabinetAttributes()).colors
    .filter((c) => typeof c.name === 'string' && c.name.trim() !== '')
    .map((c) => ({ name: c.name, hex: c.hex || undefined, image: c.image || undefined }));
}

/** The client's cabinet type order for "Recommended" (empty = use the built-in default). */
export async function getRecommendedTypeOrder(): Promise<string[]> {
  return (await getCabinetAttributes()).recommendedTypeOrder;
}

function parseJson<T>(value: string | undefined): T | undefined {
  if (value == null || value === '') return undefined;

  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

interface ProgramPricing {
  price?: string;
  strike_price?: string;
  emi_text?: string;
}

interface MerchInfo {
  line?: string;
  door_style?: string;
  default_finish?: string;
}

// finishes.by_finish = { "<finish name>": { assembled?: ProgramPricing, rta?: ProgramPricing, images?: [] } }
// Multi-finish collections (Prism) price and photograph each finish; keyed by the finish name as it
// appears in the Cabinets colour master list.
type ByFinish = Record<
  string,
  {
    assembled?: ProgramPricing;
    rta?: ProgramPricing;
    images?: string[];
    door_image?: string;
    kitchen_image?: string;
  }
>;

/** A finish's door photo and kitchen render (explicit slots, else the harvest's [door, kitchen]). */
function finishPhotos(entry: ByFinish[string] | undefined): { door?: string; kitchen?: string } {
  const images = (entry?.images ?? []).filter((u) => u !== '');

  return {
    door: entry?.door_image || images[0],
    kitchen: entry?.kitchen_image || images[1],
  };
}

/** Gallery order: the lead pair (kitchen first for homeowners, door first for contractors — of
 *  the chosen finish when there is one), then the rest, de-duplicated. */
function orderGallery({
  audience,
  door,
  kitchen,
  others,
}: {
  audience: 'homeowner' | 'pro';
  door?: string;
  kitchen?: string;
  others: string[];
}): string[] {
  const pair = audience === 'homeowner' ? [kitchen, door] : [door, kitchen];
  const ordered = [...pair, ...others].filter((u): u is string => u != null && u !== '');

  return ordered.filter((u, i) => ordered.indexOf(u) === i);
}

/** The gallery images after the lead pair. With a finish selected, any photo that belongs to a
 *  finish in `byFinish` is left out (one colour at a time). */
function trailingGallery(
  candidates: Array<string | undefined>,
  byFinish: ByFinish,
  finishSelected: boolean,
): string[] {
  const owned = new Set(
    Object.values(finishSelected ? byFinish : {}).flatMap((f) => {
      const { door, kitchen } = finishPhotos(f);

      return [...(f.images ?? []), door, kitchen];
    }),
  );

  return candidates.filter((u): u is string => u != null && !owned.has(u));
}

/** Relative luminance (0 dark … 1 light) of a #rrggbb hex, or null when it is not one. */
function hexLuminance(hex: string | undefined): number | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex ?? '');

  if (!m?.[1]) return null;

  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1]?.slice(i, i + 2) ?? '0', 16) / 255);

  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/** Finish chip order. A per-finish collection (Prism) lists light colours before dark ones by the
 *  master list's measured hex (scripts/measure-finish-colors.py); colours without a hex keep
 *  their place at the end. Other collections keep the curated spec.info order. */
function orderFinishes(colors: ColorOption[], perFinish: boolean): ColorOption[] {
  if (!perFinish) return colors;

  return colors
    .map((c, i) => ({ c, i, l: hexLuminance(c.hex) }))
    .sort((a, b) => (b.l ?? -1) - (a.l ?? -1) || a.i - b.i)
    .map(({ c }) => c);
}

/** The collection name without its line or colour, for "Shop Avon cabinets": "Avon Painted
 *  White" → "Avon", "Derry Stratus" → "Derry" (a colour's last word counts too, since names carry
 *  "Stratus" for "Painted Stratus"), "Euro Max Tribeca Shaker" → "Tribeca Shaker". */
export function shortCollectionName(
  name: string,
  colorNames: string[],
  productLine?: string,
): string {
  // The line prefix ("Prism Avon", "Euro Max Tribeca Shaker") goes too: it is already in the tag
  // beside the name and in the breadcrumb.
  const base =
    productLine && name.toLowerCase().startsWith(`${productLine.toLowerCase()} `)
      ? name.slice(productLine.length).trim()
      : name;
  const tokens = colorNames.flatMap((c) => {
    const words = c.trim().split(/\s+/);

    return words.length > 1 ? [c.trim(), words[words.length - 1] ?? ''] : [c.trim()];
  });
  const stripped = tokens
    .filter((t) => t !== '')
    .reduce(
      (acc, t) =>
        acc.replace(new RegExp(`\\s+${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'), ''),
      base,
    )
    .trim();

  return stripped === '' ? name : stripped;
}

/** URL slug for a finish name: "French Vanilla" -> "french-vanilla". */
export function cabinetFinishSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** The finish axis of a collection: its colour names, the default one, and whether it is priced
 *  and photographed per finish (Prism: finishes.by_finish has entries). Only per-finish collections
 *  auto-select a finish and narrow the product grid by it; multi-colour Euro collections keep their
 *  colours as options on the product. */
const cabinetFinishSetup = cache(
  async (
    categoryId: number,
  ): Promise<{ names: string[]; defaultName: string | null; perFinish: boolean }> => {
    const cat = await fetchCabinetCollection(categoryId);

    if (!cat) return { names: [], defaultName: null, perFinish: false };

    const spec = parseJson<{ color_ids?: string[]; default_color_id?: string }>(
      cat.spec.edges?.find((e) => e.node.key === 'info')?.node.value,
    );
    const byFinish =
      parseJson<ByFinish>(
        cat.finishes.edges?.find((e) => e.node.key === 'by_finish')?.node.value,
      ) ?? {};
    const attributes = await getCabinetAttributes();
    const colors = (spec?.color_ids ?? [])
      .map((id) => attributes.colors.find((c) => c.id === id))
      .filter((c): c is ColorOption => c != null);
    const defaultName =
      colors.find((c) => c.id === spec?.default_color_id)?.name ?? colors[0]?.name ?? null;

    return {
      names: colors.map((c) => c.name),
      defaultName,
      perFinish: isPerFinish(byFinish),
    };
  },
);

/** Resolve a ?finish= slug to the finish name among this collection's colours. With no slug, a
 *  multi-colour collection opens on its default colour (spec.info.default_color_id, set per line
 *  in the admin — EK named the first one, Tribeca A's Grey-Beige Tossini Elm, on 1 Dec 2026 —
 *  else the first colour); a single-colour collection selects nothing. */
export const resolveCabinetFinish = cache(
  async (categoryId: number, slug: string | null): Promise<string | null> => {
    const { names, defaultName, perFinish } = await cabinetFinishSetup(categoryId);

    if (!slug) return perFinish || names.length > 1 ? defaultName : null;

    return names.find((n) => cabinetFinishSlug(n) === slug) ?? null;
  },
);

// The per-finish facet is the store's existing "Product Finish" custom field (already an enabled
// filter on the channel, shared with the hardware "Shop by finish" rows) rather than a new
// "Finish" field: BigCommerce allows 12 enabled filters per channel (29 Nov 2026).
export const CABINET_FINISH_ATTRIBUTE_PARAM = 'attr_Product Finish';

export interface CabinetFinishContext {
  /** The selected finish name, or null. */
  name: string | null;
  /** The faceted-search param narrowing the grid to that finish ({} when none). */
  filter: Record<string, string[]>;
}

/** ?finish=<slug> for a collection page: the finish name and the grid filter for it. */
export async function cabinetFinishContext(
  isCollection: boolean,
  categoryId: number,
  raw: string | string[] | undefined,
): Promise<CabinetFinishContext> {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const slug = isCollection && first ? first : null;
  const name = isCollection ? await resolveCabinetFinish(categoryId, slug) : null;
  // The grid narrows by finish only where the products are split per finish (Prism).
  const { perFinish } = isCollection ? await cabinetFinishSetup(categoryId) : { perFinish: false };

  return {
    name,
    filter: name && perFinish ? { [CABINET_FINISH_ATTRIBUTE_PARAM]: [name] } : {},
  };
}

// The page-level finish picker's input for a collection whose products keep colour as an
// option (Euro Max / Euro Value): every colour as the picker shows it, and the one to start on —
// ?finish= when it names one of them, else the first (Arun, 30 Nov 2026: first for now; EK may
// name a default per line later). Null for per-finish lines (Prism) and single-colour ones.
export function collectionPageFinishes(
  header: Pick<CabinetCollectionHeaderData, 'finishMode' | 'colors'> | null | undefined,
  selected: string | null,
): { finishes: CollectionFinish[]; initial: string } | null {
  if (header?.finishMode !== 'in-page') return null;

  const finishes = (header.colors ?? []).map((c) => ({
    name: c.name,
    label: c.label,
    family: c.family,
    slug: c.slug ?? cabinetFinishSlug(c.name),
    hex: c.hex,
    image: c.swatch,
  }));
  const initial = finishes.find((f) => f.name === selected)?.name ?? finishes[0]?.name;

  return finishes.length > 1 && initial != null ? { finishes, initial } : null;
}

interface SampleInfo {
  product_id?: number;
  price?: string;
  /** "Order sample" link (a path on this store, or a full URL) — from the collection metafield. */
  url?: string;
}

/** sample.by_finish: a finish's own sample product (Prism: one 13x13 door sample per colour on
 *  the live store), written by scripts/live/set-prism-finish-samples.py. Wins over order_sample. */
type SamplesByFinish = Record<string, SampleInfo | undefined>;

// faq.by_program = { assembled: {headline, items[]}, rta: {headline, items[]} } — written by the
// admin panel (lib/cabinet-admin/collection-shape.ts) and by the program-wide FAQ editor.
interface FaqSide {
  headline?: string;
  items?: Array<{ q?: string; a?: string }>;
}

type FaqByProgram = Partial<Record<CabinetProgram, FaqSide>>;

/**
 * Pull one program's FAQ out of a `faq.by_program` metafield value. Returns null when there's no
 * usable FAQ (missing side, or no non-empty rows) so the section renders nothing.
 */
function pickFaqForProgram(
  faqValue: string | undefined,
  program: CabinetProgram,
): CabinetFaqData | null {
  const side = parseJson<FaqByProgram>(faqValue)?.[program];

  if (!side) return null;

  const items = (side.items ?? [])
    .map((it) => ({ q: (it.q ?? '').trim(), a: (it.a ?? '').trim() }))
    .filter((it) => it.q !== '' || it.a !== '');

  if (items.length === 0) return null;

  return { headline: side.headline?.trim() || 'Frequently Asked Questions', items };
}

// One network round-trip per collection, deduped per request; both the header and the FAQ read from it.
const fetchCabinetCollection = cache(async (categoryId: number) => {
  const { data } = await client.fetch({
    document: CabinetCollectionQuery,
    variables: { entityId: categoryId },
    fetchOptions: { next: { revalidate } },
  });

  return data.site.category;
});

const SampleProductQuery = graphql(`
  query CabinetSampleProductQuery($entityId: Int!) {
    site {
      product(entityId: $entityId) {
        entityId
        path
        productOptions(first: 5) {
          edges {
            node {
              entityId
              displayName
              ... on MultipleChoiceOption {
                values(first: 50) {
                  edges {
                    node {
                      entityId
                      label
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

const sameFinish = (a: string, b: string) =>
  a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '');

// The "Order sample" link for a collection's sample product (sample.order_sample.product_id). The
// storefront returns null for a product that is hidden or off this channel, and a link to that
// would 404 (the six Euro Max door samples were hidden on the live store, 2 Dec 2026), so no
// product → no link. The Euro samples carry one Color option with a value per finish; when the
// page's finish matches a value, the link preselects it (?<optionId>=<valueId>, as the product
// cards do) so the shopper lands on the right sample, not the first colour.
const getSampleLink = cache(
  async (productId: number, finish: string | null): Promise<string | null> => {
    // A failed lookup costs the sample button, never the header.
    const product = await client
      .fetch({
        document: SampleProductQuery,
        variables: { entityId: productId },
        fetchOptions: { next: { revalidate } },
      })
      .then(({ data }) => data.site.product)
      .catch(() => null);

    if (!product) return null;

    const path = product.path.replace(/\/$/, '');
    const match =
      finish == null
        ? undefined
        : (product.productOptions.edges ?? []).flatMap(({ node: option }) =>
            'values' in option
              ? (option.values.edges ?? [])
                  .filter(({ node }) => sameFinish(node.label, finish))
                  .map(({ node }) => `${path}?${option.entityId}=${node.entityId}`)
              : [],
          )[0];

    return match ?? path;
  },
);

// The header's sample link: the channel-resolved product link when the collection names a sample
// product, else whatever URL the metafield holds (older collections), else nothing.
async function sampleHrefFor(
  sample: SampleInfo | undefined,
  finish: string | null,
): Promise<string | undefined> {
  if (sample?.product_id) return (await getSampleLink(sample.product_id, finish)) ?? undefined;

  return sample?.url || undefined;
}

// The finish's own sample when the collection has one per colour, else the collection's.
function sampleForFinish(
  sample: SampleInfo | undefined,
  byFinish: SamplesByFinish | undefined,
  finish: string | null,
): SampleInfo | undefined {
  const own = finish == null ? undefined : byFinish?.[finish];

  return own?.product_id ? own : sample;
}

/** The per-collection FAQ for a program (Avon's Assembled FAQ, etc.), or null when none is authored. */
export const getCabinetCollectionFaq = cache(
  async (categoryId: number, program: CabinetProgram): Promise<CabinetFaqData | null> => {
    const cat = await fetchCabinetCollection(categoryId);

    if (!cat) return null;

    return pickFaqForProgram(
      cat.faq.edges?.find((e) => e.node.key === 'by_program')?.node.value,
      program,
    );
  },
);

export interface CabinetCollectionPrograms {
  rta: boolean;
  assembled: boolean;
}

// Which programs this collection is sold in: a program counts when it has a 10×10 price (the same
// rule the listings use to hide a collection from a program). Prism and Euro Value lines are
// Assembled only; Rochelle and Brunswick too.
export const getCabinetCollectionPrograms = cache(
  async (categoryId: number): Promise<CabinetCollectionPrograms> => {
    const cat = await fetchCabinetCollection(categoryId);
    const pricing = cat
      ? parseJson<Record<string, ProgramPricing>>(
          cat.pricing.edges?.find((e) => e.node.key === 'pricing')?.node.value,
        )
      : null;
    const priced = (program: CabinetProgram) => {
      const price = pricing?.[program]?.price;

      return price != null && price !== '';
    };

    return { rta: priced('rta'), assembled: priced('assembled') };
  },
);

export interface CabinetProgramContext {
  /** The program the page shows (header, pricing, FAQ): the requested one when the collection
   *  sells it, else the one it does sell. Undefined for a non-collection category. */
  program: CabinetProgram | undefined;
  /** The explicit ?program= selection for the grid filter (resolved the same way), or null. */
  selected: CabinetProgram | null;
  /** Whether a "Switch to <other program>" link makes sense. */
  switchable: boolean;
}

// Resolve ?program= for a collection page. A request for RTA on an Assembled-only collection
// (Prism, Euro Value…) shows Assembled instead of an empty header, and offers no switch.
export async function cabinetProgramContext(
  isCollection: boolean,
  categoryId: number,
  programParam: string | string[] | undefined,
): Promise<CabinetProgramContext> {
  if (!isCollection) return { program: undefined, selected: null, switchable: false };

  const programs = await getCabinetCollectionPrograms(categoryId);
  const requested = parseCabinetProgram(programParam);
  const other: CabinetProgram = requested === 'rta' ? 'assembled' : 'rta';
  const program = programs[requested] || !programs[other] ? requested : other;
  const explicit = selectedCabinetProgram(programParam);

  return {
    program,
    selected: explicit == null ? null : program,
    switchable: programs[program === 'rta' ? 'assembled' : 'rta'],
  };
}

// The finish whose photos lead the gallery: the selected one; else, on an in-page collection
// (Euro), the first colour, which the page picker selects by default (collectionPageFinishes), so
// the header and the cards agree before anyone picks. Null leaves the collection's own photos.
// The colour's family for the header grid's groups: the master-list field when the admin set
// one, else what the Egger decor code says, else nothing (the grid stays one run).
function colorFamily(c: ColorOption): FinishFamily | undefined {
  if (c.family === 'woodgrain' || c.family === 'solid') return c.family;

  return finishFamily(c.name) ?? undefined;
}

function leadFinishName(
  finish: string | null,
  perFinish: boolean,
  colors: ColorOption[],
): string | null {
  if (finish) return finish;
  if (perFinish || colors.length < 2) return null;

  return colors[0]?.name ?? null;
}

// Each colour's own photos by name, for the gallery to follow the page's colour pick without
// waiting for the server (in-page collections). Undefined when no colour has any.
function finishRenders(
  colors: Array<{ name: string }>,
  byFinish: ByFinish,
): Record<string, { kitchen?: string; door?: string }> | undefined {
  const entries = colors.flatMap((c) => {
    const photos = finishPhotos(byFinish[c.name]);

    return photos.kitchen || photos.door ? [[c.name, photos] as const] : [];
  });

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/** Build the collection-header data for a cabinet collection category + program (Assembled / RTA). */
export const getCabinetCollectionHeader = cache(
  async (
    categoryId: number,
    program: CabinetProgram,
    /** The selected finish NAME (see resolveCabinetFinish); its own price/photos win when present. */
    finish: string | null = null,
  ): Promise<CabinetCollectionHeaderData | null> => {
    const cat = await fetchCabinetCollection(categoryId);

    if (!cat) return null;

    const byFinish =
      parseJson<ByFinish>(
        cat.finishes.edges?.find((e) => e.node.key === 'by_finish')?.node.value,
      ) ?? {};
    const perFinish = isPerFinish(byFinish);

    // Attribute selections: resolve ids against the 863 master-lists. Dangling ids (option deleted)
    // are dropped silently.
    const spec = parseJson<{
      product_line_id?: string;
      construction_id?: string;
      color_ids?: string[];
      default_color_id?: string;
    }>(cat.spec.edges?.find((e) => e.node.key === 'info')?.node.value);
    const attributes = await getCabinetAttributes();
    const colorIds = spec?.color_ids ?? [];
    const colorOptions = colorIds
      .map((id) => attributes.colors.find((c) => c.id === id))
      .filter((c): c is ColorOption => c != null);

    const finishEntry = byFinish[leadFinishName(finish, perFinish, colorOptions) ?? ''];
    const finishPricing = finishEntry?.[program];
    const pricing =
      finishPricing?.price != null && finishPricing.price !== ''
        ? finishPricing
        : parseJson<Record<string, ProgramPricing>>(
            cat.pricing.edges?.find((e) => e.node.key === 'pricing')?.node.value,
          )?.[program];
    const merch = parseJson<MerchInfo>(
      cat.merch.edges?.find((e) => e.node.key === 'info')?.node.value,
    );
    const delivery = parseJson<Record<string, string>>(
      cat.fulfillment.edges?.find((e) => e.node.key === 'delivery')?.node.value,
    )?.[program];
    const specSheets = parseJson<Record<string, string>>(
      cat.assets.edges?.find((e) => e.node.key === 'spec_sheets')?.node.value,
    );
    const leadFinish = leadFinishName(finish, perFinish, colorOptions);
    const sample = sampleForFinish(
      parseJson<SampleInfo>(
        cat.sample.edges?.find((e) => e.node.key === 'order_sample')?.node.value,
      ),
      parseJson<SamplesByFinish>(
        cat.sample.edges?.find((e) => e.node.key === 'by_finish')?.node.value,
      ),
      leadFinish,
    );
    const sampleHref = await sampleHrefFor(sample, leadFinish);

    // The collection's door-sample photo (media.images[0]) stands in as a swatch for a finish with
    // no hex/swatch in the master list and no photo of its own (single-finish collections).
    const doorPhoto = (
      parseJson<string[]>(cat.media.edges?.find((e) => e.node.key === 'images')?.node.value) ?? []
    ).find((u): u is string => typeof u === 'string' && u !== '');
    const productLine = attributes.productLines.find((o) => o.id === spec?.product_line_id)?.name;
    const construction = attributes.constructions.find((o) => o.id === spec?.construction_id)?.name;
    const ordered = orderFinishes(colorOptions, perFinish);
    const labels = finishLabels(ordered.map((c) => c.name));
    const colors = ordered.map((c) => ({
      id: c.id,
      name: c.name,
      label: labels.get(c.name),
      family: colorFamily(c),
      slug: cabinetFinishSlug(c.name),
      hex: c.hex,
      image: c.image,
      swatch: c.image,
      // A finish's own door photo can stand in for a missing master-list swatch; the collection's
      // door sample only when it has a single finish (otherwise every chip would show one colour).
      photo: finishPhotos(byFinish[c.name]).door || (colorIds.length === 1 ? doorPhoto : undefined),
    }));

    // Overview (staff-authored HTML metafield) replaces the native BC category description for
    // cabinet collections. Gallery images come from media.images (order: [door-sample, …, kitchen]).
    const overview = cat.content.edges?.find((e) => e.node.key === 'overview')?.node.value ?? '';
    const rawImages = (
      parseJson<string[]>(cat.media.edges?.find((e) => e.node.key === 'images')?.node.value) ?? []
    ).filter((u): u is string => typeof u === 'string' && u !== '');

    // The two named photos (media.door_image / media.kitchen_image), falling back to the gallery
    // convention (first = door sample, last = kitchen) for collections seeded before the slots.
    const mediaValue = (key: string) =>
      cat.media.edges?.find((e) => e.node.key === key)?.node.value;
    // Once a collection has named slots, an absent kitchen means "no kitchen photo" (Prism), not
    // "use the last gallery image".
    const hasNamedSlots = Boolean(mediaValue('door_image') || mediaValue('kitchen_image'));
    const doorImage = mediaValue('door_image') || rawImages[0];
    const kitchenImage =
      mediaValue('kitchen_image') ||
      (!hasNamedSlots && rawImages.length > 1 ? rawImages.at(-1) : undefined);
    const others = rawImages.filter((u) => u !== doorImage && u !== kitchenImage);

    // A chosen finish leads with its own door photo + kitchen render. On a per-finish collection
    // the other finishes' photos stay out of the gallery (one colour at a time); anything else in
    // media.images (diagrams, details) follows. Elsewhere the collection's own pair and the rest
    // of the gallery follow.
    const audience = await getAudienceMode();
    const selected = finishPhotos(finishEntry);
    const finishPairs = Object.values(byFinish).map(finishPhotos);
    const images = orderGallery({
      audience,
      door: selected.door ?? doorImage,
      kitchen: selected.kitchen ?? kitchenImage,
      others: trailingGallery([doorImage, kitchenImage, ...others], byFinish, finishEntry != null),
    });

    // Door photos (the collection's and every finish's) are tight crops: shown contained with
    // padding. Kitchen photos fill the frame; everything else fits.
    const doorImages = [doorImage, ...finishPairs.map((f) => f.door)].filter(
      (u): u is string => u != null && u !== '',
    );
    const kitchenImages = [kitchenImage, ...finishPairs.map((f) => f.kitchen)].filter(
      (u): u is string => u != null && u !== '',
    );

    return {
      name: cat.name,
      shortName: shortCollectionName(
        cat.name,
        colors.map((c) => c.name),
        productLine,
      ),
      overview: overview !== '' ? overview : undefined,
      images: images.length > 0 ? images : undefined,
      doorImages,
      kitchenImages,
      photosByFinish: finishRenders(colors, byFinish),
      line: merch?.line,
      doorStyle: merch?.door_style,
      defaultFinish: merch?.default_finish,
      productLine,
      construction,
      colors,
      selectedFinish: finish ?? undefined,
      finishMode: perFinish ? 'navigate' : 'in-page',
      price: pricing?.price,
      strikePrice: pricing?.strike_price,
      emiText: pricing?.emi_text,
      deliveryTime: delivery,
      specSheetUrl: specSheets?.[program],
      // The "Order sample" link: the sample product on the collection (resolved on the channel,
      // with the page's finish preselected), else the stored URL. No link → no CTA.
      orderSampleHref: sampleHref,
      orderSamplePrice: sample?.price,
    };
  },
);

export interface CabinetCollectionContent {
  specifications: string;
  /** The specifications as label/value rows (for the table). */
  specRows: SpecLine[];
  /** Customer-facing "How it's built": staff-written when content.how_built_by_program has text
   *  for the program, else derived from the specification lines. */
  howBuilt: BuildPoint[];
  /** The same features as schema.org PropertyValue pairs for the page's structured data. */
  schemaProperties: Array<{ name: string; value: string }>;
  disclaimer: string;
}

/**
 * Specifications (PER-PROGRAM) + disclaimer HTML for a collection. Specifications come from
 * content.spec_by_program[program], falling back to the legacy single content.specifications.
 */
export const getCabinetCollectionContent = cache(
  async (categoryId: number, program: CabinetProgram): Promise<CabinetCollectionContent> => {
    const cat = await fetchCabinetCollection(categoryId);

    const val = (key: string) =>
      cat?.content.edges?.find((e) => e.node.key === key)?.node.value ?? '';

    const specByProgram = parseJson<{ rta?: string; assembled?: string }>(val('spec_by_program'));
    const specifications = specByProgram?.[program] ?? val('specifications');
    const specRows = parseSpecLines(specifications);
    const written = parseHowBuiltText(
      parseJson<{ rta?: string; assembled?: string }>(val('how_built_by_program'))?.[program] ?? '',
    );

    const buildContext = {
      multiFinish: isPerFinish(
        parseJson<ByFinish>(
          cat?.finishes.edges?.find((e) => e.node.key === 'by_finish')?.node.value,
        ) ?? {},
      ),
      doorStyle: parseJson<MerchInfo>(
        cat?.merch.edges?.find((e) => e.node.key === 'info')?.node.value,
      )?.door_style,
      program,
    };

    return {
      specifications,
      specRows,
      howBuilt: written.length > 0 ? written : howItsBuilt(specRows, buildContext),
      schemaProperties: schemaProperties(specRows, buildContext),
      disclaimer: val('disclaimer'),
    };
  },
);

/**
 * Assembly-instruction videos for a collection + PROGRAM (name + YouTube url, id parsed). Reads
 * assembly.by_program[program], falling back to the legacy flat assembly.videos.
 */
export const getCabinetAssemblyVideos = cache(
  async (categoryId: number, program: CabinetProgram): Promise<CabinetAssemblyVideo[]> => {
    const cat = await fetchCabinetCollection(categoryId);

    if (!cat) return [];

    const value = cat.assembly.edges?.find((e) => e.node.key === 'by_program')?.node.value;
    const byProgram = parseJson<{ rta?: unknown; assembled?: unknown }>(value);
    const raw = Array.isArray(byProgram?.[program])
      ? (byProgram[program] as Array<{ name?: string; url?: string }>)
      : // Legacy fallback: flat assembly.videos list (treated as the program's list).
        parseJson<Array<{ name?: string; url?: string }>>(
          cat.assembly.edges?.find((e) => e.node.key === 'videos')?.node.value,
        );

    if (!Array.isArray(raw)) return [];

    return raw
      .map((v) => ({ name: (v.name ?? '').trim(), url: (v.url ?? '').trim() }))
      .filter((v) => v.name !== '' || v.url !== '')
      .map((v) => ({ ...v, youtubeId: parseYouTubeId(v.url) }));
  },
);

// Pull the 11-char video id out of the common YouTube URL forms (watch?v=, youtu.be/, /embed/,
// /shorts/). Returns null for anything unrecognized so the section links out instead of embedding.
function parseYouTubeId(url: string): string | null {
  if (!url) return null;

  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /\/embed\/([A-Za-z0-9_-]{11})/,
    /\/shorts\/([A-Za-z0-9_-]{11})/,
  ];

  for (const re of patterns) {
    const m = url.match(re);

    if (m?.[1]) return m[1];
  }

  return null;
}
