import { type CabinetLine } from '@/vibes/soul/sections/cabinet-lines';
import { colorFamilies } from '~/lib/search/site-matches';

// The gallery wall (/inspiration/gallery): every kitchen photo the collections have, every colour
// of the multi-colour lines included, with the door render for the hover flip and the facets the
// wall filters by. Both programs feed it; a collection sold both ways appears once (Assembled).

export interface WallKitchen {
  id: string;
  /** "Avon Painted White", or "Prism Avon · Lakehouse" for a per-colour photo. */
  name: string;
  collection: string;
  finish?: string;
  line?: string;
  style?: string;
  construction?: string;
  /** Plain colour words the finish answers to: white, grey, wood… */
  colors: string[];
  href: string;
  image: { src: string; alt: string };
  door?: { src: string; alt: string };
  /** Every line this photo stands for ("Euro Max", "Euro Value" share one kitchen). */
  lines: string[];
  /** One link per collection the photo stands for, in line order. */
  links: Array<{ line: string; collection: string; href: string }>;
}

// The colour filter's chips, in display order; a kitchen may sit under several.
export const WALL_COLORS: Array<{ value: string; label: string }> = [
  { value: 'white', label: 'White' },
  { value: 'cream', label: 'Cream & beige' },
  { value: 'grey', label: 'Grey' },
  { value: 'black', label: 'Black' },
  { value: 'brown', label: 'Brown' },
  { value: 'wood', label: 'Wood tones' },
  { value: 'blue', label: 'Blue' },
  { value: 'green', label: 'Green' },
  { value: 'red', label: 'Red' },
];

function colorsOf(finish: string | undefined): string[] {
  if (!finish) return [];

  const words = new Set(colorFamilies(finish).flatMap((family) => family.split(' ')));

  return WALL_COLORS.map((c) => c.value).filter((value) => words.has(value));
}

function kitchenPhoto(line: CabinetLine): string | undefined {
  return line.containCover ? line.hoverImage?.src : line.image?.src;
}

function doorPhoto(line: CabinetLine): string | undefined {
  return line.containCover ? line.image?.src : line.hoverImage?.src;
}

function slugOf(href: string): string {
  return href.replace(/\/+$/, '').split('/').pop() ?? href;
}

function kitchensOf(line: CabinetLine): WallKitchen[] {
  const productLine = line.productLine ?? '';
  const base = {
    collection: line.name,
    line: line.productLine,
    lines: productLine ? [productLine] : [],
    links: [{ line: productLine, collection: line.name, href: line.href }],
    style: line.facets?.style,
    construction: line.facets?.construction,
    href: line.href,
  };
  const finishes = Object.entries(line.finishKitchens ?? {});

  if (finishes.length > 0) {
    return finishes.map(([color, photo]) => {
      const render = line.finishDoors?.[color];

      return {
        ...base,
        id: `${line.entityId}-${color}`,
        name: `${line.name} · ${color}`,
        finish: color,
        colors: colorsOf(color),
        image: { src: photo, alt: `${line.name} kitchen in ${color}` },
        door: render ? { src: render, alt: `${line.name} door in ${color}` } : undefined,
      };
    });
  }

  const src = kitchenPhoto(line);

  if (!src) return [];

  const door = doorPhoto(line);
  const finish = line.finish ?? line.facets?.colors[0];

  return [
    {
      ...base,
      id: String(line.entityId),
      name: finish && !line.name.includes(finish) ? `${line.name} ${finish}` : line.name,
      finish,
      colors: colorsOf(finish),
      image: { src, alt: `Kitchen with ${line.name} cabinets` },
      door: door ? { src: door, alt: `${line.name} cabinet door` } : undefined,
    },
  ];
}

export function galleryWall(assembled: CabinetLine[], rta: CabinetLine[]): WallKitchen[] {
  const seenSlug = new Set<string>();
  const lines = [...assembled, ...rta].filter((line) => {
    const slug = slugOf(line.href);

    if (seenSlug.has(slug)) return false;

    seenSlug.add(slug);

    return true;
  });
  // A photo shared between lines (Euro Max and Euro Value use the same kitchens) is one tile
  // that names both and links to both collections.
  const byPhoto = new Map<string, WallKitchen>();

  lines.flatMap(kitchensOf).forEach((kitchen) => {
    const first = byPhoto.get(kitchen.image.src);

    if (first == null) {
      byPhoto.set(kitchen.image.src, kitchen);

      return;
    }

    first.lines = [...new Set([...first.lines, ...kitchen.lines])];
    first.links = [...first.links, ...kitchen.links];
    first.name = sharedName(first);
  });

  return [...byPhoto.values()];
}

// "Euro Max / Euro Value Eden · Beige Textile": the lines joined, then the rest of the name.
function sharedName(kitchen: WallKitchen): string {
  const rest =
    kitchen.links[0]?.collection.replace(/^(Euro Max|Euro Value)\s+/, '') ?? kitchen.collection;
  const finish = kitchen.finish ? ` · ${kitchen.finish}` : '';

  return `${kitchen.lines.join(' / ')} ${rest}${finish}`;
}
