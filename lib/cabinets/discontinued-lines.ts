// Cabinet lines EK has discontinued. Their products are off the Catalyst channel, so the old
// store's product URLs (every one carries the line name as its first word, e.g.
// /barcelona-ready-to-assemble-12-in-w-...-in-painted-white/), the collection URLs under
// /cabinets/<program>-cabinets/<line> and the bare /cabinets/<line> path would all be 404s.
// Instead the proxy sends them to the matching listing page (SEO team's canonical audit,
// 27 Dec 2026): RTA URLs to the RTA listing, everything else to the Assembled listing.
// A line whose BigCommerce category is still visible keeps its collection page; only URLs
// that would otherwise be 404s reach this rule.
const DISCONTINUED_LINES = ['barcelona', 'brunswick', 'rochelle'];

const RTA_LISTING = '/cabinets/rta-cabinets';
const ASSEMBLED_LISTING = '/cabinets/assembled-cabinets';

const PROGRAM_PATH = /^\/cabinets\/(assembled|rta)-cabinets\/([^/]+)\/?$/;
const CATEGORY_PATH = /^\/cabinets\/([^/]+)\/?$/;
const PRODUCT_PATH = /^\/([^/]+)\/?$/;

const lineOf = (slug: string) =>
  DISCONTINUED_LINES.find((line) => slug === line || slug.startsWith(`${line}-`));

const isRtaSlug = (slug: string) => /(^|-)ready-to-assemble(-|$)|(^|-)rta(-|$)/.test(slug);

// The listing page a 404 path for a discontinued line should redirect to, or null when the path
// has nothing to do with those lines.
export function discontinuedLineRedirect(pathname: string): string | null {
  const programMatch = PROGRAM_PATH.exec(pathname);

  if (programMatch) {
    const [, program, programSlug = ''] = programMatch;

    if (!lineOf(programSlug)) return null;

    return program === 'rta' ? RTA_LISTING : ASSEMBLED_LISTING;
  }

  const categoryMatch = CATEGORY_PATH.exec(pathname);

  if (categoryMatch) {
    return lineOf(categoryMatch[1] ?? '') ? ASSEMBLED_LISTING : null;
  }

  const productMatch = PRODUCT_PATH.exec(pathname);
  const slug = productMatch?.[1] ?? '';

  if (!lineOf(slug)) return null;

  return isRtaSlug(slug) ? RTA_LISTING : ASSEMBLED_LISTING;
}
