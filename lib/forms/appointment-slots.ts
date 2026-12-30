'use server';

import {
  type Designer,
  designerDisplayName,
  DESIGNERS_BY_SHOWROOM,
  fetchShowroomSlots,
  isAppointmentApiConfigured,
  ISO_DATE,
  minutesOf,
  type ShowroomSlot,
} from '~/lib/appointment/api';
import { closureOn } from '~/lib/pages/showroom-closures';
import { getShowroomClosures } from '~/lib/pages/showroom-closures-data';
import { getShowroom } from '~/lib/pages/showrooms';

// Live time slots for the consult forms: the open 90-minute slots of the chosen showroom's
// designers on the chosen day, from EK's Appointment API, as one merged list (`options`) and one
// column per designer (`columns`, for the slot grid). Called from the browser as the visitor
// picks a showroom and a day (DynamicForm `optionLoaders`), so it answers quickly with a note
// while either is still missing, and never throws: a failure reads as "no times", and the visitor
// can still send the request and settle the time with the designer.

interface LoadedOption {
  label: string;
  value: string;
}

export interface LoadedOptions {
  options: LoadedOption[];
  /** A short line under the field: why there are no options yet, or what the list shows. */
  note?: string;
  /** One column per designer: header, the designer's name as the lead carries it, their slots. */
  columns?: Array<{ label: string; value: string; options: LoadedOption[] }>;
}

// The slots every showroom runs when the API cannot be asked (no key in this environment).
const GENERIC_SLOTS = [
  '9:00 AM – 10:30 AM',
  '10:30 AM – 12:00 PM',
  '12:00 PM – 1:30 PM',
  '1:30 PM – 3:00 PM',
  '3:00 PM – 4:30 PM',
  '4:30 PM – 6:00 PM',
].map((t) => ({ label: `${t} ET`, value: `${t} ET` }));

const MAX_DAYS_AHEAD = 120;

function daysFromToday(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const target = Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1);
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  return Math.round((target - today) / 86400000);
}

// The showroom clock: today's date and the minutes since midnight, US Eastern.
function easternNow(): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '00';

  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

// Slots that have already started today are no use to anyone: the API lists them until the day
// ends, so they are dropped here.
function notYetStarted(slots: ShowroomSlot[], date: string): ShowroomSlot[] {
  const now = easternNow();

  if (date !== now.date) return slots;

  return slots.filter((slot) => minutesOf(slot.value.split('-')[0] ?? '') > now.minutes);
}

// The field's value is the slot's label, so a lead reads "9:00 AM – 10:30 AM ET".
const asOption = (slot: ShowroomSlot): LoadedOption => ({ label: slot.label, value: slot.label });

const columnsFor = (designers: Designer[], slotsOf: (designer: Designer) => LoadedOption[]) =>
  designers.map((designer) => ({
    label: designerDisplayName(designer),
    value: designer.name,
    options: slotsOf(designer),
  }));

export async function loadConsultSlots(values: Record<string, string>): Promise<LoadedOptions> {
  const showroom = values.showroom?.trim() ?? '';
  const date = values.appointmentDate?.trim() ?? '';

  if (!showroom || !(showroom in DESIGNERS_BY_SHOWROOM)) {
    return { options: [], note: 'Choose a location above to see open times.' };
  }

  if (!ISO_DATE.test(date)) {
    return { options: [], note: 'Pick a day to see open times.' };
  }

  // The visitor's calendar already hides past days; this covers a stale draft or a typed URL.
  const ahead = daysFromToday(date);

  if (ahead < -1 || ahead > MAX_DAYS_AHEAD) {
    return { options: [], note: 'Pick a day within the next few months.' };
  }

  // A holiday or one-off closure (cabinet admin): the calendar greys the day out, but a saved
  // draft or a typed URL can still land here.
  const closure = closureOn(await getShowroomClosures(), showroom, date);

  if (closure) {
    const name = getShowroom(showroom)?.name ?? 'The showroom';
    const why = closure.label !== '' ? ` for ${closure.label}` : '';

    return { options: [], note: `${name} is closed that day${why}. Pick another day.` };
  }

  const designers = DESIGNERS_BY_SHOWROOM[showroom] ?? [];

  if (!isAppointmentApiConfigured()) {
    return { options: GENERIC_SLOTS, columns: columnsFor(designers, () => GENERIC_SLOTS) };
  }

  try {
    const slots = notYetStarted(await fetchShowroomSlots(showroom, date), date);

    if (slots.length === 0) {
      return {
        options: [],
        note: 'No openings on that day. Try another day, or leave the time to your designer.',
      };
    }

    return {
      options: slots.map(asOption),
      columns: columnsFor(designers, (designer) =>
        slots
          .filter((slot) => slot.designers.some((d) => d.userId === designer.userId))
          .map(asOption),
      ),
      // No note once the times are up: the field label already says they are live.
    };
  } catch {
    return {
      options: [],
      note: 'Times could not be loaded right now. Send the request and your designer will call to set a time.',
    };
  }
}
