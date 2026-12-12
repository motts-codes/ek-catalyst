import 'server-only';

import { cookies } from 'next/headers';
import { z } from 'zod';

// What the visitor just asked for, carried from the booking form to its confirmation page in a
// short-lived cookie so the page can repeat the showroom, the designer and the slot and offer a
// calendar entry. Nothing personal is stored: no name, email or phone. The lead itself goes
// through lib/forms/submit-lead.ts as before.
const COOKIE = 'ek_booking';
const MAX_AGE = 60 * 30; // half an hour: long enough to read the page and add the event

const Receipt = z.object({
  showroom: z.string().default(''),
  format: z.string().default(''),
  appointmentDate: z.string().default(''),
  time: z.string().default(''),
  designer: z.string().default(''),
});

export type AppointmentReceipt = z.infer<typeof Receipt>;

const str = (value: unknown) => (typeof value === 'string' ? value : '');

export async function setAppointmentReceipt(value: Record<string, unknown>): Promise<void> {
  const receipt: AppointmentReceipt = {
    showroom: str(value.showroom),
    format: str(value.format),
    appointmentDate: str(value.appointmentDate),
    time: str(value.time),
    designer: str(value.designer),
  };
  const store = await cookies();

  store.set(COOKIE, JSON.stringify(receipt), {
    maxAge: MAX_AGE,
    path: '/',
    sameSite: 'lax',
    httpOnly: true,
  });
}

// The receipt, if the visitor arrived from the form within the last half hour.
export async function readAppointmentReceipt(): Promise<AppointmentReceipt | null> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;

  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    const result = Receipt.safeParse(parsed);

    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
