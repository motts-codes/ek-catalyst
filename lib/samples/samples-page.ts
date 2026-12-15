// The /samples shopping page (1 Dec 2026). The door-sample products live in a Samples category in
// the Catalyst tree (891, /samples/) with one child per kind — Quarter Door 892, Door 893, Door &
// Drawer 894 — filled by scripts/live/assign-samples.py from the SKU prefix (QDS / DS / DFS). The
// faceted category page renders the parent; the kind chips narrow its grid in place (?kind=, the
// search scoped to that child's id) rather than opening the child pages, which redirect here
// (Arun, 2 Dec 2026: a true filter that keeps the page and the scroll position). Nothing here
// depends on the ids: the children are found by path in the category tree.
export const SAMPLES_PATH = '/samples/';

export function isSamplesPath(path: string | null | undefined): boolean {
  return path != null && (path === SAMPLES_PATH || path.startsWith(SAMPLES_PATH));
}

export const KIND_PARAM = 'kind';

export type SampleKind = 'quarter-door' | 'door';

// The kind chips above the grid: "All samples" shows every listed kind, each chip one kind. The
// kind is also the child category's path slug. Door-and-drawer samples (894) are deliberately not
// listed (Arun, 2 Dec 2026: not required on this page); they stay purchasable through search and
// their own product pages.
export const SAMPLE_KINDS: ReadonlyArray<{ label: string; kind: SampleKind | null }> = [
  { label: 'All samples', kind: null },
  { label: 'Quarter door', kind: 'quarter-door' },
  { label: 'Door', kind: 'door' },
];

const LISTED_KINDS = SAMPLE_KINDS.flatMap((k) => (k.kind ? [k.kind] : []));

const noSlash = (path: string) => path.replace(/\/$/, '');

// The ?kind= value when it names a listed kind, else null (all samples).
export function selectedSampleKind(raw: string | string[] | undefined): SampleKind | null {
  const value = Array.isArray(raw) ? raw[0] : raw;

  return LISTED_KINDS.find((k) => k === value) ?? null;
}

// The category ids the samples grid searches: the chosen kind's child, or every listed kind's
// child for "All samples" (so the door-and-drawer child never shows). Empty when the children
// are not in the tree; the page then falls back to the parent category.
export function sampleKindCategoryIds(
  kind: SampleKind | null,
  children: ReadonlyArray<{ path: string | null; entityId: number }>,
): number[] {
  const wanted = kind ? [kind] : LISTED_KINDS;

  return wanted.flatMap((k) => {
    const child = children.find(
      (c) => c.path != null && noSlash(c.path) === noSlash(SAMPLES_PATH + k),
    );

    return child ? [child.entityId] : [];
  });
}

// The samples page URL for a kind (null = all) and a collection term (empty = all).
export function sampleKindHref(path: string, kind: SampleKind | null, term: string): string {
  const params = new URLSearchParams();

  if (kind) params.set(KIND_PARAM, kind);
  if (term) params.set('term', term);

  const query = params.toString();

  return query ? `${path}?${query}` : path;
}

// Where a child samples page (/samples/door/) sends its visitors: the parent with that kind
// selected, or the bare parent for a kind no longer listed. Null for every other path.
export function samplesChildRedirect(path: string): string | null {
  if (!isSamplesPath(path) || noSlash(path) === noSlash(SAMPLES_PATH)) return null;

  const slug = noSlash(path).slice(SAMPLES_PATH.length);
  const kind = selectedSampleKind(slug);
  // Without the trailing slash, the form the store serves (and the chips link to), so the
  // redirect is one hop.
  const parent = noSlash(SAMPLES_PATH);

  return kind ? sampleKindHref(parent, kind, '') : parent;
}

// Hero copy, carried over from the page this replaced (Arun, 1 Dec 2026: keep the hero).
export const SAMPLES_HERO = {
  kicker: 'Door samples',
  title: 'Hold the real door before you choose it',
  description:
    "Screens get colors wrong. We'll mail you a real piece of the door, in the real finish, to hold up in your own kitchen. Your first two quarter-door samples are free with code FREESAMPLES.",
  image: {
    src: '/images/pages/samples/hero-door-samples-table-2.jpg',
    alt: 'A designer in a red top and a customer at a table, comparing door samples in white, sage, navy and walnut',
  },
  points: [
    { icon: 'gift' as const, label: 'First two quarter doors free' },
    { icon: 'tag' as const, label: 'Code FREESAMPLES at checkout' },
  ],
  fine: 'Extra quarter doors, and door and door-and-drawer samples, are priced per sample.',
};

// The grid heading on the samples page: "Door samples" for all, else the kind.
export function samplesGridTitle(kind: SampleKind | null): string {
  const chip = kind ? SAMPLE_KINDS.find((k) => k.kind === kind) : undefined;

  return chip ? `${chip.label} samples` : 'Door samples';
}

// The collection picker's groups: by product line, Star first (the order the listings' line
// filter uses), a collection with no line last under "Other".
const LINE_ORDER = ['Star', 'Prism', 'Euro Value', 'Euro Max'];

export function groupSampleCollections(
  lines: ReadonlyArray<{ name: string; productLine?: string | null }>,
): Array<{ line: string; collections: string[] }> {
  const byLine = new Map<string, string[]>();

  lines.forEach((line) => {
    const key = line.productLine || 'Other';

    byLine.set(key, [...(byLine.get(key) ?? []), line.name]);
  });

  const order = [
    ...LINE_ORDER.filter((l) => byLine.has(l)),
    ...[...byLine.keys()].filter((l) => !LINE_ORDER.includes(l)).sort(),
  ];

  return order.map((line) => ({ line, collections: byLine.get(line) ?? [] }));
}
