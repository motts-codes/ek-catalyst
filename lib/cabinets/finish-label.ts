// EK's Euro Tribeca colours are Egger decors, named in the master list the way EK orders them:
// "H1176 ST37 White Halifax Oak" = decor code, texture code, name. The codes are for staff and
// purchasing (Arun, 1 Dec 2026), so shoppers see "White Halifax Oak". The master-list name stays
// the key everywhere (?finish=, product option matching, admin); only the label changes.
const EGGER_DECOR = /^([A-Z]{1,2}\d{3,4})\s+ST(\d{1,3})\s+(.+)$/i;

export function finishLabel(name: string): string {
  const match = EGGER_DECOR.exec(name.trim());

  return match?.[3]?.trim() || name;
}

// Labels for a set of finishes shown together. Two decors can share a name and differ only in
// texture (Tribeca A: U999 ST19 / ST7 Black, W1100 ST19 / ST9 Alpine White); those keep the
// texture so the chips stay distinct until EK names them apart.
export function finishLabels(names: string[]): Map<string, string> {
  const labels = new Map(names.map((name) => [name, finishLabel(name)] as const));
  const counts = new Map<string, number>();

  labels.forEach((label) => counts.set(label, (counts.get(label) ?? 0) + 1));
  labels.forEach((label, name) => {
    const texture = EGGER_DECOR.exec(name.trim())?.[2];

    if ((counts.get(label) ?? 0) > 1 && texture) labels.set(name, `${label} (ST${texture})`);
  });

  return labels;
}

// The decor code's letter says what the decor is: H woodgrain, U uni (solid) colour, W white,
// F material/textile. Lines made of Egger decors (Tribeca A/B/C) group their swatches by it.
export type FinishFamily = 'woodgrain' | 'solid';

export function finishFamily(name: string): FinishFamily | null {
  const code = EGGER_DECOR.exec(name.trim())?.[1]?.toUpperCase();

  if (code == null) return null;

  return code.startsWith('H') ? 'woodgrain' : 'solid';
}

// URL slug for a finish name, the value of ?finish= on a collection page: "French Vanilla" ->
// "french-vanilla". Lives here (not in cabinet-collection.ts, which pulls in the GraphQL client)
// so client components like the estimator can build those links too.
export function cabinetFinishSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
