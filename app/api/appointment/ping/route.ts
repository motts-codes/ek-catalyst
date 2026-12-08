import { NextResponse } from 'next/server';
import { z } from 'zod';

// Reachability check for the Express Kitchens Appointment API, from wherever this app runs.
//
// The API sits behind a Cloudflare rule that admits requests carrying the right X-Api-Key, and
// our calls come from the server (no fixed IP, no browser origin). Opening this route on a Vercel
// deployment proves the rule holds there, not only on a developer machine. It reports the
// upstream answer and never the key.
//
//   GET /api/appointment/ping  ->  { reachable, upstreamStatus, api?, serverTimeUtc?, note? }

export const dynamic = 'force-dynamic';

const BASE =
  process.env.EK_APPOINTMENT_API_BASE ?? 'https://store.expresskitchens.com/api/v1/appointment';

// The upstream shape is EK's; only the three fields we echo are read.
const UpstreamPing = z.object({
  api: z.string().optional(),
  serverTimeUtc: z.string().optional(),
  status: z.string().optional(),
});

function parseUpstream(text: string) {
  try {
    const parsed = UpstreamPing.safeParse(JSON.parse(text));

    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export const GET = async () => {
  const key = process.env.EK_APPOINTMENT_API_KEY;

  if (!key) {
    return NextResponse.json(
      { reachable: false, note: 'EK_APPOINTMENT_API_KEY is not set in this environment' },
      { status: 503 },
    );
  }

  try {
    const res = await fetch(`${BASE}/ping`, {
      headers: { 'X-Api-Key': key, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    const isCloudflarePage = /<!DOCTYPE html>/i.test(text);
    const upstream = isCloudflarePage ? {} : parseUpstream(text);

    return NextResponse.json({
      reachable: res.ok && !isCloudflarePage,
      upstreamStatus: res.status,
      ...upstream,
      note: isCloudflarePage ? 'Cloudflare answered with its block page' : undefined,
    });
  } catch (error) {
    return NextResponse.json(
      { reachable: false, note: error instanceof Error ? error.message : 'request failed' },
      { status: 502 },
    );
  }
};
