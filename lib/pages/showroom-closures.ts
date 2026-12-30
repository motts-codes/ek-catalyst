import { closedWeekdays, type Hours } from '~/lib/pages/showrooms';

// Showroom closures: holidays and one-off closed days, as EK keeps them in the cabinet admin
// ("Showroom closures" tab; stored as the showrooms.closures metafield on the Cabinets parent).
// A closure names a day or a run of days and the showrooms it covers; an empty list of
// showrooms means every showroom (Christmas, the holiday week). These helpers are pure so the
// client-side hours boxes and the booking calendar can use them; the fetch lives in
// showroom-closures-data.ts.

export interface ShowroomClosure {
  id: string;
  /** "Christmas Day", "Holiday break". Shown to visitors. */
  label: string;
  /** First closed day, YYYY-MM-DD. */
  from: string;
  /** Last closed day, YYYY-MM-DD (the same day as `from` for a one-day closure). */
  to: string;
  /** Showroom slugs; empty = all showrooms. */
  showrooms: string[];
}

export const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const isRecord = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';

// A stored row (unknown JSON) as a closure; rows without a valid date are dropped, and a run
// whose end is before its start is treated as one day.
export function normalizeClosure(raw: unknown): ShowroomClosure | null {
  if (!isRecord(raw)) return null;

  const from = str(raw.from).trim();

  if (!ISO_DAY.test(from)) return null;

  const toRaw = str(raw.to).trim();
  const to = ISO_DAY.test(toRaw) && toRaw >= from ? toRaw : from;
  const showrooms = Array.isArray(raw.showrooms)
    ? raw.showrooms.filter((s): s is string => typeof s === 'string' && s !== '')
    : [];

  return {
    id: str(raw.id) || `closure-${from}-${Math.random().toString(36).slice(2, 8)}`,
    label: str(raw.label).trim(),
    from,
    to,
    showrooms,
  };
}

export function parseClosures(raw: string | undefined | null): ShowroomClosure[] {
  if (!raw) return [];

  try {
    const rows: unknown = JSON.parse(raw);

    return Array.isArray(rows)
      ? rows
          .map(normalizeClosure)
          .filter((c): c is ShowroomClosure => c != null)
          .sort((a, b) => a.from.localeCompare(b.from))
      : [];
  } catch {
    return [];
  }
}

export const appliesTo = (closure: ShowroomClosure, slug: string): boolean =>
  closure.showrooms.length === 0 || closure.showrooms.includes(slug);

// The closures that cover one showroom, soonest first.
export const closuresFor = (closures: ShowroomClosure[], slug: string): ShowroomClosure[] =>
  closures.filter((c) => appliesTo(c, slug));

// The closure covering a showroom on a day (YYYY-MM-DD), if any.
export const closureOn = (
  closures: ShowroomClosure[],
  slug: string,
  date: string,
): ShowroomClosure | undefined =>
  closures.find((c) => appliesTo(c, slug) && c.from <= date && date <= c.to);

// Today's date in Connecticut as YYYY-MM-DD.
export function easternDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';

  return `${get('year')}-${get('month')}-${get('day')}`;
}

const DAY_MS = 86_400_000;

const utcOf = (date: string): number => {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);

  return Date.UTC(y, m - 1, d);
};

const isoOf = (utc: number): string => new Date(utc).toISOString().slice(0, 10);

// Every closed day of a showroom within `horizonDays` of `today`, as YYYY-MM-DD, for the
// booking calendar. Runs are expanded into single days.
export function closedDatesFor(
  closures: ShowroomClosure[],
  slug: string,
  today: string = easternDate(),
  horizonDays = 180,
): string[] {
  const start = utcOf(today);
  const end = start + horizonDays * DAY_MS;
  const days = new Set<string>();

  closuresFor(closures, slug).forEach((closure) => {
    for (
      let t = Math.max(utcOf(closure.from), start);
      t <= Math.min(utcOf(closure.to), end);
      t += DAY_MS
    ) {
      days.add(isoOf(t));
    }
  });

  return [...days].sort();
}

// The first day a showroom opens again after the closure covering `date` (YYYY-MM-DD): the
// rest of that run, any closure that follows straight on, and the weekdays the showroom never
// opens (Sunday everywhere, Monday at the Tuesday – Saturday showrooms) are all skipped. Null
// when nothing opens within the horizon.
export function reopensAfter(
  closures: ShowroomClosure[],
  slug: string,
  date: string,
  neverOpen: number[],
  horizonDays = 60,
): string | null {
  const limit = utcOf(date) + horizonDays * DAY_MS;

  for (let t = utcOf(date) + DAY_MS; t <= limit; t += DAY_MS) {
    const day = isoOf(t);

    if (closureOn(closures, slug, day) == null && !neverOpen.includes(new Date(t).getUTCDay())) {
      return day;
    }
  }

  return null;
}

// "Mon, Jan 4" from YYYY-MM-DD.
export const shortDay = (date: string): string =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(utcOf(date)));

// What a showroom's status line reads while a closure covers today: "Opens Mon, Jan 4" (the
// real reopening day from its hours), or "Closed today" when none is in sight. Undefined on an
// ordinary day, so the hours table decides.
export function holidayStatus(
  closures: ShowroomClosure[],
  showroom: { slug: string; hours: Hours[] },
  now: Date = new Date(),
): string | undefined {
  const today = easternDate(now);

  if (closureOn(closures, showroom.slug, today) == null) return undefined;

  const reopens = reopensAfter(closures, showroom.slug, today, closedWeekdays(showroom.hours));

  return reopens ? `Opens ${shortDay(reopens)}` : 'Closed today';
}

// Closures of a showroom that end today or later, soonest first, for the "Holiday hours" note
// under the hours table.
export const upcomingClosures = (
  closures: ShowroomClosure[],
  slug: string,
  today: string = easternDate(),
  horizonDays = 60,
): ShowroomClosure[] => {
  const limit = isoOf(utcOf(today) + horizonDays * DAY_MS);

  return closuresFor(closures, slug).filter((c) => c.to >= today && c.from <= limit);
};

// "Thu, Dec 25" or "Dec 24 – Jan 1" for a run, from YYYY-MM-DD.
export function closureDates(closure: ShowroomClosure): string {
  const fmt = (date: string, weekday: boolean) =>
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
      ...(weekday ? { weekday: 'short' } : {}),
    }).format(new Date(utcOf(date)));

  return closure.from === closure.to
    ? fmt(closure.from, true)
    : `${fmt(closure.from, false)} – ${fmt(closure.to, false)}`;
}
