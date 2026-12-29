import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { codePageMeta } from '~/lib/seo/social';

export const metadata: Metadata = codePageMeta('/pay-online', {
  title: 'Pay Online | Express Kitchens',
  description:
    'Pay an Express Kitchens invoice or make a payment on your order online, securely, any time.',
  robots: { index: false, follow: false },
});

// The old site's Pay Online page, kept at the same URL for customers with an invoice link, and
// shown as it was: the page name, then EK's own payment portal (onlinestore.expresskitchens.com)
// pay-an-invoice frame. The old page also embedded PaymentDetailsNew.aspx (a quotation / invoice
// search); Arun asked for that one not to show (18 Dec 2026). No hero, no extra copy.
const FRAMES = [
  {
    title: 'Pay an invoice online',
    src: 'https://onlinestore.expresskitchens.com/POS/frmPayInvoiceOnline.aspx?src=express',
  },
];

export default async function PayOnline({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Support', href: '/support' },
          { label: 'Pay online', href: '/pay-online' },
        ]}
      />
      <section className="@container">
        <div className="mx-auto max-w-screen-2xl px-6 py-8 @xl:px-9 @4xl:px-14">
          <h1 className="mb-6 font-heading text-2xl font-bold leading-tight @xl:text-3xl">
            Pay Online
          </h1>
          {FRAMES.map((frame) => (
            <iframe
              className="mb-6 block h-[720px] w-full border-0"
              key={frame.src}
              loading="lazy"
              src={frame.src}
              title={frame.title}
            />
          ))}
        </div>
      </section>
    </>
  );
}
