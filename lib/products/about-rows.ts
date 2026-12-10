// Turns the bold-labelled bullet lists EK writes into "About this item" into label/value rows:
//
//   <ul><li><strong>Custom sizes:</strong> 6" to 36" wide …</li>…</ul>
//
// becomes rows the PDP lays out as a quiet two-column table (label left, value right, a hairline
// between rows). A list converts only when every item starts with a bold label ending in a
// colon; any other list, and the prose around the lists, stays HTML.

import { decode, SpecRow } from './description-specs';

export type AboutSegment = { kind: 'html'; html: string } | { kind: 'rows'; rows: SpecRow[] };

const LIST = /<ul(?:\s[^>]*)?>([\s\S]*?)<\/ul>/gi;
const ITEM = /<li(?:\s[^>]*)?>([\s\S]*?)<\/li>/gi;
const LABELLED = /^\s*<(strong|b)>\s*([^<]*?)\s*:?\s*<\/\1>\s*:?\s*([\s\S]*)$/i;

const text = (html: string) => decode(html.replace(/<[^>]+>/g, ''));
// A value written to follow its label ("Sizes: 6 to 36 wide") reads as a sentence in a cell.
const sentence = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

function rowsOf(listHtml: string): SpecRow[] | null {
  const rows: SpecRow[] = [];
  let item = ITEM.exec(listHtml);

  while (item) {
    const match = LABELLED.exec(item[1] ?? '');

    if (!match) {
      ITEM.lastIndex = 0;

      return null;
    }

    rows.push({ name: text(match[2] ?? ''), value: sentence(text(match[3] ?? '')) });
    item = ITEM.exec(listHtml);
  }

  return rows.length > 0 ? rows : null;
}

export function splitAboutRows(html: string): AboutSegment[] {
  const segments: AboutSegment[] = [];
  let cursor = 0;
  let list = LIST.exec(html);

  while (list) {
    const rows = rowsOf(list[1] ?? '');

    if (rows) {
      const before = html.slice(cursor, list.index);

      if (before.trim() !== '') segments.push({ kind: 'html', html: before });

      segments.push({ kind: 'rows', rows });
      cursor = list.index + list[0].length;
    }

    list = LIST.exec(html);
  }

  const rest = html.slice(cursor);

  if (rest.trim() !== '') segments.push({ kind: 'html', html: rest });

  return segments;
}
