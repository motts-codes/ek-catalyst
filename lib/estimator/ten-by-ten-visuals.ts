import type { CabinetLine } from '@/vibes/soul/sections/cabinet-lines';
import type { CabinetPaletteColor } from '~/lib/cabinets/cabinet-collection';
import { LINE_SAMPLE_COLLECTIONS } from '~/lib/cabinets/cabinets-hub-content';

import { type LineId, LINES } from './ten-by-ten';
import { TEN_BY_TEN_ROWS } from './ten-by-ten-prices';

/** A picture for the estimator, resolved from the live cabinet collections. */
export interface Picture {
  src: string;
  alt: string;
}

/** The imagery the estimator shows: a kitchen per line, a door sample per door style, a swatch
 *  per color. Built on the server from the cabinet collections (see buildEstimatorVisuals). */
export interface EstimatorVisuals {
  lines: Partial<Record<LineId, Picture>>;
  /** Keyed by `${lineId}:${door}`. */
  doors: Record<string, Picture>;
  /** The kitchen photo of the collection a door style lives in, keyed like `doors`. */
  kitchens: Record<string, Picture>;
  /** A finish's own kitchen photo (Prism), keyed by `${lineId}:${door}|${color}`. */
  finishKitchens: Record<string, Picture>;
  /** Keyed by the workbook's color name: Prism's measured hexes, and the master-list hex (and
   *  swatch image, for a laminate decor) of any other finish the list names, matched by name. */
  colors: Record<string, { hex: string; image?: string }>;
}

export const doorKey = (line: LineId, door: string) => `${line}:${door}`;
export const finishKey = (line: LineId, door: string, color: string) =>
  `${doorKey(line, door)}|${color}`;

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');

// A colour name as a comparison key: lower-case, accents and punctuation dropped, so the
// workbook's "Après-Ski" meets the master list's "Apres Ski" and "River Rock" meets "Riverrock".
const colorKey = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

// Workbook names that are a different name for a master-list colour, by key.
const COLOR_ALIASES: Record<string, string> = {
  chocolatepear: 'chocolatepeartree',
};

// The master-list hex for a workbook colour name: the same name, an alias, or the longest
// master-list name the workbook name starts with ("CARTE BLANCHE HIGH GLOSS - 1S (HG115-1S)" is
// Carte Blanche High Gloss). Short names never prefix-match, so "Black" cannot claim "Black Tie".
interface PaletteSwatch {
  hex: string;
  image?: string;
}

function paletteSwatchFor(
  name: string,
  palette: Map<string, PaletteSwatch>,
): PaletteSwatch | undefined {
  const key = colorKey(name);
  const exact = palette.get(key) ?? palette.get(COLOR_ALIASES[key] ?? '');

  if (exact) return exact;

  let best: { key: string; swatch: PaletteSwatch } | undefined;

  palette.forEach((swatch, paletteKey) => {
    if (paletteKey.length >= 10 && key.startsWith(paletteKey)) {
      if (!best || paletteKey.length > best.key.length) best = { key: paletteKey, swatch };
    }
  });

  return best?.swatch;
}

// The door sample and the kitchen photo of a collection. `photos` carries both whatever the
// audience; older callers without it are read off the card images (contractors get the door as
// the cover and no kitchen, homeowners get the kitchen with the door on hover).
function photosOf(line: CabinetLine): { door?: string; kitchen?: string } {
  if (line.photos) return line.photos;
  if (line.containCover) return { door: line.image?.src, kitchen: line.hoverImage?.src };

  return { door: line.hoverImage?.src, kitchen: line.image?.src };
}

// The collection a workbook door style lives in. Star doors are the collection name itself
// ("Avon Painted White" → Avon, "Derry Stratus" → Derry, "Lasalle" → LaSalle); Prism and Euro
// prefix the line ("Prism Avon", "Euro Max Tribeca A").
function collectionFor(
  lines: CabinetLine[],
  lineId: LineId,
  door: string,
): CabinetLine | undefined {
  const want = letters(door);
  const inLine = (names: string[]) => lines.filter((l) => names.includes(l.productLine ?? ''));

  if (lineId === 'star') {
    return inLine(['Star']).find((l) => letters(l.name).startsWith(want));
  }

  if (lineId === 'prism') {
    return inLine(['Prism']).find((l) => letters(l.name) === `prism${want}`);
  }

  return (
    inLine(['Euro Max']).find((l) => letters(l.name) === `euromax${want}`) ??
    inLine(['Euro Value']).find((l) => letters(l.name) === `eurovalue${want}`)
  );
}

// The kitchen each line card shows: the hub's sample collection for the line (a finish's kitchen
// for Prism), else the first collection in the line with a kitchen photo.
function lineKitchen(lines: CabinetLine[], lineId: LineId): Picture | undefined {
  const hubKey = { star: 'Star', prism: 'Prism', euro: 'Euro Max' }[lineId];
  const sample = LINE_SAMPLE_COLLECTIONS[hubKey];
  const sampleLine = lines.find((l) => l.name === sample?.name);
  const fromSample = sample?.finish
    ? sampleLine?.finishKitchens?.[sample.finish]
    : sampleLine && photosOf(sampleLine).kitchen;

  if (fromSample && sampleLine) return { src: fromSample, alt: `A ${sampleLine.name} kitchen` };

  const any = lines.find((l) => photosOf(l).kitchen);
  const kitchen = any ? photosOf(any).kitchen : undefined;

  return any && kitchen ? { src: kitchen, alt: `A ${any.name} kitchen` } : undefined;
}

// Resolves the estimator's pictures from the cabinet collections (assembled + RTA, so a door
// sold in only one program is still found) and, for every colour the workbook names, a hex from
// the cabinet colour master list when it has one. Pure: no fetching here.
export function buildEstimatorVisuals(
  collections: CabinetLine[],
  doorsByLine: Record<LineId, string[]>,
  palette: CabinetPaletteColor[] = [],
): EstimatorVisuals {
  const visuals: EstimatorVisuals = {
    lines: {},
    doors: {},
    kitchens: {},
    finishKitchens: {},
    colors: {},
  };

  LINES.forEach((line) => {
    const kitchen = lineKitchen(collections, line.id);

    if (kitchen) visuals.lines[line.id] = kitchen;

    doorsByLine[line.id].forEach((door) => {
      const collection = collectionFor(collections, line.id, door);
      const doorPhoto = collection ? photosOf(collection).door : undefined;

      if (doorPhoto)
        visuals.doors[doorKey(line.id, door)] = { src: doorPhoto, alt: `${door} door` };

      const kitchenPhoto = collection ? photosOf(collection).kitchen : undefined;

      if (collection && kitchenPhoto) {
        visuals.kitchens[doorKey(line.id, door)] = {
          src: kitchenPhoto,
          alt: `A ${collection.name} kitchen`,
        };
      }

      Object.entries(collection?.finishKitchens ?? {}).forEach(([finish, src]) => {
        visuals.finishKitchens[finishKey(line.id, door, finish)] = {
          src,
          alt: `A ${collection?.name ?? door} kitchen in ${finish}`,
        };
      });

      collection?.finishSwatches?.forEach((swatch) => {
        if (swatch.hex && !visuals.colors[swatch.name])
          visuals.colors[swatch.name] = { hex: swatch.hex };
      });
    });
  });

  // Master-list swatches for the workbook's other colours (the Euro laminates and high-gloss
  // finishes): the hex, plus the swatch image when the list has one (Egger decors are
  // woodgrains, so the image is what shows; the hex sits behind it). A collection's own
  // measured hex above wins.
  const byKey = new Map<string, PaletteSwatch>();

  palette.forEach((c) => {
    if (c.hex && /^#[0-9a-f]{6}$/i.test(c.hex) && !byKey.has(colorKey(c.name)))
      byKey.set(colorKey(c.name), { hex: c.hex, image: c.image || undefined });
  });

  if (byKey.size > 0) {
    new Set(TEN_BY_TEN_ROWS.map((row) => row.color)).forEach((name) => {
      const own = visuals.colors[name];
      const swatch = paletteSwatchFor(name, byKey);

      if (own) {
        // A collection's swatch carries only the hex; the board image still comes from the list
        // (before 2 Dec 2026 every finish a collection named lost its image here).
        if (!own.image && swatch?.image) own.image = swatch.image;

        return;
      }

      if (swatch) visuals.colors[name] = swatch;
    });
  }

  return visuals;
}
