import type { CabinetLine } from '@/vibes/soul/sections/cabinet-lines';
import type { CabinetPaletteColor } from '~/lib/cabinets/cabinet-collection';
import { LINE_SAMPLE_COLLECTIONS } from '~/lib/cabinets/cabinets-hub-content';
import { finishLabel } from '~/lib/cabinets/finish-label';

import { doorsFor, type EstimatorRow, type LineId, LINES } from './ten-by-ten';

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
  /** A finish's own kitchen photo, keyed by `${lineId}:${door}|${color}` and, for the Euro
   *  programs, `${lineId}:${program}:${door}|${color}` (programFinishKey). */
  finishKitchens: Record<string, Picture>;
  /** A finish's own door render, keyed like `finishKitchens`. */
  finishDoors: Record<string, Picture>;
  /** The colours a door style comes in TODAY, from its collection, keyed by programKey (Euro
   *  only: the workbook's colour lists lag the collections, which now carry the Egger decors). */
  programColors: Record<string, string[]>;
  /** The collection page for a line + program + door ("Browse the line"), keyed by programKey. */
  collectionHrefs: Record<string, string>;
  /** Door styles that have an active collection; a door without one (Tribeca Shaker while it is
   *  switched off in the admin) is left out of the picker. */
  activeDoors: Partial<Record<LineId, string[]>>;
  /** Keyed by the workbook's color name: Prism's measured hexes, and the master-list hex (and
   *  swatch image, for a laminate decor) of any other finish the list names, matched by name. */
  colors: Record<string, { hex: string; image?: string }>;
}

export const doorKey = (line: LineId, door: string) => `${line}:${door}`;
export const finishKey = (line: LineId, door: string, color: string) =>
  `${doorKey(line, door)}|${color}`;
export const programKey = (line: LineId, program: string | undefined, door: string) =>
  `${line}:${program ?? ''}:${door}`;
export const programFinishKey = (
  line: LineId,
  program: string | undefined,
  door: string,
  color: string,
) => `${programKey(line, program, door)}|${color}`;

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
  program?: string,
): CabinetLine | undefined {
  const want = letters(door);
  const inLine = (names: string[]) => lines.filter((l) => names.includes(l.productLine ?? ''));

  if (lineId === 'star') {
    return inLine(['Star']).find((l) => letters(l.name).startsWith(want));
  }

  if (lineId === 'prism') {
    return inLine(['Prism']).find((l) => letters(l.name) === `prism${want}`);
  }

  // Euro: the Value program's collection for Euro Value, the Max one otherwise; each falls back
  // to the other so a door sold in one of them still has pictures.
  const max = inLine(['Euro Max']).find((l) => letters(l.name) === `euromax${want}`);
  const value = inLine(['Euro Value']).find((l) => letters(l.name) === `eurovalue${want}`);

  return program?.includes('Value') ? (value ?? max) : (max ?? value);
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
// sold in only one program is still found) and, for every colour the price rows name, a hex from
// the cabinet colour master list when it has one. Pure: no fetching here.
export function buildEstimatorVisuals(
  collections: CabinetLine[],
  rows: EstimatorRow[],
  palette: CabinetPaletteColor[] = [],
): EstimatorVisuals {
  const doorsByLine: Record<LineId, string[]> = {
    star: doorsFor(rows, 'star'),
    prism: doorsFor(rows, 'prism'),
    euro: doorsFor(rows, 'euro'),
  };
  const visuals: EstimatorVisuals = {
    lines: {},
    doors: {},
    kitchens: {},
    finishKitchens: {},
    finishDoors: {},
    programColors: {},
    collectionHrefs: {},
    activeDoors: {},
    colors: {},
  };

  LINES.forEach((line) => {
    const kitchen = lineKitchen(collections, line.id);

    if (kitchen) visuals.lines[line.id] = kitchen;

    // Star and Prism read the same collection whatever the program; Euro's programs map to the
    // Euro Max and Euro Value collections, each with its own colours, photos and page.
    const programs = line.variants.length > 0 ? line.variants.map((v) => v.program) : [undefined];
    const active = new Set<string>();

    doorsByLine[line.id].forEach((door) => {
      programs.forEach((program) => {
        const collection = collectionFor(collections, line.id, door, program);

        if (!collection) return;

        active.add(door);
        // The collections are read for the Assembled listing; the RTA programs open the same
        // page scoped to RTA.
        visuals.collectionHrefs[programKey(line.id, program, door)] = /\bRTA\b/.test(program ?? '')
          ? collection.href.replace('/assembled-cabinets/', '/rta-cabinets/')
          : collection.href;

        const doorPhoto = photosOf(collection).door;
        const key = doorKey(line.id, door);

        if (doorPhoto && !visuals.doors[key])
          visuals.doors[key] = { src: doorPhoto, alt: `${door} door` };

        const kitchenPhoto = photosOf(collection).kitchen;

        if (kitchenPhoto && !visuals.kitchens[key]) {
          visuals.kitchens[key] = { src: kitchenPhoto, alt: `A ${collection.name} kitchen` };
        }

        const colours = collection.finishSwatches?.map((swatch) => swatch.name) ?? [];

        if (line.id === 'euro' && colours.length > 1) {
          visuals.programColors[programKey(line.id, program, door)] = colours;
        }

        Object.entries(collection.finishKitchens ?? {}).forEach(([finish, src]) => {
          const picture = { src, alt: `A ${collection.name} kitchen in ${finishLabel(finish)}` };

          visuals.finishKitchens[programFinishKey(line.id, program, door, finish)] = picture;
          visuals.finishKitchens[finishKey(line.id, door, finish)] ??= picture;
        });

        Object.entries(collection.finishDoors ?? {}).forEach(([finish, src]) => {
          const picture = { src, alt: `${door} door in ${finishLabel(finish)}` };

          visuals.finishDoors[programFinishKey(line.id, program, door, finish)] = picture;
          visuals.finishDoors[finishKey(line.id, door, finish)] ??= picture;
        });

        collection.finishSwatches?.forEach((swatch) => {
          if (swatch.hex && !visuals.colors[swatch.name])
            visuals.colors[swatch.name] = { hex: swatch.hex };
        });
      });
    });

    visuals.activeDoors[line.id] = [...active];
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
    const names = new Set([
      ...rows.map((row) => row.color),
      ...Object.values(visuals.programColors).flat(),
    ]);

    names.forEach((name) => {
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
