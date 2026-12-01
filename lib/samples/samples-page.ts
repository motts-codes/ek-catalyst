// The /samples shopping page (1 Dec 2026). The door-sample products live in a Samples category in
// the Catalyst tree (891, /samples/) with one child per kind — Quarter Door 892, Door 893, Door &
// Drawer 894 — filled by scripts/live/assign-samples.py from the SKU prefix (QDS / DS / DFS). The
// faceted category page renders them; this module tells it which category paths are the samples
// pages, so nothing here depends on the ids.
export const SAMPLES_PATH = '/samples/';

export function isSamplesPath(path: string | null | undefined): boolean {
  return path != null && (path === SAMPLES_PATH || path.startsWith(SAMPLES_PATH));
}

// The kind chips above the grid: the parent shows every sample, each child one kind.
export const SAMPLE_KINDS: ReadonlyArray<{ label: string; path: string }> = [
  { label: 'All samples', path: SAMPLES_PATH },
  { label: 'Quarter door', path: `${SAMPLES_PATH}quarter-door/` },
  { label: 'Door', path: `${SAMPLES_PATH}door/` },
  { label: 'Door & drawer', path: `${SAMPLES_PATH}door-and-drawer/` },
];

// Hero copy, carried over from the page this replaced (Arun, 1 Dec 2026: keep the hero).
export const SAMPLES_HERO = {
  kicker: 'Door samples',
  title: 'Hold the real door before you choose it',
  description:
    "Screens get colors wrong. We'll mail you a real piece of the door, in the real finish, to hold up in your own kitchen. Your first two are free with code FREESAMPLES.",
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

// The grid heading on the samples pages: "Door samples" on the parent, the kind on a child.
export function samplesGridTitle(path: string): string {
  const kind = SAMPLE_KINDS.find((k) => k.path === path && k.path !== SAMPLES_PATH);

  return kind ? `${kind.label} samples` : 'Door samples';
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
