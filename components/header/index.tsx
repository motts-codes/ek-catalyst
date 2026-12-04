import { getLocale, getTranslations } from 'next-intl/server';
import { cache } from 'react';

import { Streamable } from '@/vibes/soul/lib/streamable';
import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { GetLinksAndSectionsQuery, LayoutQuery } from '~/app/[locale]/(default)/page-data';
import { getSessionCustomerAccessToken } from '~/auth';
import { client } from '~/client';
import { graphql, readFragment } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { TAGS } from '~/client/tags';
import { routing } from '~/i18n/routing';
import { BRAND_LOGO } from '~/lib/brand';
import { getCartId } from '~/lib/cart';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { getDeliveryZip } from '~/lib/delivery/zip';
import { ESTIMATOR_HREF } from '~/lib/home/home-content';
import { SiteHeader as HeaderSection } from '~/lib/makeswift/components/site-header';
import { getAudienceMode } from '~/lib/navigation/audience-mode';
import { AUDIENCE_CTA, getMenu } from '~/lib/navigation/menu-config';
import { switchAudienceMode } from '~/lib/navigation/switch-audience-action';

import { search } from './_actions/search';
import { switchCurrency } from './_actions/switch-currency';
import { AudienceToggle } from './audience-toggle';
import { DeliveryZip } from './delivery-zip';
import { CurrencyCode, HeaderFragment, HeaderLinksFragment } from './fragment';

const GetCartCountQuery = graphql(`
  query GetCartCountQuery($cartId: String) {
    site {
      cart(entityId: $cartId) {
        entityId
        lineItems {
          totalQuantity
        }
      }
    }
  }
`);

const getCartCount = cache(async (cartId: string, customerAccessToken?: string) => {
  const response = await client.fetch({
    document: GetCartCountQuery,
    variables: { cartId },
    customerAccessToken,
    fetchOptions: {
      cache: 'no-store',
      next: {
        tags: [TAGS.cart],
      },
    },
  });

  return response.data.site.cart?.lineItems.totalQuantity ?? null;
});

const getHeaderLinks = cache(async (customerAccessToken?: string, currencyCode?: CurrencyCode) => {
  const { data: response } = await client.fetch({
    document: GetLinksAndSectionsQuery,
    customerAccessToken,
    variables: { currencyCode },
    // Since this query is needed on every page, it's a good idea not to validate the customer access token.
    // The 'cache' function also caches errors, so we might get caught in a redirect loop if the cache saves an invalid token error response.
    validateCustomerAccessToken: false,
    fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
  });

  return readFragment(HeaderLinksFragment, response).site;
});

const getHeaderData = cache(async () => {
  const { data: response } = await client.fetch({
    document: LayoutQuery,
    fetchOptions: { next: { revalidate } },
  });

  return readFragment(HeaderFragment, response).site;
});

export const Header = async () => {
  const t = await getTranslations('Components.Header');
  const locale = await getLocale();

  const data = await getHeaderData();

  const logo = BRAND_LOGO;

  const locales = routing.locales.map((enabledLocales) => ({
    id: enabledLocales,
    label: enabledLocales.toLocaleUpperCase(),
  }));

  const currencies = data.currencies.edges
    ? data.currencies.edges
        // only show transactional currencies for now until cart prices can be rendered in display currencies
        .filter(({ node }) => node.isTransactional)
        .map(({ node }) => ({
          id: node.code,
          label: node.code,
          isDefault: node.isDefault,
        }))
    : [];

  // Nav links come from the audience-mode menu config (lib/navigation/menu-config.ts), NOT the
  // BigCommerce category tree — the menu is developer-edited and decoupled from the catalog.
  // The current mode (homeowner default / pro) is read from the ek_audience cookie.
  const audienceMode = await getAudienceMode();
  const deliveryZip = await getDeliveryZip();
  // The menu is plain code, so it goes out in the first flush with the rest of the header. Wrapped
  // in a Streamable it became a Suspense boundary that only resolved after the whole page shell
  // (~240 KB of markup on the home page), which on a slow connection left the nav as grey bars
  // for 20+ seconds while the hero was already up (Arun, 1 Dec 2026).
  const streamableLinks = getMenu(audienceMode);

  const streamableGiftCertificatesEnabled = Streamable.from(async () => {
    const [customerAccessToken, currencyCode] = await Promise.all([
      getSessionCustomerAccessToken(),
      getPreferredCurrencyCode(),
    ]);
    const giftCertificateSettings = (await getHeaderLinks(customerAccessToken, currencyCode))
      .settings?.giftCertificates;

    return giftCertificateSettings?.isEnabled ?? false;
  });

  const streamableCartCount = Streamable.from(async () => {
    const cartId = await getCartId();
    const customerAccessToken = await getSessionCustomerAccessToken();

    if (!cartId) {
      return null;
    }

    return getCartCount(cartId, customerAccessToken);
  });

  // Signed-in customers get a green status dot on the account icon and go straight to their
  // account instead of the login page (the login page does not redirect signed-in visitors).
  const streamableIsLoggedIn = Streamable.from(async () => {
    const customerAccessToken = await getSessionCustomerAccessToken();

    return Boolean(customerAccessToken);
  });

  const streamableActiveCurrencyId = Streamable.from(async (): Promise<string | undefined> => {
    const currencyCode = await getPreferredCurrencyCode();

    const defaultCurrency = currencies.find(({ isDefault }) => isDefault);

    return currencyCode ?? defaultCurrency?.id;
  });

  return (
    <HeaderSection
      navigation={{
        accountHref: '/login',
        accountLabel: t('Icons.account'),
        signedInAccountHref: '/account/orders',
        signedInAccountLabel: t('Icons.accountSignedIn'),
        // 3D icons (arrow into a door, person with a plus, person, arrow out of a door). The tile label
        // beneath says the same thing, so the images are decorative.
        accountTiles: {
          signIn: { src: '/images/nav/account-sign-in-icon.webp', alt: '' },
          createAccount: { src: '/images/nav/account-create-icon.webp', alt: '' },
          myAccount: { src: '/images/nav/account-my-account-icon.webp', alt: '' },
          signOut: { src: '/images/nav/account-sign-out-icon.webp', alt: '' },
        },
        isLoggedIn: streamableIsLoggedIn,
        cartHref: '/cart',
        cartLabel: t('Icons.cart'),
        giftCertificatesLabel: t('Icons.giftCertificates'),
        giftCertificatesHref: '/gift-certificates',
        giftCertificatesEnabled: streamableGiftCertificatesEnabled,
        searchHref: '/search',
        searchParamName: 'term',
        searchAction: search,
        searchInputPlaceholder: t('Search.inputPlaceholder'),
        searchSubmitLabel: t('Search.submitLabel'),
        links: streamableLinks,
        audienceMode,
        audienceToggle: <AudienceToggle mode={audienceMode} />,
        deliveryZip: (
          <DeliveryZip mapboxToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN} value={deliveryZip} />
        ),
        ctaButton: (
          // Audience-aware label (Free Design Consult / Free Design & Quote): brand blue (#2162a1)
          // base, BLACK on hover. The tertiary variant animates its hover via an ::after overlay,
          // so the hover color is set on after:bg (not the base bg).
          <ButtonLink
            className="border-[#2162a1] bg-[#2162a1] text-white after:!bg-black hover:!text-white [&_span]:!text-white"
            href={AUDIENCE_CTA[audienceMode].href}
            size="x-small"
            variant="tertiary"
          >
            {AUDIENCE_CTA[audienceMode].label}
          </ButtonLink>
        ),
        // Phone menu: the estimator beside the consult button (Arun, 4 Dec 2026).
        mobileSecondaryCta: (
          <ButtonLink href={ESTIMATOR_HREF} size="x-small" variant="secondary">
            Price My Kitchen
          </ButtonLink>
        ),
        logo,
        mobileMenuTriggerLabel: t('toggleNavigation'),
        openSearchPopupLabel: t('Icons.search'),
        logoLabel: t('home'),
        cartCount: streamableCartCount,
        activeLocaleId: locale,
        locales,
        currencies,
        activeCurrencyId: streamableActiveCurrencyId,
        currencyAction: switchCurrency,
        switchCurrencyLabel: t('SwitchCurrency.label'),
      }}
    />
  );
};
