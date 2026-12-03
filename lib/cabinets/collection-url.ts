// Cabinet collection URLs, one per program (SEO team, 3 Dec 2026):
//
//   /cabinets/assembled-cabinets/avon
//   /cabinets/rta-cabinets/avon
//
// Both are the one BigCommerce category (/cabinets/avon/) seen through a program: the proxy turns
// the program path into the category path plus ?program=, and the page redirects the bare
// category path (and the old ?program= form) to the program path, so each program has exactly
// one indexable URL. The two listing pages (/cabinets/assembled-cabinets, /cabinets/rta-cabinets)
// are the parents, so the trail reads Home > Cabinets > Assembled Cabinets > Avon.

export type CollectionProgram = 'assembled' | 'rta';

const SEGMENT: Record<CollectionProgram, string> = {
  assembled: 'assembled-cabinets',
  rta: 'rta-cabinets',
};

const PROGRAM_PATH = /^\/cabinets\/(assembled|rta)-cabinets\/([a-z0-9][a-z0-9-]*)\/?$/;

// The listing page a program's collections sit under ("/cabinets/rta-cabinets").
export const programListingPath = (program: CollectionProgram) => `/cabinets/${SEGMENT[program]}`;

// "/cabinets/avon/" (or "/cabinets/avon") + "rta" -> "/cabinets/rta-cabinets/avon".
export function collectionProgramPath(categoryPath: string, program: CollectionProgram): string {
  const slug = categoryPath.split('/').filter(Boolean).pop() ?? '';

  return `${programListingPath(program)}/${slug}`;
}

// The program path with search params carried along (finish, type, page...), never `program`.
export function collectionHref(
  categoryPath: string,
  program: CollectionProgram,
  params: Record<string, string | string[] | undefined> = {},
): string {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (key === 'program' || value == null) return;

    (Array.isArray(value) ? value : [value]).forEach((v) => search.append(key, v));
  });

  const query = search.toString();

  return `${collectionProgramPath(categoryPath, program)}${query ? `?${query}` : ''}`;
}

export interface CollectionProgramRoute {
  program: CollectionProgram;
  slug: string;
  // The BigCommerce category path the proxy resolves ("/cabinets/avon").
  categoryPath: string;
}

// Parses a program path; null for anything else (the listing pages themselves included).
export function parseCollectionProgramPath(pathname: string): CollectionProgramRoute | null {
  const match = PROGRAM_PATH.exec(pathname);

  if (!match) return null;

  const program = match[1] === 'rta' ? 'rta' : 'assembled';
  const slug = match[2] ?? '';

  return { program, slug, categoryPath: `/cabinets/${slug}` };
}

// The request header the proxy sets when a page was reached through a program path.
export const COLLECTION_ROUTE_HEADER = 'x-ek-collection-route';
