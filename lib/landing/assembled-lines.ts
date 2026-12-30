import { type CabinetLine } from '@/vibes/soul/sections/cabinet-lines';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';

export interface LandingLine {
  line: CabinetLine;
  type: 'framed' | 'frameless';
}

// The collections the assembled-cabinets landing page features, in its order (Barcelona, on the
// old page, is discontinued and left out; Northampton Walnut makes the sixth framed card, Arun
// 30 Dec 2026). Matched to the live assembled lines by collection
// slug, so the card, photo and 10×10 price are the ones the /cabinets/assembled-cabinets listing
// shows; a slug with no live line is skipped.
const FEATURED = [
  'avon',
  'lexington',
  'derry-stratus',
  'dover',
  'dublin',
  'northampton',
  'euro-max-eden',
  'euro-max-madison',
  'euro-value-manhattan-pm',
  'euro-max-tribeca-a',
  'euro-max-tribeca-b',
  'euro-max-tribeca-c',
];

const slugOf = (href: string) => href.replace(/\/+$/, '').split('/').pop() ?? '';

export async function getLandingAssembledLines(): Promise<LandingLine[]> {
  const lines = await getCabinetLines('assembled');
  const bySlug = new Map(lines.map((line) => [slugOf(line.href), line]));

  return FEATURED.flatMap((slug) => {
    const line = bySlug.get(slug);

    if (!line) return [];

    const construction = line.facets?.construction ?? '';
    const type: LandingLine['type'] =
      /frameless/i.test(construction) || slug.startsWith('euro-') ? 'frameless' : 'framed';

    return [{ line, type }];
  });
}
