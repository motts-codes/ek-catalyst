import 'server-only';

// Lead delivery → webhooks (Pabbly Connect, Google Apps Script, Zapier, anything that takes a
// JSON POST). This is how the old Stencil landing page reached monday.com: the page posted one
// flat JSON payload to a Pabbly workflow, and Pabbly mapped the keys onto board columns. Doing
// the same from the server keeps the URLs private and keeps the field mapping in Pabbly.
//
// Env:
//   LEAD_WEBHOOK_URLS  comma-separated; every form posts here (e.g. the Google Sheet logger).
//   LEAD_WEBHOOK_MAP   JSON {"<form>":"<url>[,<url>]"}: the Pabbly workflow per form, keyed by
//                      the form id the server action passes (contact, free-design, booking,
//                      quote, siding-quote, industry, multifamily, support,
//                      return-authorization, clearance, lp-assembled-cabinets). A form may list
//                      several targets separated by commas (the landing pages post to their
//                      own Pabbly workflow and their own sheet script).
//   LEAD_WEBHOOK_MAP_LANDING  the same shape for the ad landing pages (lp-*), merged over the
//                      map above; kept separate so adding a landing page never means re-pasting
//                      the whole map in Vercel.
// A form posts the same payload to the shared URLs plus its own; one failing does not stop the
// others.

export interface WebhookResult {
  url: string;
  ok: boolean;
  status?: number;
  /** Start of the response body, for the delivery log (Pabbly answers with a short JSON status). */
  body?: string;
  error?: string;
}

function parseMap(name: string): Record<string, string> {
  // Tolerate the value being pasted into a dashboard with the quotes that wrap it in .env.local.
  const raw = (process.env[name] ?? '').trim().replace(/^(['"])([\s\S]*)\1$/, '$2');

  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    const out: Record<string, string> = {};

    if (parsed != null && typeof parsed === 'object') {
      Object.entries(parsed).forEach(([form, url]) => {
        if (typeof url === 'string' && url.trim().startsWith('https://')) out[form] = url;
      });
    }

    return out;
  } catch {
    // Shape only, never the content: enough to see a bad paste in the logs.
    // eslint-disable-next-line no-console
    console.error(
      `[lead:config] ${name} is set but is not valid JSON (length ${raw.length}, starts with ${JSON.stringify(raw.slice(0, 1))})`,
    );

    return {};
  }
}

export function leadWebhookMap(): Record<string, string> {
  return { ...parseMap('LEAD_WEBHOOK_MAP'), ...parseMap('LEAD_WEBHOOK_MAP_LANDING') };
}

export function leadWebhookUrls(form?: string): string[] {
  const shared = (process.env.LEAD_WEBHOOK_URLS ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter((u) => u.startsWith('https://'));
  const own = (form ? (leadWebhookMap()[form] ?? '') : '')
    .split(',')
    .map((u) => u.trim())
    .filter((u) => u.startsWith('https://'));

  return [...new Set([...own, ...shared])];
}

export async function postLeadWebhooks(
  payload: Record<string, string>,
  form?: string,
): Promise<WebhookResult[]> {
  const urls = leadWebhookUrls(form);

  const results = await Promise.allSettled(urls.map((url) => postOne(url, payload)));

  return results.map((r, i) =>
    r.status === 'fulfilled'
      ? r.value
      : {
          url: urls[i] ?? '',
          ok: false,
          error: r.reason instanceof Error ? r.reason.message : 'failed',
        },
  );
}

async function postOne(url: string, payload: Record<string, string>): Promise<WebhookResult> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
    redirect: 'follow',
  });

  const body = (await response.text().catch(() => '')).replace(/\s+/g, ' ').trim().slice(0, 160);

  return { url, ok: response.ok, status: response.status, body };
}
