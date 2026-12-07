#!/usr/bin/env node
// Express Kitchens Appointment API v1: connectivity and availability check.
//
// For every designer (Project Manager) id given, calls /pm, /store and /timeslots for the next
// N days and prints one line per day, so we can see that each PM resolves to the right showroom
// and that slots come back. Read-only: never calls /book or /customer.
//
//   node scripts/appointment/check-api.mjs 69866 12345 …        (ids as arguments)
//   EK_APPOINTMENT_USER_IDS=69866,12345 node scripts/appointment/check-api.mjs
//   --days=14   how many days ahead to query (default 10)
//   --base=…    override the base URL (default: the one in the integration guide)
//
// The key is read from EK_APPOINTMENT_API_KEY, else from the local file `api-key-appointment`
// (header name on line 1, key on the last non-empty line). The key is never printed.

import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));

  return hit ? hit.slice(name.length + 3) : fallback;
};
const BASE = flag('base', 'https://store.expresskitchens.com/api/v1/appointment');
const DAYS = Number(flag('days', '10'));
const ids = [
  ...args.filter((a) => /^\d+$/.test(a)),
  ...(process.env.EK_APPOINTMENT_USER_IDS ?? '').split(',').filter((s) => /^\d+$/.test(s.trim())),
];

function readKey() {
  if (process.env.EK_APPOINTMENT_API_KEY) return process.env.EK_APPOINTMENT_API_KEY.trim();

  try {
    const lines = readFileSync('api-key-appointment', 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);

    return lines[lines.length - 1];
  } catch {
    console.error('No key: set EK_APPOINTMENT_API_KEY or create api-key-appointment');
    process.exit(2);
  }
}

const KEY = readKey();

async function call(path) {
  const res = await fetch(BASE + path, {
    headers: { 'X-Api-Key': KEY, Accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let body;

  try {
    body = JSON.parse(text);
  } catch {
    body = { nonJson: text.replace(/\s+/g, ' ').slice(0, 160) };
  }

  return { status: res.status, body };
}

const isoDate = (d) => d.toISOString().slice(0, 10);

(async () => {
  const ping = await call('/ping');

  console.log(`ping -> ${ping.status}`, JSON.stringify(ping.body).slice(0, 200));

  if (ping.status !== 200) {
    console.log('Stopping: the API did not answer the ping. (Cloudflare block, wrong host, or key.)');
    process.exit(1);
  }

  if (ids.length === 0) {
    console.log('No designer ids given; nothing more to check.');

    return;
  }

  const today = new Date();

  for (const id of ids) {
    const [pm, store] = await Promise.all([call(`/pm?userId=${id}`), call(`/store?userId=${id}`)]);

    console.log(`\n== userId ${id}: pm ${pm.status} ${JSON.stringify(pm.body)} | store ${store.status} ${JSON.stringify(store.body)}`);

    if (pm.status !== 200) continue;

    let total = 0;

    for (let i = 1; i <= DAYS; i++) {
      const d = new Date(today);

      d.setDate(today.getDate() + i);
      const date = isoDate(d);
      const ts = await call(`/timeslots?userId=${id}&date=${date}`);
      const slots = Array.isArray(ts.body.slots) ? ts.body.slots : [];

      total += slots.length;
      console.log(
        `   ${date} ${d.toLocaleDateString('en-US', { weekday: 'short' })} -> ${ts.status} ${
          ts.status === 200 ? `${slots.length} slots ${slots.map((s) => s.label).join(', ')}` : JSON.stringify(ts.body)
        }`,
      );
    }
    console.log(`   total bookable slots in next ${DAYS} days: ${total}`);
  }
})().catch((e) => {
  console.error('ERR', e.message);
  process.exit(1);
});
