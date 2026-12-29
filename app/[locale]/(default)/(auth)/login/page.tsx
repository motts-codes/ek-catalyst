/* eslint-disable react/jsx-no-bind */
import { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { SignInSection } from '@/vibes/soul/sections/sign-in-section';
import { getSessionCustomerAccessToken } from '~/auth';
import { buildConfig } from '~/build-config/reader';
import { ForceRefresh } from '~/components/force-refresh';
import { redirect } from '~/i18n/routing';
import { Slot } from '~/lib/makeswift/slot';
import { pageMeta } from '~/lib/seo/page-meta';

import { login } from './_actions/login';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    redirectTo?: string;
    error?: string;
  }>;
}

export const metadata: Metadata = pageMeta('/login');

export default async function Login({ params, searchParams }: Props) {
  const { locale } = await params;
  const { redirectTo = '/account/orders', error } = await searchParams;

  setRequestLocale(locale);

  const t = await getTranslations('Auth.Login');

  const vanityUrl = buildConfig.get('urls').vanityUrl;
  const redirectUrl = new URL(redirectTo, vanityUrl);
  const redirectTarget = redirectUrl.pathname + redirectUrl.search;
  const tokenErrorMessage = error === 'InvalidToken' ? t('invalidToken') : undefined;

  // A signed-in customer who lands here (the header's account link before it has refreshed, a
  // bookmark, the back button) goes straight on instead of being asked to sign in again
  // (QA BUG-054, 29 Dec 2026).
  if (await getSessionCustomerAccessToken()) {
    redirect({ href: redirectTarget, locale });
  }

  return (
    <>
      <ForceRefresh />
      <SignInSection
        action={login.bind(null, { redirectTo: redirectTarget })}
        emailLabel={t('email')}
        error={tokenErrorMessage}
        forgotPasswordHref="/login/forgot-password"
        forgotPasswordLabel={t('forgotPassword')}
        passwordLabel={t('password')}
        submitLabel={t('cta')}
        title={t('heading')}
      >
        <Slot
          fallback={
            <div className="font-[family-name:var(--sign-in-font-family,var(--font-family-body))]">
              <h2 className="mb-6 font-[family-name:var(--sign-in-title-font-family,var(--font-family-heading))] text-2xl font-semibold leading-none text-[var(--reset-password-title,hsl(var(--foreground)))] @xl:text-3xl">
                {t('CreateAccount.title')}
              </h2>
              <div className="text-sm text-[var(--sign-in-description,hsl(var(--contrast-500)))] @xl:text-base">
                <p>{t('CreateAccount.accountBenefits')}</p>
                <ul className="mb-8 ml-4 mt-3 list-disc space-y-1">
                  <li>{t('CreateAccount.fastCheckout')}</li>
                  <li>{t('CreateAccount.multipleAddresses')}</li>
                  <li>{t('CreateAccount.ordersHistory')}</li>
                  <li>{t('CreateAccount.ordersTracking')}</li>
                  <li>{t('CreateAccount.wishlists')}</li>
                </ul>
                <ButtonLink className="mt-auto w-full" href="/register" variant="secondary">
                  {t('CreateAccount.cta')}
                </ButtonLink>
              </div>
            </div>
          }
          label="Login sidebar content"
          snapshotId="login-sidebar-content"
        />
      </SignInSection>
    </>
  );
}
