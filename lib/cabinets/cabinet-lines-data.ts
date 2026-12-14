import { cache } from 'react';

import { CabinetFaqData } from '@/vibes/soul/sections/cabinet-faq';
import { CabinetLine } from '@/vibes/soul/sections/cabinet-lines';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { fromPricesByCollection, getTenByTenTable } from '~/lib/estimator/live-prices';
import { getAudienceMode } from '~/lib/navigation/audience-mode';

import { collectionProgramPath } from './collection-url';
import { doorHasOwnMargin } from './door-photo';
import { shortCollectionName } from './collection-name';
import { isPerFinish, LISTING_FINISHES } from './finish-mode';
import { collectionImageAlt } from './image-alt';
import {
  sampleForFinish,
  sampleHrefFor,
  type SampleInfo,
  type SamplesByFinish,
} from './sample-link';

// The "Cabinets" category (parent). When the category page resolves this id, it renders the
// cabinet-lines view (a card per child line/finish) instead of the normal product grid.
// Per store: sandbox tree 3 = 863 (default), live store tree 3 = 804 (docs/LIVE-CATEGORY-IDS.md).
// Set CABINETS_CATEGORY_ID in the environment that points at the live store. Must equal
// CABINETS_PARENT_CATEGORY_ID in lib/cabinet-admin/collection-shape-const.ts (same env var).
export const CABINETS_CATEGORY_ID = Number(process.env.CABINETS_CATEGORY_ID) || 863;

export type CabinetProgram = 'assembled' | 'rta';

/** Last non-empty path segment as a slug: "/cabinets/avon/" -> "avon" (trailing-slash safe). */
export function slugFromPath(path: string): string {
  return path.split('/').filter(Boolean).pop() ?? '';
}

export interface CabinetCollectionRef {
  entityId: number;
  name: string;
  slug: string;
  path: string;
  image?: { src: string; alt: string };
}

/** All cabinet collections (children of Cabinets) as light refs — for slug resolution + listings. */
export const getCabinetCollectionRefs = cache(async (): Promise<CabinetCollectionRef[]> => {
  const { data } = await client.fetch({
    document: CabinetLinesQuery,
    variables: { rootEntityId: CABINETS_CATEGORY_ID },
    fetchOptions: { next: { revalidate } },
  });

  const root = data.site.categoryTree.find((c) => c.entityId === CABINETS_CATEGORY_ID);

  return (root?.children ?? []).map((c) => ({
    entityId: c.entityId,
    name: c.name,
    slug: slugFromPath(c.path),
    path: c.path,
    image: c.image ? { src: c.image.url, alt: c.image.altText } : undefined,
  }));
});

/** Resolve a collection slug (e.g. "avon") to its category ref, or null when unknown. */
export async function resolveCabinetCollectionBySlug(
  slug: string,
): Promise<CabinetCollectionRef | null> {
  const refs = await getCabinetCollectionRefs();

  return refs.find((r) => r.slug === slug.toLowerCase()) ?? null;
}

// One query: the Cabinets subtree (child ids/names/paths/images) + each child's metafields. The
// storefront Category type has no `children`, so children come from categoryTree; metafields are
// read per-child via `category(entityId:)`.
const CabinetLinesQuery = graphql(`
  query CabinetLinesQuery($rootEntityId: Int!) {
    site {
      categoryTree(rootEntityId: $rootEntityId) {
        entityId
        name
        children {
          entityId
          name
          path
          image {
            url: url(width: 600)
            altText
          }
        }
      }
    }
  }
`);

// Metafields are stringified JSON; keyed per namespace. Fetched per child.
const CabinetLineMetafieldsQuery = graphql(`
  query CabinetLineMetafieldsQuery($entityId: Int!) {
    site {
      category(entityId: $entityId) {
        # Only the keys the collection cards read (keys: filters server-side); the admin panel
        # writes more into these namespaces (FAQ, overview, how it's built…) for the collection page.
        fulfillment: metafields(namespace: "fulfillment", keys: ["delivery"]) {
          edges {
            node {
              key
              value
            }
          }
        }
        sample: metafields(namespace: "sample", keys: ["order_sample", "by_finish"]) {
          edges {
            node {
              key
              value
            }
          }
        }
        media: metafields(namespace: "media", keys: ["images", "door_image", "kitchen_image"]) {
          edges {
            node {
              key
              value
            }
          }
        }
        spec: metafields(namespace: "spec", keys: ["info"]) {
          edges {
            node {
              key
              value
            }
          }
        }
        merch: metafields(namespace: "merch", keys: ["info"]) {
          edges {
            node {
              key
              value
            }
          }
        }
        finishes: metafields(namespace: "finishes", keys: ["by_finish"]) {
          edges {
            node {
              key
              value
            }
          }
        }
        content: metafields(namespace: "content", keys: ["spec_by_program"]) {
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

// The product-line master list on the Cabinets parent (spec.info.product_line_id points into it).
const CabinetProductLinesQuery = graphql(`
  query CabinetProductLinesQuery($entityId: Int!) {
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
      }
    }
  }
`);

// id → name for each master list on 863 (attributes.product_lines / constructions / colors).
const getAttributeNames = cache(
  async (): Promise<{
    productLines: Map<string, string>;
    constructions: Map<string, string>;
    colors: Map<string, string>;
    /** Colour id → hex (where the master list has one; Prism colours are measured from photos). */
    colorHex: Map<string, string>;
  }> => {
    const { data } = await client.fetch({
      document: CabinetProductLinesQuery,
      variables: { entityId: CABINETS_CATEGORY_ID },
      fetchOptions: { next: { revalidate } },
    });
    const rows = (key: string) => {
      const raw = data.site.category?.attributes.edges?.find((e) => e.node.key === key)?.node.value;

      return parseJson<Array<{ id: string; name: string; hex?: string }>>(raw) ?? [];
    };
    const list = (key: string) => new Map(rows(key).map((row) => [row.id, row.name]));

    return {
      productLines: list('product_lines'),
      constructions: list('constructions'),
      colors: list('colors'),
      colorHex: new Map(
        rows('colors')
          .filter((row) => row.hex)
          .map((row) => [row.id, row.hex ?? '']),
      ),
    };
  },
);

/** What the listing's filter panel can narrow by, per collection. */
export interface CabinetLineFacets {
  /** The colours a colour filter can find this collection by: its one colour for single-finish
   *  collections, every finish for per-finish (Prism) ones; none for collections whose colours
   *  are options on the product (Euro Tribeca). */
  colors: string[];
  /** "Framed" / "Frameless". */
  construction?: string;
  /** "Shaker", "Raised panel", "Recessed panel", "Flat panel", "Slab". */
  style?: string;
  /** "Painted", "Stained", "Woodgrain", "Matte", "High gloss" (a collection can have several). */
  finishTypes: string[];
}

// The style family from merch.door_style ("Shaker Partial Overlay" → "Shaker"), else from the
// spec's door line (Prism carries no door_style).
function styleOf(doorStyle: string | undefined, specHtml: string): string | undefined {
  const merch = (doorStyle ?? '').trim();

  if (/^shaker/i.test(merch)) return 'Shaker';
  if (/^raised/i.test(merch)) return 'Raised panel';
  if (/^recessed/i.test(merch)) return 'Recessed panel';
  if (/^slab/i.test(merch)) return 'Slab';

  const door = /Door\/Drawer Front:\s*([^<]*)/i.exec(specHtml)?.[1] ?? '';

  if (/reversed raised/i.test(door)) return 'Flat panel';
  if (/raised/i.test(door)) return 'Raised panel';
  if (/recessed/i.test(door)) return 'Shaker';

  return undefined;
}

// The card title: the door style in black and, on a single-colour collection, its finish in red
// ("AVON" + "PAINTED WHITE", "BEACON HILL" + "PAINTED WHITE"). Multi-colour collections show no
// finish; their swatches and "Choose from N colors" say it (EK's sheet, 10 Dec 2026).
function cardTitle(
  name: string,
  colorIds: string[],
  colorNames: Map<string, string>,
): { doorStyle: string; finish?: string } {
  const finish = colorIds.length === 1 ? colorNames.get(colorIds[0] ?? '') : undefined;

  return { doorStyle: shortCollectionName(name, finish ? [finish] : []), finish };
}

// Finish families from the spec's Finish line.
function finishTypesOf(specHtml: string): string[] {
  const finish = /Finish:\s*([^<]*)/i.exec(specHtml)?.[1] ?? '';
  const types: string[] = [];

  if (/painted/i.test(finish)) types.push('Painted');
  if (/high gloss/i.test(finish)) types.push('High gloss');
  if (/matte/i.test(finish)) types.push('Matte');
  if (/woodgrain|wood-look/i.test(finish)) types.push('Woodgrain');
  if (types.length === 0 && finish.trim() !== '') types.push('Stained');

  return types;
}

// Product-line filter on the Assembled / RTA listings. Options are the lines present among the
// collections sold in that program, in this order (Arun's), so RTA shows only Star and Euro Max.
const CABINET_LINE_ORDER = ['Star', 'Prism', 'Euro Value', 'Euro Max'];

export interface CabinetLineOption {
  label: string;
  slug: string;
  /** Collections in this line for the program. */
  count: number;
}

/** URL slug for a product line name: "Euro Max" -> "euro-max". */
export function cabinetLineSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** The product lines present in a set of collections, ordered for the filter. */
export function cabinetLineOptions(lines: CabinetLine[]): CabinetLineOption[] {
  const present = new Set(lines.map((line) => line.productLine).filter((n): n is string => !!n));
  const ordered = [
    ...CABINET_LINE_ORDER.filter((n) => present.has(n)),
    ...[...present].filter((n) => !CABINET_LINE_ORDER.includes(n)).sort(),
  ];

  return ordered.map((label) => ({
    label,
    slug: cabinetLineSlug(label),
    count: lines.filter((line) => line.productLine === label).length,
  }));
}

/** Collections in the selected line (slug), or all of them when no line is selected. */
export function filterCabinetLines(lines: CabinetLine[], slug: string | null): CabinetLine[] {
  if (!slug) return lines;

  return lines.filter((line) => line.productLine && cabinetLineSlug(line.productLine) === slug);
}

function parseJson<T>(value: string | undefined): T | undefined {
  if (value == null || value === '') return undefined;

  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

// Which photo the card's cover is, for its alt text.
function cardCoverKind(cover: string | undefined, named: { kitchen?: string }): 'kitchen' | 'door' {
  return cover != null && cover === named.kitchen ? 'kitchen' : 'door';
}

// Audience-aware card imagery. Gallery order is [door-sample, …, kitchen] (image 1 = door sample,
// last image = kitchen). Homeowners get the aspirational kitchen as the cover with the door sample
// revealed on hover; contractors get the door sample straight up with no hover flourish.
function pickCardImages(
  { door: doorSample, kitchen }: { door?: string; kitchen?: string },
  audience: 'homeowner' | 'pro',
): { cover?: string; hover?: string; containCover?: boolean } {
  if (audience === 'homeowner' && kitchen) {
    // Kitchen is a lifestyle shot — fill the card (object-cover).
    return { cover: kitchen, hover: doorSample };
  }

  // Contractor (or homeowner with no kitchen image): door-sample cover — contain it so the whole
  // sample is visible (not cropped).
  return { cover: doorSample, hover: undefined, containCover: true };
}

interface FinishPhotos {
  door_image?: string;
  kitchen_image?: string;
  images?: string[];
}

// The card's door / kitchen photos. Named photos (media.door_image / media.kitchen_image) win;
// older seeds fall back to the gallery convention (first = door sample, last = kitchen). On a
// per-finish (Prism) collection the default finish's photos come first (the colour the collection
// page opens on), else the first finish that has any.
function collectionCardPhotos({
  mediaValue,
  gallery,
  byFinish,
  defaultColor,
  preferredFinishes = [],
}: {
  mediaValue: (key: string) => string | undefined;
  gallery: string[];
  byFinish: Record<string, FinishPhotos>;
  defaultColor?: string;
  /** Colours to show before the collection's own default (LISTING_FINISHES on per-finish cards). */
  preferredFinishes?: string[];
}): { door?: string; kitchen?: string; finish?: string } {
  const hasPhotos = (n: string) => Boolean(byFinish[n]?.kitchen_image || byFinish[n]?.door_image);
  const finishName =
    preferredFinishes.find(hasPhotos) ??
    (defaultColor && byFinish[defaultColor] ? defaultColor : Object.keys(byFinish).find(hasPhotos));
  const finishEntry = finishName ? byFinish[finishName] : undefined;
  const hasNamedSlots = Boolean(mediaValue('door_image') || mediaValue('kitchen_image'));
  const legacyKitchen = !hasNamedSlots && gallery.length > 1 ? gallery.at(-1) : undefined;

  return {
    // The colour the card's photos show, so its Order sample can be that colour's sample.
    finish: finishName,
    door:
      finishEntry?.door_image || finishEntry?.images?.[0] || mediaValue('door_image') || gallery[0],
    kitchen:
      finishEntry?.kitchen_image ||
      finishEntry?.images?.[1] ||
      mediaValue('kitchen_image') ||
      legacyKitchen,
  };
}

// The card's "Order sample": the sample of the colour its photos show (sample.by_finish, one
// product per Prism colour), else the collection's sample.order_sample, resolved on the channel
// (a hidden sample gives no link) with that colour preselected where the product has it. The
// caller falls back to the collection page when nothing links.
function cardSampleHref(
  sampleValue: (key: string) => string | undefined,
  /** The colour the card's photos show, else the collection's default colour. */
  photoFinish: string | undefined,
  defaultColor: string | undefined,
): Promise<string | undefined> {
  const finish = photoFinish ?? defaultColor ?? null;

  return sampleHrefFor(
    sampleForFinish(
      parseJson<SampleInfo>(sampleValue('order_sample')),
      parseJson<SamplesByFinish>(sampleValue('by_finish')),
      finish,
    ),
    finish,
  );
}

/**
 * Fetch the cabinet lines (child categories of Cabinets) with the pricing/delivery/sample data for
 * the given program (Assembled or RTA), shaped for the CabinetLines section. Card imagery is
 * audience-aware (see pickCardImages).
 */
export const getCabinetLines = cache(async (program: CabinetProgram): Promise<CabinetLine[]> => {
  const audience = await getAudienceMode();
  const [{ data }, table] = await Promise.all([
    client.fetch({
      document: CabinetLinesQuery,
      variables: { rootEntityId: CABINETS_CATEGORY_ID },
      fetchOptions: { next: { revalidate } },
    }),
    getTenByTenTable(),
  ]);
  // The 10x10 "from" price per collection and program, summed live from the catalog.
  const fromPrices = fromPricesByCollection(table);

  const root = data.site.categoryTree.find((c) => c.entityId === CABINETS_CATEGORY_ID);
  const children = root?.children ?? [];
  const names = await getAttributeNames();
  const lineNames = names.productLines;

  const lines = await Promise.all(
    children.map(async (child): Promise<CabinetLine | null> => {
      const { data: mf } = await client.fetch({
        document: CabinetLineMetafieldsQuery,
        variables: { entityId: child.entityId },
        fetchOptions: { next: { revalidate } },
      });

      const cat = mf.site.category;

      // merch.info.active is the admin's on/off switch (cabinet-admin > Collections). Off means
      // the collection is left out of every list built from this function; missing means on.
      const merchInfo = parseJson<{ door_style?: string; active?: boolean }>(
        cat?.merch.edges?.find((e) => e.node.key === 'info')?.node.value,
      );

      if (merchInfo?.active === false) {
        return null;
      }

      // The collection's lowest live 10x10 for this program (see lib/estimator/live-prices.ts).
      const pricing = fromPrices.get(child.path.split('/').filter(Boolean).pop() ?? '')?.[program];

      // fulfillment.delivery = { rta: "2 Weeks", assembled: "3 Weeks" }
      const deliveryRaw = cat?.fulfillment.edges?.find((e) => e.node.key === 'delivery')?.node
        .value;
      const delivery = parseJson<Record<string, string>>(deliveryRaw)?.[program];

      // Carry the program in the URL so the collection detail page scopes its grid + header to
      // the same program (Assembled / RTA) the visitor came from.
      const href = collectionProgramPath(child.path, program);

      // spec.info.product_line_id -> master-list name ("Star", "Prism", …) for the line filter.
      const specRaw = cat?.spec.edges?.find((e) => e.node.key === 'info')?.node.value;
      const spec = parseJson<{
        product_line_id?: string;
        construction_id?: string;
        color_ids?: string[];
        default_color_id?: string;
      }>(specRaw);
      const productLine = spec?.product_line_id ? lineNames.get(spec.product_line_id) : undefined;
      const value = (ns: 'merch' | 'finishes' | 'content', key: string) =>
        cat?.[ns].edges?.find((e) => e.node.key === key)?.node.value;
      // Per-finish (Prism) collections keep their photos per finish.
      const byFinish =
        parseJson<
          Record<
            string,
            FinishPhotos & { assembled?: { price?: string }; rta?: { price?: string } }
          >
        >(value('finishes', 'by_finish')) ?? {};
      const perFinish = isPerFinish(byFinish);

      // media.images = [door-sample, …, kitchen]. Cover + hover are chosen by audience.
      const mediaValue = (key: string) =>
        cat?.media?.edges?.find((e) => e.node.key === key)?.node.value;
      const gallery = (parseJson<string[]>(mediaValue('images')) ?? []).filter(
        (u): u is string => typeof u === 'string' && u !== '',
      );
      const defaultColor = spec?.default_color_id
        ? names.colors.get(spec.default_color_id)
        : undefined;
      const named = collectionCardPhotos({
        mediaValue,
        gallery,
        byFinish,
        defaultColor,
        preferredFinishes: perFinish ? LISTING_FINISHES : [],
      });
      const { cover, hover, containCover } = pickCardImages(named, audience);
      const mainSrc = cover ?? child.image?.url; // fall back to native BC category image
      // The cover is the kitchen (homeowners) or the door sample (pros, or no kitchen photo);
      // the hover image, when there is one, is the door sample.
      const altFor = (kind: 'kitchen' | 'door') =>
        collectionImageAlt({ collection: child.name, finish: named.finish, kind });
      const image = mainSrc
        ? { src: mainSrc, alt: altFor(cardCoverKind(cover, named)) }
        : undefined;
      const hoverImage = hover ? { src: hover, alt: altFor('door') } : undefined;

      // Filter-panel facets: colours (see CabinetLineFacets), construction, style, finish types.
      const colorIds = spec?.color_ids ?? [];
      const colorPick = perFinish || colorIds.length === 1 ? colorIds : [];
      const specHtml =
        Object.values(
          parseJson<Record<string, string>>(value('content', 'spec_by_program')) ?? {},
        ).find((html) => html !== '') ?? '';
      const facets: CabinetLineFacets = {
        colors: colorPick.map((id) => names.colors.get(id)).filter((n): n is string => n != null),
        construction: spec?.construction_id
          ? names.constructions.get(spec.construction_id)
          : undefined,
        style: styleOf(merchInfo?.door_style, specHtml),
        finishTypes: finishTypesOf(specHtml),
      };

      const sampleUrl = await cardSampleHref(
        (key) => cat?.sample.edges?.find((e) => e.node.key === key)?.node.value,
        named.finish,
        defaultColor,
      );

      // Multi-colour collections: the colours as swatches for the card ("Choose from 10 colors").
      // Per-finish lines (Prism) and lines that keep colour as a product option (Euro Max / Euro
      // Value, 7–52 colours) both get the row; a single-colour line's colour is in its name.
      const finishSwatches =
        colorIds.length > 1
          ? colorIds
              .map((id) => ({
                name: names.colors.get(id) ?? '',
                hex: names.colorHex.get(id) ?? '',
              }))
              .filter((c) => c.name !== '')
          : undefined;

      // Each colour's own photos by finish name, for any collection that has them: the per-finish
      // lines (Prism) and the in-page ones (Euro Max / Euro Value, whose by_finish carries a
      // kitchen and a door render per colour), so the estimator can show the picked colour.
      const finishPhotoMap = (pick: (photos: FinishPhotos) => string | undefined) => {
        const entries = Object.entries(byFinish).flatMap(([finish, photos]) => {
          const src = pick(photos);

          return src ? [[finish, src] as const] : [];
        });

        return entries.length > 0 ? Object.fromEntries(entries) : undefined;
      };
      const finishKitchens = finishPhotoMap((photos) => photos.kitchen_image || photos.images?.[1]);
      const finishDoors = finishPhotoMap((photos) => photos.door_image || photos.images?.[0]);

      return {
        productLine,
        facets,
        finishKitchens,
        finishDoors,
        finishSwatches,
        entityId: child.entityId,
        name: child.name,
        ...cardTitle(child.name, colorIds, names.colors),
        href,
        image,
        // A door render with its own margin fills the card (see door-photo.ts).
        containCover: (containCover ?? false) && !doorHasOwnMargin(cover),
        hoverImage,
        photos: named,
        price: pricing?.price,
        strikePrice: pricing?.strikePrice,
        emiText: pricing?.emiText,
        deliveryTime: delivery,
        orderSampleHref: sampleUrl || href,
      };
    }),
  );

  // Inactive collections (null above) are gone everywhere. A collection with no live 10x10 for
  // this program isn't sold in it (its cabinets don't exist in that program, e.g. Prism is
  // Assembled only), so it stays off that program's listing rather than showing a card with no
  // price.
  return lines.filter((line): line is CabinetLine => line?.price != null && line.price !== '');
});

// Program-wide FAQ shown on the /cabinets/* listing listing pages (one FAQ per program, not per
// collection). Stored on the Cabinets parent (863) as faq.by_program = { assembled, rta } — the
// same shape the per-collection editor uses, but authored on the parent category.
const CabinetProgramFaqQuery = graphql(`
  query CabinetProgramFaqQuery($entityId: Int!) {
    site {
      category(entityId: $entityId) {
        faq: metafields(namespace: "faq") {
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

interface FaqSide {
  headline?: string;
  items?: Array<{ q?: string; a?: string }>;
}

/** The program-wide FAQ (Assembled or RTA) for the cabinet shop pages, or null when none authored. */
export const getCabinetProgramFaq = cache(
  async (program: CabinetProgram): Promise<CabinetFaqData | null> => {
    const { data } = await client.fetch({
      document: CabinetProgramFaqQuery,
      variables: { entityId: CABINETS_CATEGORY_ID },
      fetchOptions: { next: { revalidate } },
    });

    const raw = data.site.category?.faq.edges?.find((e) => e.node.key === 'by_program')?.node.value;
    const side = parseJson<Partial<Record<CabinetProgram, FaqSide>>>(raw)?.[program];

    if (!side) return null;

    const items = (side.items ?? [])
      .map((it) => ({ q: (it.q ?? '').trim(), a: (it.a ?? '').trim() }))
      .filter((it) => it.q !== '' || it.a !== '');

    if (items.length === 0) return null;

    return { headline: side.headline?.trim() || 'Frequently Asked Questions', items };
  },
);
