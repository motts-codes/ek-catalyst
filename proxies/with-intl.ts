import createMiddleware from 'next-intl/middleware';

import { routing } from '~/i18n/routing';

import { type ProxyFactory } from './compose-proxies';

export const withIntl: ProxyFactory = (next) => {
  return async (request, event) => {
    const disableLocaleDetection = request.headers.get('x-bc-disable-locale-detection') === 'true';

    const intlMiddleware = createMiddleware({
      ...routing,
      ...(disableLocaleDetection ? { localeDetection: false } : {}),
    });

    const intlResponse = intlMiddleware(request);

    // If intlMiddleware redirects, or returns a non-200 return it immediately
    if (!intlResponse.ok) {
      return intlResponse;
    }

    // Extract locale from intlMiddleware response
    const locale = intlResponse.headers.get('x-middleware-request-x-next-intl-locale') ?? '';

    request.headers.set('x-bc-locale', locale);

    // Continue the proxy chain
    const response = await next(request, event);

    // Copy headers from intlResponse to response, excluding 'x-middleware-rewrite'. The list of
    // request headers to override is merged, not replaced: an inner proxy (with-routes) may have
    // added request headers of its own, which Next only applies if they are named in that list.
    intlResponse.headers.forEach((v, k) => {
      if (k === 'x-middleware-rewrite') return;

      if (k === 'x-middleware-override-headers') {
        const existing = response?.headers.get(k);
        const merged = new Set([...(existing ? existing.split(',') : []), ...v.split(',')]);

        response?.headers.set(k, [...merged].join(','));

        return;
      }

      response?.headers.set(k, v);
    });

    return response;
  };
};
