import { type CabinetLine } from '@/vibes/soul/sections/cabinet-lines';
import { questionId } from '@/vibes/soul/sections/faq-explorer/question-id';
import { FAQ_GROUPS } from '~/lib/pages/faq';
import { SITEMAP } from '~/lib/pages/sitemap';
import { isPageMetaPath, PAGE_META } from '~/lib/seo/page-meta';

// Site matches for the search results page. BigCommerce's product search is "any word, ranked",
// so "white shaker" returns every product with either word and no page or collection at all.
// These matchers read the typed words against our own data (collection door style / finish,
// code pages, FAQ) and require EVERY meaningful word to match, so the strip is precise or absent.

export interface PageMatch {
  title: string;
  description: string;
  href: string;
}

export interface FaqMatch {
  question: string;
  href: string;
}

export interface SiteMatches {
  collections: CabinetLine[];
  pages: PageMatch[];
  faq: FaqMatch[];
}

// Words that carry no meaning for matching ("white shaker cabinets" → white, shaker).
const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'of',
  'for',
  'in',
  'on',
  'to',
  'with',
  'my',
  'your',
  'our',
  'i',
  'is',
  'are',
  'do',
  'does',
  'can',
  'how',
  'what',
  'where',
  'when',
  'you',
  'it',
  'me',
  'cabinet',
  'cabinets',
  'kitchen',
  'kitchens',
  'buy',
  'shop',
  'online',
  'express',
]);

// Spellings and synonyms folded onto the words our data uses.
const SYNONYMS: Record<string, string> = {
  gray: 'grey',
  greys: 'grey',
  grays: 'grey',
  greige: 'grey',
  ivory: 'cream',
  'off-white': 'offwhite',
  offwhite: 'offwhite',
  navy: 'blue',
  burgundy: 'red',
  wine: 'red',
  glossy: 'gloss',
  shiny: 'gloss',
  wooden: 'wood',
  timber: 'wood',
  dark: 'dark',
  charcoal: 'charcoal',
  assemble: 'assembled',
  preassembled: 'assembled',
  'pre-assembled': 'assembled',
  ready: 'rta',
  frameless: 'euro',
  european: 'euro',
  finance: 'financing',
  financed: 'financing',
  loan: 'financing',
  loans: 'financing',
  showrooms: 'showroom',
  store: 'showroom',
  stores: 'showroom',
  location: 'showroom',
  locations: 'showroom',
  sample: 'samples',
  swatch: 'samples',
  swatches: 'samples',
  ship: 'delivery',
  ships: 'delivery',
  shipping: 'delivery',
  deliver: 'delivery',
  delivered: 'delivery',
  deliveries: 'delivery',
  install: 'installation',
  installer: 'installation',
  installers: 'installation',
  return: 'returns',
  refund: 'returns',
  refunds: 'returns',
  guarantee: 'warranty',
  quote: 'estimate',
  quotes: 'estimate',
  price: 'pricing',
  prices: 'pricing',
  cost: 'pricing',
  costs: 'pricing',
};

function normalize(word: string): string {
  const w = word.toLowerCase();

  return SYNONYMS[w] ?? w;
}

// The meaningful words of a search term, synonyms folded, stop words and 1–2 letter words gone.
export function searchTokens(term: string): string[] {
  const words = term
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map(normalize)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  return Array.from(new Set(words));
}

// A haystack matches a token when any of its words starts with the token ("white" ↔ "White",
// "shaker" ↔ "Shaker Partial Overlay", "paint" ↔ "Painted").
function haystackWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .map(normalize)
    .filter(Boolean);
}

function matchesAll(words: string[], tokens: string[]): boolean {
  return tokens.every((token) => words.some((w) => w.startsWith(token)));
}

// Entries whose headline alone carries every token rank above those matched through their body
// (the Showrooms page before pages that merely mention a showroom); several headlines rank in
// order (menu label before page title). Stable within each tier.
function byHeadlineFirst<T>(
  items: T[],
  headlines: Array<(item: T) => string>,
  tokens: string[],
): T[] {
  // Per headline: whole-word matches ("Showrooms" for showroom) beat prefix ones ("showroom
  // appointment" counts too, but after). Lower is better; no headline match = last.
  const tier = (item: T) => {
    const hit = headlines.findIndex((headline) =>
      matchesAll(haystackWords(headline(item)), tokens),
    );

    if (hit === -1) return headlines.length * 200;

    const words = haystackWords(headlines[hit]?.(item) ?? '');
    const exact = tokens.every((token) => words.some((w) => w === token || w === `${token}s`));

    // Ties go to the shorter headline ("Showrooms" before "Book a showroom appointment").
    return (hit * 2 + (exact ? 0 : 1)) * 100 + Math.min(words.length, 99);
  };

  return items
    .map((item, index) => ({ item, index, tier: tier(item) }))
    .sort((a, b) => a.tier - b.tier || a.index - b.index)
    .map(({ item }) => item);
}

// Colour families: the plain words shoppers type, keyed by the finish names EK uses (swatch hexes
// checked 20 Dec 2026). "grey cabinets" reaches Stratus, Driftwood, Fox Grey, Charcoal…
const COLOR_FAMILIES: Array<[RegExp, string]> = [
  [/\bwhite\b|carte blanche|chantilly/i, 'white'],
  [/vanilla|chantilly|morning dew|beige|cappuccino|linen/i, 'cream ivory beige offwhite'],
  [
    /\bgr[ae]y\b|stratus|driftwood|charcoal|carbon|graphite|north wind|midnight sun|hurricane/i,
    'grey',
  ],
  [/\bblack\b|charcoal|carbon|graphite|midnight sun|iron horse/i, 'black'],
  [
    /\bblack\b|charcoal|carbon|graphite|midnight sun|iron horse|espresso|calm sea|eucalyptus|hurricane|forest|marone|brown warmia|wood brown/i,
    'dark',
  ],
  [/\bbrown\b|espresso|caramel|walnut|chestnut|tobacco|marone|honey|iron horse|bordeaux/i, 'brown'],
  [/bordeaux/i, 'red burgundy wine'],
  [/calm sea|lakehouse|hurricane/i, 'blue navy'],
  [/forest|olive|eucalyptus/i, 'green'],
  [
    /\bwood\b|natural|\boak\b|maple|walnut|acacia|\belm\b|chestnut|driftwood|hickory|cherry/i,
    'wood natural grain',
  ],
  [/high gloss/i, 'gloss glossy shiny'],
  [/matte/i, 'matte flat'],
];

// The plain-word families a finish name belongs to ("Painted Stratus" → ["grey"]); also drives the
// gallery wall's colour filter.
export function colorFamilies(colorName: string): string[] {
  return COLOR_FAMILIES.filter(([pattern]) => pattern.test(colorName)).map(([, words]) => words);
}

function collectionWords(line: CabinetLine, program: 'assembled' | 'rta'): string[] {
  const facets = line.facets;
  const colors = [
    line.finish ?? '',
    ...(facets?.colors ?? []),
    // Multi-colour collections carry their colours as swatches ("Black High Gloss").
    ...(line.finishSwatches ?? []).map((swatch) => swatch.name),
    ...Object.keys(line.finishKitchens ?? {}),
  ].filter((name) => name !== '');
  const text = [
    ...colors,
    ...colors.flatMap(colorFamilies),
    line.name,
    line.doorStyle ?? '',
    line.productLine ?? '',
    facets?.style ?? '',
    facets?.construction ?? '',
    ...(facets?.finishTypes ?? []),
    program === 'rta' ? 'rta ready to assemble' : 'assembled',
  ].join(' ');

  return haystackWords(text);
}

function slugOf(href: string): string {
  return href.replace(/\/+$/, '').split('/').pop() ?? href;
}

// Collections whose door style, finish, colours, product line or program match every token. A
// collection sold in both programs appears once: the RTA card when the term asks for RTA, else
// the Assembled one.
export function matchCollections(
  tokens: string[],
  assembled: CabinetLine[],
  rta: CabinetLine[],
  limit = 12,
): CabinetLine[] {
  if (tokens.length === 0) return [];

  const wantsRta = tokens.includes('rta');
  const ordered: Array<[CabinetLine[], 'assembled' | 'rta']> = wantsRta
    ? [
        [rta, 'rta'],
        [assembled, 'assembled'],
      ]
    : [
        [assembled, 'assembled'],
        [rta, 'rta'],
      ];
  const matched = ordered.flatMap(([lines, program]) =>
    lines.filter((line) => matchesAll(collectionWords(line, program), tokens)),
  );
  const seen = new Set<string>();

  return matched
    .filter((line) => {
      const slug = slugOf(line.href);

      if (seen.has(slug)) return false;

      seen.add(slug);

      return true;
    })
    .slice(0, limit);
}

// Pages that never belong in a match list.
const EXCLUDED_PAGES = new Set(['/', '/search', '/sitemap', '/compare']);

// The menu label is the title shown; the SEO title only helps matching.
function pageEntry(link: { label: string; href: string }): PageMatch & { seoTitle: string } {
  const href = link.href.replace(/\/+$/, '') || '/';
  const meta = isPageMetaPath(href) ? PAGE_META[href] : undefined;

  return {
    title: link.label,
    seoTitle: meta?.title ?? '',
    description: meta?.description ?? '',
    href,
  };
}

// Code pages whose sitemap label, title or meta description match every token.
export function matchPages(tokens: string[], limit = 6): PageMatch[] {
  if (tokens.length === 0) return [];

  const seen = new Set<string>();
  const matched = SITEMAP.flatMap((group) => group.links)
    .map((link) => ({ link, page: pageEntry(link) }))
    .filter(({ link, page }) => {
      if (EXCLUDED_PAGES.has(page.href) || seen.has(page.href)) return false;

      seen.add(page.href);

      return matchesAll(
        haystackWords(`${link.label} ${page.seoTitle} ${page.description}`),
        tokens,
      );
    });

  return byHeadlineFirst(matched, [({ link }) => link.label, ({ page }) => page.seoTitle], tokens)
    .map(({ page }) => ({ title: page.title, description: page.description, href: page.href }))
    .slice(0, limit);
}

// FAQ entries whose question or answer match every token, linked to their anchor on /faq.
export function matchFaq(tokens: string[], limit = 5): FaqMatch[] {
  if (tokens.length === 0) return [];

  const matched = FAQ_GROUPS.flatMap((group) => group.items).filter((item) => {
    // Markdown links in answers: keep the link text, drop the URL.
    const answer = item.a.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

    return matchesAll(haystackWords(`${item.q} ${answer}`), tokens);
  });

  return byHeadlineFirst(matched, [(item) => item.q], tokens)
    .map((item) => ({ question: item.q, href: `/faq#${questionId(item.q)}` }))
    .slice(0, limit);
}

// "black cabinets" / "kitchen cabinets in grey": the shopper said cabinets, so matched collections
// may scope the product grid even on a single meaningful word.
export function mentionsCabinets(term: string): boolean {
  return /\b(cabinets?|kitchens?)\b/i.test(term);
}

export function hasSiteMatches(matches: SiteMatches): boolean {
  return matches.collections.length + matches.pages.length + matches.faq.length > 0;
}
