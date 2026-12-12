import { minutesOf } from './api';

// Calendar helpers for a requested appointment: the slot label the form stores
// ("9:00 AM – 10:30 AM ET") plus the ISO day become a Google Calendar link and an .ics file,
// both in Eastern time. No network, no secrets; safe to call from a page.

const TIME_ZONE = 'America/New_York';

// UTC offset of America/New_York at the given instant, in minutes (−300 or −240).
function easternOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(at);
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
  const asUtc = Date.UTC(
    value('year'),
    value('month') - 1,
    value('day'),
    value('hour'),
    value('minute'),
  );

  return Math.round((asUtc - at.getTime()) / 60_000);
}

// An Eastern wall-clock time on an ISO day as an instant.
function easternInstant(isoDate: string, minutesFromMidnight: number): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  const guess = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 0, minutesFromMidnight);
  const once = guess - easternOffsetMinutes(new Date(guess)) * 60_000;

  // A second pass settles the two DST changeover days.
  return new Date(guess - easternOffsetMinutes(new Date(once)) * 60_000);
}

export interface AppointmentWindow {
  start: Date;
  end: Date;
}

// "9:00 AM – 10:30 AM ET" on "2026-12-16" → the two instants. Null when the label is not a slot.
export function appointmentWindow(isoDate: string, timeLabel: string): AppointmentWindow | null {
  // The two clock times, whatever separates them (an en dash on the form, a hyphen in the API).
  const [from, to] = [...timeLabel.matchAll(/\d{1,2}:\d{2}\s*[AP]M/gi)].map((m) => minutesOf(m[0]));

  if (from == null || to == null || from > 24 * 60 || to > 24 * 60) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;

  return { start: easternInstant(isoDate, from), end: easternInstant(isoDate, to) };
}

// "Wednesday, December 16, 2026" in Eastern time.
export const longEasternDate = (at: Date) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(at);

const utcStamp = (at: Date) => at.toISOString().replace(/[-:]|\.\d{3}/g, '');

export interface CalendarEvent {
  title: string;
  description: string;
  location: string;
  window: AppointmentWindow;
}

export function googleCalendarHref(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${utcStamp(event.window.start)}/${utcStamp(event.window.end)}`,
    details: event.description,
    location: event.location,
    ctz: TIME_ZONE,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const icsText = (value: string) =>
  value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

// A one-event .ics file as a data URL, for an `<a download>`.
export function icsDataUrl(event: CalendarEvent, uid: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Express Kitchens//Appointment//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${utcStamp(event.window.start)}`,
    `DTEND:${utcStamp(event.window.end)}`,
    `SUMMARY:${icsText(event.title)}`,
    `DESCRIPTION:${icsText(event.description)}`,
    `LOCATION:${icsText(event.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`;
}
