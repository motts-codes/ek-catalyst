import { unstable_isDraftModeRequest } from '@makeswift/runtime/next/middleware';
import { type NextRequest, NextResponse } from 'next/server';

import { type ProxyFactory } from './compose-proxies';

// Password gate for preview deployments (the client-approval URL). Active only when Vercel
// marks the build as a preview AND PREVIEW_PASSWORD is set, so production and local dev are
// never gated. Visitors without the cookie get a 401 login page; bots and crawlers see nothing
// else. The cookie holds a hash of the password, never the password itself.
const COOKIE_NAME = 'ek_preview_ok';
const LOGIN_PATH = '/__preview-login';
const BYPASS_HEADER = 'x-preview-password';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function configuredPassword(): string | undefined {
  const value = process.env.PREVIEW_PASSWORD?.trim();

  return value || undefined;
}

function isGatedEnvironment(): boolean {
  return process.env.VERCEL_ENV === 'preview' && configuredPassword() !== undefined;
}

async function tokenFor(secret: string): Promise<string> {
  const bytes = new TextEncoder().encode(`ek-preview-gate:${secret}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Constant-time comparison of two equal-length hex strings (no early exit on the first
// mismatching character).
function sameToken(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let mismatches = 0;

  for (let i = 0; i < a.length; i += 1) {
    if (a.charCodeAt(i) !== b.charCodeAt(i)) mismatches += 1;
  }

  return mismatches === 0;
}

// Only same-origin paths may be used as the post-login destination.
function safeNextPath(candidate: string | null): string {
  if (!candidate || !candidate.startsWith('/') || candidate.startsWith('//')) return '/';
  if (candidate.startsWith(LOGIN_PATH)) return '/';

  return candidate;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function loginPage(nextPath: string, failed: boolean): NextResponse {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Express Kitchens preview</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f4f1;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1f1f1f}
  main{width:min(92vw,400px);background:#fff;border-radius:12px;padding:32px 28px;box-shadow:0 8px 30px rgba(0,0,0,.08)}
  h1{margin:0 0 4px;font-size:22px}
  p{margin:0 0 20px;color:#555}
  .tag{display:inline-block;margin-bottom:16px;padding:4px 10px;border-radius:999px;background:#fdf3f5;color:#9F3632;font-size:12px;font-weight:600;letter-spacing:.02em;text-transform:uppercase}
  label{display:block;font-size:14px;font-weight:600;margin-bottom:6px}
  input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #ccc;border-radius:8px;font-size:16px}
  input:focus{outline:2px solid #9F3632;outline-offset:1px;border-color:#9F3632}
  button{margin-top:14px;width:100%;padding:12px;border:0;border-radius:8px;background:#9F3632;color:#fff;font-size:16px;font-weight:600;cursor:pointer}
  button:hover{background:#86292b}
  .err{margin:0 0 14px;padding:10px 12px;border-radius:8px;background:#fdf3f5;color:#9F3632;font-size:14px}
</style>
</head>
<body>
<main>
  <span class="tag">Preview for approval</span>
  <h1>Express Kitchens</h1>
  <p>This is the review site, not the live store. Enter the preview password to continue.</p>
  ${failed ? '<p class="err" role="alert">That password is not right. Please try again.</p>' : ''}
  <form method="post" action="${LOGIN_PATH}">
    <input type="hidden" name="next" value="${escapeHtml(nextPath)}">
    <label for="pw">Preview password</label>
    <input id="pw" type="password" name="password" autocomplete="current-password" required autofocus>
    <button type="submit">Continue</button>
  </form>
</main>
</body>
</html>`;

  return new NextResponse(html, {
    status: 401,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

async function handleLogin(request: NextRequest, password: string): Promise<NextResponse> {
  const form = await request.formData();
  const submittedField = form.get('password');
  const submitted = typeof submittedField === 'string' ? submittedField : '';
  const nextField = form.get('next');
  const nextPath = safeNextPath(typeof nextField === 'string' ? nextField : null);

  const [expected, actual] = await Promise.all([tokenFor(password), tokenFor(submitted)]);

  if (!sameToken(expected, actual)) {
    return loginPage(nextPath, true);
  }

  const response = NextResponse.redirect(new URL(nextPath, request.url), 303);

  response.cookies.set(COOKIE_NAME, expected, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });

  return response;
}

async function isUnlocked(request: NextRequest, password: string): Promise<boolean> {
  // Headless checks and curl can pass the password in a header instead of logging in.
  const headerValue = request.headers.get(BYPASS_HEADER);

  if (headerValue !== null) {
    const [expected, actual] = await Promise.all([tokenFor(password), tokenFor(headerValue)]);

    if (sameToken(expected, actual)) return true;
  }

  const cookie = request.cookies.get(COOKIE_NAME)?.value;

  if (!cookie) return false;

  return sameToken(await tokenFor(password), cookie);
}

export const withPreviewGate: ProxyFactory = (next) => {
  return async (request, event) => {
    const password = configuredPassword();

    if (!isGatedEnvironment() || password === undefined) {
      return next(request, event);
    }

    // The Makeswift builder loads the site in a cross-site iframe where our cookie is not sent;
    // its draft requests carry their own secret, so let them through.
    if (unstable_isDraftModeRequest(request)) {
      return next(request, event);
    }

    if (request.nextUrl.pathname === LOGIN_PATH && request.method === 'POST') {
      return handleLogin(request, password);
    }

    if (await isUnlocked(request, password)) {
      return next(request, event);
    }

    const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;

    return loginPage(nextPath, false);
  };
};
