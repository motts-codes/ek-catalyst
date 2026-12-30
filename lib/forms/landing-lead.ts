'use server';

import { z } from 'zod';

import { buildLeadPayload, extractTracking } from '../leads/payload';
import { postLeadWebhooks } from '../leads/webhook';

import { guardForm } from './anti-spam';

// The short contact form on the ad landing pages (vibes/soul/sections/landing/contact-section):
// first name, email, phone and how to get in touch. The payload keeps the shape the Stencil
// landing page posted straight from the browser (name, email, phone, preference, source,
// page_url, date, timestamp, utm_* / gclid / fbclid) so the same Pabbly workflow and sheet
// script take it unchanged; only now the post comes from the server, behind the honeypot,
// page-age and BotID checks every other form has. Targets per form id in LEAD_WEBHOOK_MAP.
const schema = z.object({
  name: z.string().trim().min(1, 'Please enter your first name').max(100),
  email: z.string().trim().email('Please enter a valid email address').max(200),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => v.replace(/\D/g, '').length === 10,
      'Please enter a valid 10-digit US phone number',
    ),
  preference: z.string().trim().max(60).default(''),
});

export interface LandingLeadResult {
  ok: boolean;
  error?: string;
}

export async function submitLandingLead(
  meta: { form: string; source: string },
  formData: FormData,
): Promise<LandingLeadResult> {
  const guard = await guardForm(meta.form, formData, { minMs: 3000 });
  const parsed = schema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    preference: formData.get('preference'),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' };
  }

  // A flagged submission gets the same thanks as a real one; it is just not delivered.
  if (guard.blocked) return { ok: true };

  const payload = {
    ...buildLeadPayload(meta.form, parsed.data, extractTracking(formData)),
    source: meta.source,
  };
  const hits = await postLeadWebhooks(payload, meta.form);

  if (hits.length === 0) {
    // eslint-disable-next-line no-console
    console.info(`[lead:${meta.form}]`, JSON.stringify(payload));

    return { ok: true };
  }

  const delivered = hits.some((hit) => hit.ok);

  // eslint-disable-next-line no-console
  console.info(
    `[lead:delivered] ${meta.form} webhook: ${delivered ? 'ok' : 'FAILED'} (${hits
      .map((r) => `${new URL(r.url).hostname} ${r.status ?? r.error ?? '?'}`)
      .join(', ')})`,
  );

  if (!delivered) {
    // eslint-disable-next-line no-console
    console.error(`[lead:undelivered] ${meta.form}`, JSON.stringify(payload));
  }

  return delivered ? { ok: true } : { ok: false, error: 'Something went wrong. Please try again.' };
}
