import 'server-only';

import { z } from 'zod';

// Express Kitchens Appointment API v1 (store.expresskitchens.com). Read side only: who the
// Project Managers are, which showroom each works at, and their open 90-minute slots. Cloudflare
// admits the request on the exact X-Api-Key value, so every call goes through the server and the
// key never reaches the browser. Checker for the terminal: scripts/appointment/check-api.mjs.

const BASE =
  process.env.EK_APPOINTMENT_API_BASE ?? 'https://store.expresskitchens.com/api/v1/appointment';

export interface Designer {
  userId: number;
  /** As EK's scheduler knows them; this is what a lead carries. */
  name: string;
  /** The first name the showroom pages use, when it differs from the first word of `name`. */
  shortName?: string;
}

// "Chris", "Dan": the first name the showroom pages use.
export const designerFirstName = (designer: Designer) =>
  designer.shortName ?? designer.name.split(' ')[0] ?? designer.name;

// "Chris Jones", "Dan Czernicki": the full name as the showroom pages print it, for the slot
// grid headers. The lead still carries `name` as EK's scheduler knows it.
export const designerDisplayName = (designer: Designer) => {
  if (!designer.shortName) return designer.name;

  const words = designer.name.split(' ');
  const lastName = words[words.length - 1] ?? '';

  return `${designer.shortName} ${lastName}`.trim();
};

// Project Manager ids per showroom, from EK's list of 11 Dec 2026 (PM name, branch, UserID).
// The API's own /store answer for each id agreed with this list on that day, and the showroom
// pages (lib/pages/showrooms.ts) follow the same list since 12 Dec 2026.
export const DESIGNERS_BY_SHOWROOM: Record<string, Designer[]> = {
  newington: [
    { userId: 32785, name: 'Christopher L Jones', shortName: 'Chris' },
    { userId: 68574, name: 'Ulrike Robinson' },
  ],
  bristol: [
    { userId: 12602, name: 'Annette Morales' },
    { userId: 69866, name: 'Laurie Praprotnik' },
  ],
  orange: [
    { userId: 79936, name: 'Gregory Louis' },
    { userId: 31420, name: 'Daniel A Czernicki', shortName: 'Dan' },
  ],
  brookfield: [{ userId: 77989, name: 'Staci Caporuscio' }],
  'new-london': [{ userId: 77988, name: 'Lanaisha Rodrigues' }],
  stamford: [{ userId: 3591, name: 'Richard Cruz' }],
};

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const Slot = z.object({
  timeSlotId: z.number(),
  fromTime: z.string(),
  toTime: z.string(),
  label: z.string(),
});

const TimeslotsResponse = z.object({
  userId: z.number(),
  date: z.string(),
  slots: z.array(Slot),
});

export type Slot = z.infer<typeof Slot>;

function key(): string | undefined {
  return process.env.EK_APPOINTMENT_API_KEY?.trim() || undefined;
}

export function isAppointmentApiConfigured(): boolean {
  return key() != null;
}

// One designer's open slots on a day (`yyyy-mm-dd`). The API refuses past dates (400
// date_in_past) and answers an empty list for closed days; both come back as [] here. Fresh on
// every call: a slot can be taken between two visitors.
export async function fetchTimeslots(userId: number, date: string): Promise<Slot[]> {
  const apiKey = key();

  if (!apiKey || !ISO_DATE.test(date)) return [];

  const res = await fetch(
    `${BASE}/timeslots?userId=${encodeURIComponent(userId)}&date=${encodeURIComponent(date)}`,
    {
      headers: { 'X-Api-Key': apiKey, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    },
  );

  if (!res.ok) return [];

  const parsed = TimeslotsResponse.safeParse(await res.json().catch(() => null));

  return parsed.success ? parsed.data.slots : [];
}

// Minutes since midnight for "9:00AM" / "12:30PM", to sort slots by start time.
export function minutesOf(time: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time.trim());

  if (!match) return Number.MAX_SAFE_INTEGER;

  const hours = Number(match[1]) % 12;
  const minutes = Number(match[2]);
  const pm = match[3]?.toUpperCase() === 'PM';

  return (pm ? hours + 12 : hours) * 60 + minutes;
}

// "9:00AM" → "9:00 AM", so the slot reads like the rest of the site's hours.
export const spacedTime = (time: string) => time.replace(/(\d)(AM|PM)$/i, '$1 $2');

export interface ShowroomSlot {
  /** "9:00AM - 10:30AM", the API's own label; stable across designers. */
  value: string;
  /** "9:00 AM – 10:30 AM ET" */
  label: string;
  /** Designers with this slot open, in the order of DESIGNERS_BY_SHOWROOM. */
  designers: Designer[];
}

// Every slot open with any designer at a showroom on a day, merged and in time order. A visitor
// booking a consult does not pick the designer; whoever is free takes it.
export async function fetchShowroomSlots(showroom: string, date: string): Promise<ShowroomSlot[]> {
  const designers = DESIGNERS_BY_SHOWROOM[showroom] ?? [];

  if (designers.length === 0) return [];

  const perDesigner = await Promise.all(
    designers.map(async (designer) => ({
      designer,
      slots: await fetchTimeslots(designer.userId, date).catch(() => []),
    })),
  );
  const merged = new Map<string, ShowroomSlot>();

  perDesigner.forEach(({ designer, slots }) => {
    slots.forEach((slot) => {
      const existing = merged.get(slot.label);

      if (existing) {
        existing.designers.push(designer);

        return;
      }

      merged.set(slot.label, {
        value: slot.label,
        label: `${spacedTime(slot.fromTime)} – ${spacedTime(slot.toTime)} ET`,
        designers: [designer],
      });
    });
  });

  return [...merged.values()].sort(
    (a, b) => minutesOf(a.value.split('-')[0] ?? '') - minutesOf(b.value.split('-')[0] ?? ''),
  );
}
