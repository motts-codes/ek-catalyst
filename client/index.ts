import {
  BigCommerceAuthError,
  BigCommerceGQLError,
  createClient,
} from '@bigcommerce/catalyst-client';

import { getChannelIdFromLocale } from '../channels.config';
import { backendUserAgent } from '../user-agent';

// next/headers, next/navigation, and next-intl/server are imported dynamically
// (via `import()`) rather than statically. Static imports cause these modules to
// be evaluated during module graph resolution when next.config.ts imports this
// file, which poisons the process-wide AsyncLocalStorage context (pnpm symlinks
// create two separate singleton instances of next/headers). Dynamic imports
// defer module loading to call time, after Next.js has fully initialized.
//
// During config resolution, the dynamic import of next-intl/server succeeds but
// getLocale() throws ("not supported in Client Components") — the try/catch
// below absorbs this gracefully, and getChannelId falls back to defaultChannelId.

const getLocale = async () => {
  try {
    const { getLocale: getServerLocale } = await import('next-intl/server');

    return await getServerLocale();
  } catch {
    /**
     * Next-intl `getLocale` only works on the server, and when the proxy has run.
     *
     * Instances when `getLocale` will not work:
     * - Requests during next.config.ts resolution
     * - Requests in proxies
     * - Requests in `generateStaticParams`
     * - Request in api routes
     * - Requests in static sites without `setRequestLocale`
     */
  }
};

const baseClient = createClient({
  storefrontToken: process.env.BIGCOMMERCE_STOREFRONT_TOKEN ?? '',
  storeHash: process.env.BIGCOMMERCE_STORE_HASH ?? '',
  channelId: process.env.BIGCOMMERCE_CHANNEL_ID,
  backendUserAgentExtensions: backendUserAgent,
  logger:
    (process.env.NODE_ENV !== 'production' && process.env.CLIENT_LOGGER !== 'false') ||
    process.env.CLIENT_LOGGER === 'true',
  getChannelId: async (defaultChannelId: string) => {
    const locale = await getLocale();

    // We use the default channelId as a fallback, but it is not ideal in some scenarios.
    return getChannelIdFromLocale(locale) ?? defaultChannelId;
  },
  beforeRequest: async (fetchOptions) => {
    // We can't serialize a `Headers` object within this method so we have to opt into using a plain object
    const requestHeaders: Record<string, string> = {};
    const locale = await getLocale();

    // Per-request headers (a fresh correlation id, the visitor's IP) go only on uncached requests.
    // Next's data cache keys a fetch on its headers too, so a header that changes every request
    // means no request is ever served from the cache: every page re-asked BigCommerce for the
    // layout, the category, the metafields… (found 30 Nov 2026, ~0.5 s per query on a warm page).
    if (fetchOptions?.cache && ['no-store', 'no-cache'].includes(fetchOptions.cache)) {
      try {
        const { getCorrelationId } = await import('./correlation-id');

        requestHeaders['X-Correlation-ID'] = getCorrelationId();
      } catch {
        // correlation-id imports React.cache which is unavailable during next.config.ts resolution
      }

      const { headers } = await import('next/headers');
      const ipAddress = (await headers()).get('X-Forwarded-For');

      if (ipAddress) {
        requestHeaders['X-Forwarded-For'] = ipAddress;
        requestHeaders['True-Client-IP'] = ipAddress;
      }
    }

    if (locale) {
      requestHeaders['Accept-Language'] = locale;
    }

    return {
      headers: requestHeaders,
    };
  },
  onError: async (error, queryType) => {
    if (error instanceof BigCommerceAuthError && queryType === 'query') {
      const { redirect } = await import('next/navigation');

      redirect('/api/auth/signout');
    }
  },
});

// Next's data cache keeps whatever BigCommerce answers with HTTP 200, GraphQL errors included. A
// passing hiccup in the storefront API ("An error occurred getting product search results",
// 27 Dec 2026, the Cambridge collection) was therefore replayed from the cache for the whole
// revalidate window and the page answered 500 for minutes. When a cached query comes back with
// an error, ask again with the cache bypassed so the visitor gets a fresh answer; the stale entry
// expires on its own.
const wasCached = (config: unknown): boolean => {
  if (typeof config !== 'object' || config === null || !('fetchOptions' in config)) return false;

  const { fetchOptions } = config;

  if (typeof fetchOptions !== 'object' || fetchOptions === null) return false;

  if ('cache' in fetchOptions && typeof fetchOptions.cache === 'string') {
    return fetchOptions.cache === 'force-cache';
  }

  return (
    'next' in fetchOptions && typeof fetchOptions.next === 'object' && fetchOptions.next !== null
  );
};

const withFreshRetry = (config: object): object => {
  const fetchOptions =
    'fetchOptions' in config && typeof config.fetchOptions === 'object' ? config.fetchOptions : {};

  return { ...config, fetchOptions: { ...fetchOptions, cache: 'no-store', next: undefined } };
};

const isRetryable = (error: unknown): boolean =>
  error instanceof BigCommerceGQLError && !(error instanceof BigCommerceAuthError);

baseClient.fetch = new Proxy(baseClient.fetch, {
  apply: async (target, thisArg, argArray) => {
    try {
      const result: unknown = await Reflect.apply(target, thisArg, argArray);

      return result;
    } catch (error: unknown) {
      const config: unknown = argArray[0];

      if (
        !isRetryable(error) ||
        !wasCached(config) ||
        typeof config !== 'object' ||
        config === null
      ) {
        throw error;
      }

      const retried: unknown = await Reflect.apply(target, thisArg, [withFreshRetry(config)]);

      return retried;
    }
  },
});

export const client = baseClient;
