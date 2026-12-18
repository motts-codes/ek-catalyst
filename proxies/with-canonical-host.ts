import { unstable_isDraftModeRequest } from '@makeswift/runtime/next/middleware';
import { NextResponse } from 'next/server';

import { type ProxyFactory } from './compose-proxies';

// Production answers on expresskitchens.com AND on its Vercel hosts (expresskitchens.vercel.app,
// ek-catalyst-<hash>-….vercel.app). The Vercel hosts are not meant for visitors or crawlers, so on
// production builds they 308 to the real domain, path and query kept. CANONICAL_HOST (production
// env) names the domain; unset = no redirect. Previews are never touched (their host is the
// deployment, behind the password gate), and Makeswift builder requests are left alone so the
// builder keeps working whichever host it was given.
export const withCanonicalHost: ProxyFactory = (next) => {
  return (request, event) => {
    const canonicalHost = process.env.CANONICAL_HOST?.trim();
    const host = request.headers.get('host') ?? '';

    const isVercelHost = host.endsWith('.vercel.app');
    const isMakeswift = unstable_isDraftModeRequest(request);

    if (
      process.env.VERCEL_ENV === 'production' &&
      canonicalHost &&
      isVercelHost &&
      host !== canonicalHost &&
      !isMakeswift
    ) {
      const url = request.nextUrl.clone();

      url.protocol = 'https:';
      url.host = canonicalHost;
      url.port = '';

      return NextResponse.redirect(url, 308);
    }

    return next(request, event);
  };
};
