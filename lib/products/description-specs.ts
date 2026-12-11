// Lifts the "Specifications:" block EK's team writes into product descriptions out of the prose
// and into table rows for the Product Information section.
//
// The live-store descriptions follow one shape (679 of 703 Avon products, 29 Nov 2026):
//
//   <intro sentence><br><br><strong>About this item:</strong><br>&bull; …<br>&bull; …<br><br>
//   <strong>Specifications:</strong><br>&bull; Key: Value<br>&bull; Key: Value …
//
// often wrapped in a layout <table>; appliance copy writes the heading as its own paragraph
// followed by a list:
//
//   <p>Specifications:</p><ul><li>Key: Value</li>…</ul>
//
// Everything from the Specifications heading to the end of its block (the list, or the enclosing
// cell/paragraph) becomes rows; the prose before it (minus a redundant "About this item:"
// heading, since the section is titled that) stays as the description. A description without
// the block is returned unchanged.

export interface SpecRow {
  name: string;
  value: string;
}

export interface SplitDescription {
  /** The description HTML with the Specifications block removed. */
  about: string;
  /** "Key: Value" rows parsed from the block, in order. */
  specs: SpecRow[];
}

// Inline heading (<strong>Specifications:</strong>) or a block one (<p>Specifications:</p>, or the
// closets' <h4 id="specifications" class="…"><strong>Specifications</strong></h4>: the tag may
// carry attributes, and the word may sit inside a <strong>). The block form must be tried first:
// treating the closets' heading as inline cut the list at its first </li> and left a stray <h4>.
const INLINE_HEADING = /<(strong|b)>\s*Specifications\s*:?\s*<\/\1>\s*:?/i;
const BLOCK_HEADING =
  /<(p|h[1-6])(?:\s[^>]*)?>\s*(?:<(?:strong|b)>)?\s*Specifications\s*:?\s*(?:<\/(?:strong|b)>)?\s*<\/\1>/i;
const ABOUT_HEADING =
  /(?:<br\s*\/?>\s*)*<(strong|b)>\s*About this item\s*:?\s*<\/\1>\s*:?\s*(?:<br\s*\/?>\s*)*/i;
const BULLET = /^(?:&bull;|&#8226;|•|-|–)\s*/;

export const decode = (s: string) =>
  s
    .replace(/&bull;|&#8226;/g, '•')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

// Rows out of the HTML that follows the Specifications heading.
function parseRows(block: string): SpecRow[] {
  return block
    .split(/<br\s*\/?>|<\/?p>|<\/?li>|<\/?div>/i)
    .map((line) => decode(line.replace(/<[^>]+>/g, '')))
    .map((line) => line.replace(BULLET, '').trim())
    .filter((line) => line !== '')
    .flatMap((line) => {
      const m = /^([^:]{2,60}?)\s*:\s*(.+)$/.exec(line);

      return m?.[1] && m[2] ? [{ name: m[1].trim(), value: m[2].trim() }] : [];
    });
}

export function splitDescriptionSpecs(html: string): SplitDescription {
  const block = BLOCK_HEADING.exec(html);
  const inline = block ? null : INLINE_HEADING.exec(html);
  const heading = block ?? inline;

  if (!heading) return { about: html, specs: [] };

  const start = heading.index;
  const afterHeading = start + heading[0].length;
  const rest = html.slice(afterHeading);
  // A block heading owns the list that follows it; an inline heading runs to the end of its
  // container (a table cell, paragraph or div), else to the end.
  const closer = block ? /<\/(ul|ol)>/i.exec(rest) : /<\/(td|p|div|li|section)>/i.exec(rest);
  const end = closer ? afterHeading + closer.index + (block ? closer[0].length : 0) : html.length;
  const specs = parseRows(html.slice(afterHeading, end));

  if (specs.length === 0) return { about: html, specs: [] };

  // Drop the <br>s and the rule the copy puts right before the heading; they would trail the prose.
  const before = html.slice(0, start).replace(/(?:\s*(?:<br\s*\/?>|<hr[^>]*>)\s*)+$/i, '');
  const about = (before + html.slice(end)).replace(ABOUT_HEADING, '<br />');

  return { about, specs };
}
