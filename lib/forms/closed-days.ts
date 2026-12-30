import { type ClosedDays, type Field } from '@/vibes/soul/form/dynamic-form/schema';
import { closedDatesFor, easternDate, type ShowroomClosure } from '~/lib/pages/showroom-closures';
import { closedWeekdays, SHOWROOMS } from '~/lib/pages/showrooms';

// The days the booking calendars grey out (lib/pages/showroom-closures.ts): per showroom, its
// own closed weekdays (Sunday everywhere, Monday at the Tuesday – Saturday showrooms) plus its
// holidays; before a showroom is chosen, only the days every showroom is closed.
export function bookingClosedDays(closures: ShowroomClosure[]): {
  closedDays: ClosedDays;
  closedDaysBy: { field: string; rules: Record<string, ClosedDays> };
} {
  const today = easternDate();
  const rules = Object.fromEntries(
    SHOWROOMS.map((showroom) => [
      showroom.slug,
      {
        weekdays: closedWeekdays(showroom.hours),
        dates: closedDatesFor(closures, showroom.slug, today),
      },
    ]),
  );
  const perShowroom = Object.values(rules);
  const everywhere = (pick: (rule: ClosedDays) => Array<number | string>) =>
    perShowroom.length > 0
      ? pick(perShowroom[0] ?? {}).filter((day) =>
          perShowroom.every((rule) => pick(rule).includes(day)),
        )
      : [];

  return {
    closedDays: {
      weekdays: everywhere((rule) => rule.weekdays ?? []).filter(
        (day): day is number => typeof day === 'number',
      ),
      dates: everywhere((rule) => rule.dates ?? []).filter(
        (day): day is string => typeof day === 'string',
      ),
    },
    closedDaysBy: { field: 'showroom', rules },
  };
}

// The same, applied to a form's `appointmentDate` field (the consult form keeps its fields in a
// constant, so the closures are folded in per request).
export function withBookingClosedDays(
  fields: Array<Field | Field[]>,
  closures: ShowroomClosure[],
): Array<Field | Field[]> {
  const closed = bookingClosedDays(closures);
  const apply = (field: Field): Field =>
    field.type === 'date' && field.name === 'appointmentDate' ? { ...field, ...closed } : field;

  return fields.map((field) => (Array.isArray(field) ? field.map(apply) : apply(field)));
}
