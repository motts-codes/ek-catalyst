'use server';

import { SubmissionResult } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod';
import { getLocale } from 'next-intl/server';

import { DynamicFormActionArgs } from '@/vibes/soul/form/dynamic-form';
import { Field, type FieldGroup, schema } from '@/vibes/soul/form/dynamic-form/schema';
import { redirect } from '~/i18n/routing';

import { createMondayLead, isMondayConfigured } from '../leads/monday';
import {
  buildLeadPayload,
  extractTracking,
  type OptionLabels,
  type Tracking,
} from '../leads/payload';
import { leadWebhookUrls, postLeadWebhooks } from '../leads/webhook';

import { guardForm } from './anti-spam';
import { setAppointmentReceipt } from './appointment-receipt';

// One server action for every lead form on the site (design consult, contact, quotes, Pro
// Program, referrals…). Validates against the form's own field schema, then hands off.
//
// Delivery goes to monday.com (lib/leads/monday.ts) when MONDAY_API_TOKEN and MONDAY_BOARD_ID
// are set. Until then a valid submission is logged on the server and the visitor is sent to the
// form's confirmation page either way.
interface LeadMeta {
  /** Which form this came from, e.g. "free-design". */
  form: string;
  /** Where to send the visitor after a valid submission. */
  confirmPath: string;
  /** Carry the showroom, designer and slot to the confirmation page (booking forms). */
  receipt?: boolean;
}

// Fan-out: every configured channel gets the lead (webhooks such as Pabbly → monday.com and a
// Google Sheet, and/or monday.com directly). With nothing configured the lead is logged.
async function deliverLead(
  form: string,
  value: Record<string, unknown>,
  tracking: Tracking = {},
  labels: OptionLabels = {},
) {
  const payload = buildLeadPayload(form, value, tracking, new Date(), labels);
  const channels: Array<
    Promise<{ channel: string; ok: boolean; detail?: string; error?: string }>
  > = [];

  if (leadWebhookUrls(form).length > 0) {
    channels.push(
      postLeadWebhooks(payload, form).then((hits) => ({
        channel: 'webhook',
        // Every target must take it: the sheet logger succeeding must not hide the CRM
        // workflow refusing (Pabbly answers 404 "Workflow deactivated" when it is switched off).
        ok: hits.every((r) => r.ok),
        // Host, status and what the target answered, for the delivery log (never the full URL:
        // it is the secret).
        detail: hits
          .map(
            (r) =>
              `${new URL(r.url).hostname} ${r.status ?? r.error ?? '?'}${r.body ? ` "${r.body}"` : ''}`,
          )
          .join(', '),
        error: hits
          .filter((r) => !r.ok)
          .map((r) => `${new URL(r.url).hostname} ${r.error ?? `HTTP ${r.status ?? '?'}`}`)
          .join('; '),
      })),
    );
  }

  if (isMondayConfigured()) {
    channels.push(
      createMondayLead({ form, values: value }).then((r) => ({
        channel: 'monday',
        ok: r.ok,
        error: r.ok ? undefined : r.error,
      })),
    );
  }

  if (channels.length === 0) {
    // eslint-disable-next-line no-console
    console.info(`[lead:${form}]`, JSON.stringify(payload));

    return;
  }

  const results = await Promise.all(channels);
  const failed = results.filter((r) => !r.ok);

  // One line per lead so delivery can be checked in the logs. Grep for "[lead:delivered]".
  // eslint-disable-next-line no-console
  console.info(
    `[lead:delivered] ${form} ${results
      .map((r) => `${r.channel}: ${r.ok ? 'ok' : 'FAILED'}${r.detail ? ` (${r.detail})` : ''}`)
      .join(' | ')} keys: ${Object.keys(payload).join(',')}`,
  );

  if (failed.length > 0) {
    // The visitor still gets the confirmation page (they did nothing wrong); the lead is kept in
    // the logs so it can be re-entered by hand. Grep for "[lead:undelivered]".
    // eslint-disable-next-line no-console
    console.error(
      `[lead:undelivered] ${form} ${failed.map((f) => `${f.channel}: ${f.error ?? 'failed'}`).join(' | ')}`,
      JSON.stringify(payload),
    );
  }
}

// A conditional field (`showWhen`) stays mounted while hidden so its state survives the visitor
// switching back, which means a stale answer would still post (pick a Project Manager for
// Newington, then change the showroom to Brookfield). Drop any whose condition is not met.
function withoutHiddenFields<F extends Field>(
  fields: Array<F | FieldGroup<F>>,
  value: Record<string, unknown>,
): Record<string, unknown> {
  const hidden = new Set(
    fields
      .flat()
      .filter((field) => field.showWhen && value[field.showWhen.field] !== field.showWhen.equals)
      .map((field) => field.name),
  );

  return Object.fromEntries(Object.entries(value).filter(([key]) => !hidden.has(key)));
}

async function submitLead<F extends Field>(
  meta: LeadMeta,
  { fields, optionLabels }: DynamicFormActionArgs<F>,
  _prevState: { lastResult: SubmissionResult | null },
  formData: FormData,
) {
  // Bot signals first, before validation, so a bot gets no field-level feedback. A blocked
  // submission takes the same "thanks" path as a real one; it just is not delivered.
  const guard = await guardForm(meta.form, formData, { minMs: 3000 });

  if (guard.blocked) {
    return redirect({ href: meta.confirmPath, locale: await getLocale() });
  }

  const submission = parseWithZod(formData, { schema: schema(fields) });

  if (submission.status !== 'success') {
    return { lastResult: submission.reply() };
  }

  const value = withoutHiddenFields(fields, submission.value);

  await deliverLead(meta.form, value, extractTracking(formData), optionLabels);

  if (meta.receipt) await setAppointmentReceipt(value);

  return redirect({ href: meta.confirmPath, locale: await getLocale() });
}

// Named actions per form (server actions must be plain exported async functions; binding meta
// in a page component trips the no-bind lint rule).
// The clearance page's "Ask about a set" form (one of a kind floor models; EK calls back).
export async function submitClearanceLead<F extends Field>(
  args: DynamicFormActionArgs<F>,
  prevState: { lastResult: SubmissionResult | null },
  formData: FormData,
) {
  return submitLead(
    { form: 'clearance', confirmPath: '/contact/confirmed' },
    args,
    prevState,
    formData,
  );
}

export async function submitContactLead<F extends Field>(
  args: DynamicFormActionArgs<F>,
  prevState: { lastResult: SubmissionResult | null },
  formData: FormData,
) {
  return submitLead(
    { form: 'contact', confirmPath: '/contact/confirmed' },
    args,
    prevState,
    formData,
  );
}

export async function submitDesignLead<F extends Field>(
  args: DynamicFormActionArgs<F>,
  prevState: { lastResult: SubmissionResult | null },
  formData: FormData,
) {
  return submitLead(
    { form: 'free-design', confirmPath: '/mykitchen/free-design-consult/confirmed', receipt: true },
    args,
    prevState,
    formData,
  );
}

// Support-type forms (returns, price match, general support, referrals). A "use server"
// module may only export plain async functions, so each is written out rather than generated.
type LeadArgs<F extends Field> = [
  DynamicFormActionArgs<F>,
  { lastResult: SubmissionResult | null },
  FormData,
];

export async function submitReturnLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'return-authorization', confirmPath: '/contact/confirmed' }, ...a);
}

export async function submitPriceMatchLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'price-match', confirmPath: '/contact/confirmed' }, ...a);
}

export async function submitSupportLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'support', confirmPath: '/contact/confirmed' }, ...a);
}

export async function submitReferralLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'refer-a-friend', confirmPath: '/refer-a-friend/confirmed' }, ...a);
}

export async function submitIndustryLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'industry', confirmPath: '/quote/confirmed' }, a[0], a[1], a[2]);
}

export async function submitSidingQuoteLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'siding-quote', confirmPath: '/quote/confirmed' }, ...a);
}

export async function submitMultifamilyLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'multifamily', confirmPath: '/quote/confirmed' }, ...a);
}

export async function submitBookingLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead(
    { form: 'booking', confirmPath: '/book/confirmed', receipt: true },
    a[0],
    a[1],
    a[2],
  );
}

export async function submitQuoteLead<F extends Field>(...a: LeadArgs<F>) {
  return submitLead({ form: 'quote', confirmPath: '/quote/confirmed' }, a[0], a[1], a[2]);
}

// The estimator's "email me this estimate": stays on the page and confirms inline rather than
// redirecting, so the number never leaves the screen.
export async function submitEstimateLead<F extends Field>(
  { fields, optionLabels }: DynamicFormActionArgs<F>,
  _prevState: { lastResult: SubmissionResult | null },
  formData: FormData,
) {
  const submission = parseWithZod(formData, { schema: schema(fields) });

  if (submission.status !== 'success') {
    return { lastResult: submission.reply() };
  }

  await deliverLead('estimate', submission.value, extractTracking(formData), optionLabels);

  return {
    lastResult: submission.reply({ resetForm: true }),
    successMessage: 'Sent. Check your inbox in a minute; the estimate stays on screen too.',
  };
}
