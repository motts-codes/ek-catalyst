import { Metadata } from 'next';
import { PropsWithChildren } from 'react';

import { isLoggedIn } from '~/auth';
import { redirect } from '~/i18n/routing';

interface Props extends PropsWithChildren {
  params: Promise<{ locale: string }>;
}

// Sign-in, register and password pages are not for search engines; the pages below inherit this.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function Layout({ children, params }: Props) {
  const loggedIn = await isLoggedIn();
  const { locale } = await params;

  if (loggedIn) {
    redirect({ href: '/account/orders', locale });
  }

  return children;
}
