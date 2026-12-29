import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { codePageMeta } from '~/lib/seo/social';

export const metadata: Metadata = codePageMeta('/purchase-order', {
  title: 'Purchase Order | Express Kitchens',
  description: 'Send Express Kitchens a purchase order online.',
  robots: { index: false, follow: false },
});

// The old site's "Purchase Order" page (BigCommerce page 45 at /order-form/, hidden, with the
// content in the Stencil theme template): one Cognito Forms embed, EK's order form. Kept at
// /purchase-order (Arun, 29 Dec 2026) with /order-form redirecting here, shown as it was: the page
// name and the form. Submissions go to EK's Cognito account, not to us.
const FORM_SRC = 'https://www.cognitoforms.com/f/rw2szXgapkWSxjXtu7m0pA/1';

export default async function PurchaseOrder({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Support', href: '/support' },
          { label: 'Purchase order', href: '/purchase-order' },
        ]}
      />
      <section className="@container">
        <div className="mx-auto max-w-screen-2xl px-6 py-8 @xl:px-9 @4xl:px-14">
          <h1 className="mb-6 font-heading text-2xl font-bold leading-tight @xl:text-3xl">
            Purchase Order
          </h1>
          <iframe
            className="block h-[1400px] w-full border-0"
            loading="lazy"
            src={FORM_SRC}
            title="Purchase order form"
          />
        </div>
      </section>
    </>
  );
}
