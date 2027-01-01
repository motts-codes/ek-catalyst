// Tidies a blog post's WYSIWYG HTML for the post page and extracts a table of contents.
//
// The posts were written in the control panel editor with their section titles as bold
// paragraphs (`<p><strong>Title</strong></p>`) rather than headings. For the page those become
// real `<h2>`s with anchor ids, so the "On this page" list can link to them and assistive tech
// gets a proper outline. Empty paragraphs and empty `<strong>` runs the editor leaves behind are
// dropped, and any `<h1>` inside the body steps down to `<h2>` (the page already has its h1).
// Scripts pasted into the body (the SEO team's FAQPage JSON-LD) are removed and their questions
// returned as data, so the page emits one well-formed FAQPage itself.

export interface TocItem {
  id: string;
  text: string;
}

export interface BlogFaqItem {
  q: string;
  a: string;
}

export interface PreparedBlogPost {
  html: string;
  toc: TocItem[];
  /** The post's FAQ, for FAQPage markup emitted by the page (empty when the post has none). */
  faq: BlogFaqItem[];
}

const EMPTY_STRONG = /<strong>\s*<\/strong>/gi;
const EMPTY_PARAGRAPH = /<p(?:\s[^>]*)?>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi;
// A paragraph whose only content is one or more <strong> runs (the editor splits a title into
// several when it was typed in pieces).
const BOLD_PARAGRAPH = /<p(?:\s[^>]*)?>\s*((?:<strong>[^<]*<\/strong>\s*)+)<\/p>/gi;
const STRONG_TEXT = /<strong>([^<]*)<\/strong>/gi;
const BODY_H1 = /<(\/?)h1(\s[^>]*)?>/gi;
// Any script the editor let through. The SEO team pastes FAQPage JSON-LD into post bodies (often
// as a bare <script>, sometimes malformed); it is read here and re-emitted from code, never shipped.
const SCRIPT = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;
// A Question/Answer pair as it sits in the pasted JSON, for scripts JSON.parse rejects (a
// missing bracket, two objects run together, a stray </p> inside a value).
const JSON_QA =
  /"name"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"acceptedAnswer"\s*:\s*\{\s*"@type"\s*:\s*"Answer"\s*,\s*"text"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
const FAQ_HEADING =
  /<h[23](?:\s[^>]*)?>(?:(?!<\/h[23]>)[\s\S])*?(?:faq|frequently asked)[\s\S]*?<\/h[23]>/i;
// The blocks a visible FAQ section is made of: an <h3> question, a paragraph, or a list item. A
// paragraph or list item that opens with a bold run (or an <h3>) is a question; its answer may
// follow a <br> in the same block. So is a paragraph that opens "1. Question<br>Answer".
const FAQ_BLOCK = /<(h3|p|li)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
const BOLD_OPENER =
  /^\s*<(strong|b|h3)(?:\s[^>]*)?>([\s\S]*?)<\/\1>\s*(?:<br(?:\s[^>]*)?\/?>)?\s*([\s\S]*)$/i;
const NUMBERED_OPENER = /^\s*((?:q\s*)?\d+[.)][^<]*?)\s*<br(?:\s[^>]*)?\/?>\s*([\s\S]*)$/i;
// "Q1.", "Q:", "Question 2:", "3)" ahead of a question; a bold "A:" that merely labels an answer.
const QUESTION_LABEL = /^(?:q(?:uestion)?\s*)?\d*\s*[:.)]\s*/i;
const ANSWER_LABEL = /^a(?:nswer)?\s*[:.]?$/i;
const ANSWER_PREFIX = /^a(?:nswer)?\s*\d*\s*[:.]\s*/i;
const BR = /<br(?:\s[^>]*)?\/?>/i;
const H2 = /<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi;
const TAGS = /<[^>]+>/g;

const decode = (text: string) =>
  text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&eacute;/g, 'é')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

const slugify = (text: string) =>
  decode(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'section';

const plain = (raw: string) => decode(raw.replace(TAGS, ''));

// A JSON string literal's body ("It\u2019s \"fine\"") as text; the raw body when it will not parse.
function unescapeJson(body: string): string {
  try {
    const parsed: unknown = JSON.parse(`"${body}"`);

    return typeof parsed === 'string' ? parsed : body;
  } catch {
    return body;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// Question/Answer pairs from parsed FAQPage JSON (one node or a @graph of them).
function pairsFromJson(value: unknown): BlogFaqItem[] {
  if (Array.isArray(value)) return value.flatMap(pairsFromJson);
  if (!isRecord(value)) return [];

  if (value['@type'] === 'Question') {
    const answer = value.acceptedAnswer;
    const q = typeof value.name === 'string' ? plain(value.name) : '';
    const a = isRecord(answer) && typeof answer.text === 'string' ? plain(answer.text) : '';

    return q && a ? [{ q, a }] : [];
  }

  return [
    ...pairsFromJson(value.mainEntity),
    ...pairsFromJson(value['@graph']),
    ...pairsFromJson(value.itemListElement),
  ];
}

// The pairs in one pasted script: parsed when the JSON is sound, salvaged pair by pair when not.
function pairsFromScript(body: string): BlogFaqItem[] {
  const trimmed = body.trim();

  if (!/FAQPage|Question/.test(trimmed)) return [];

  try {
    return pairsFromJson(JSON.parse(trimmed));
  } catch {
    return Array.from(trimmed.matchAll(JSON_QA)).flatMap(([, q = '', a = '']) => {
      const item = { q: plain(unescapeJson(q)), a: plain(unescapeJson(a)) };

      return item.q && item.a ? [item] : [];
    });
  }
}

// Visible Q&A under the post's FAQ heading, for posts that carry no pasted script. Questions are
// <h3>s or bold paragraphs ("1. Which faucet…"); the answer is the rest of that paragraph and the
// plain paragraphs after it, up to the next question or the next <h2>.
function pairsFromHeadings(html: string): BlogFaqItem[] {
  const heading = FAQ_HEADING.exec(html);

  if (!heading) return [];

  const after = html.slice(heading.index + heading[0].length);
  const end = after.search(/<h2(?:\s[^>]*)?>/i);
  const section = end === -1 ? after : after.slice(0, end);
  const items: BlogFaqItem[] = [];
  let current: BlogFaqItem | null = null;

  Array.from(section.matchAll(FAQ_BLOCK)).forEach(([, tag = '', inner = '']) => {
    const question = questionIn(tag, inner);

    if (question) {
      current = question;
      items.push(current);
    } else if (current) {
      current.a = `${current.a} ${plain(inner)}`.trim();
    }
  });

  return items.filter((item) => item.q !== '' && item.a !== '');
}

// The question (and any answer sharing its block) a FAQ block opens with, or null for an answer.
function questionIn(tag: string, inner: string): BlogFaqItem | null {
  if (tag.toLowerCase() === 'h3') return { q: plain(inner).replace(QUESTION_LABEL, ''), a: '' };

  // Editors leave empty bold runs ("<strong> </strong>") ahead of the real question.
  const opener = BOLD_OPENER.exec(inner.replace(EMPTY_STRONG, ''));

  if (opener) {
    // "<strong>Q1. Question<br />A1. </strong>Answer": the bold run may hold the answer's label too.
    const [labelRaw = '', ...labelRest] = (opener[2] ?? '').split(BR);
    const label = plain(labelRaw);
    const rest =
      `${plain(labelRest.join(' ')).replace(ANSWER_PREFIX, '')} ${plain(opener[3] ?? '')}`.trim();

    // "<b>A:</b> the answer" and "<b>No.</b> Never let water sit…" are answers, not questions: a
    // question ends in "?", carries a "1." / "Q:" label, or is the whole block.
    if (ANSWER_LABEL.test(label)) return null;
    if (!label.endsWith('?') && !QUESTION_LABEL.exec(label)?.[0] && rest !== '') return null;

    return { q: label.replace(QUESTION_LABEL, ''), a: rest };
  }

  const numbered = tag.toLowerCase() === 'p' ? NUMBERED_OPENER.exec(inner) : null;

  if (numbered) {
    return { q: plain(numbered[1] ?? '').replace(QUESTION_LABEL, ''), a: plain(numbered[2] ?? '') };
  }

  return null;
}

function uniqueFaq(items: BlogFaqItem[]): BlogFaqItem[] {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = item.q.toLowerCase();

    if (seen.has(key)) return false;
    seen.add(key);

    return true;
  });
}

// Lifts every <script> out of the body. The FAQ it finds in them (or, failing that, in the visible
// FAQ section) comes back as data for the page's own FAQPage markup.
export function extractBlogFaq(html: string): { html: string; faq: BlogFaqItem[] } {
  const scripts: string[] = [];
  const stripped = html.replace(SCRIPT, (_match, body: string) => {
    scripts.push(body);

    return '';
  });
  const fromScripts = scripts.flatMap(pairsFromScript);
  const faq = uniqueFaq(fromScripts.length > 0 ? fromScripts : pairsFromHeadings(stripped));

  return { html: stripped, faq };
}

export function prepareBlogPostHtml(html: string): PreparedBlogPost {
  const extracted = extractBlogFaq(html);
  let out = extracted.html.replace(EMPTY_STRONG, '').replace(BODY_H1, '<$1h2$2>');

  out = out.replace(BOLD_PARAGRAPH, (_match, runs: string) => {
    const text = decode(
      Array.from(runs.matchAll(STRONG_TEXT))
        .map((m) => m[1] ?? '')
        .join(''),
    );

    // Not a title if it is empty or runs on like a sentence.
    if (text === '' || text.length > 90) return _match;

    return `<h2>${text}</h2>`;
  });

  out = out.replace(EMPTY_PARAGRAPH, '');

  const used = new Set<string>();
  const toc: TocItem[] = [];

  out = out.replace(H2, (_match, attrs: string | undefined, inner: string) => {
    const text = decode(inner.replace(TAGS, ''));
    let id = slugify(text);

    while (used.has(id)) id = `${id}-2`;
    used.add(id);
    toc.push({ id, text });

    const rest = (attrs ?? '').replace(/\sid=("|')[^"']*\1/i, '');

    return `<h2 id="${id}"${rest}>${inner}</h2>`;
  });

  return { html: out, toc, faq: extracted.faq };
}
