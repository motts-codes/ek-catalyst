import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { codePageMeta } from '~/lib/seo/social';

export const metadata: Metadata = codePageMeta('/pay-online', {
  title: 'Pay Online | Express Kitchens',
  description:
    'Pay an Express Kitchens invoice or make a payment on your order online, securely, any time.',
  robots: { index: false, follow: false },
});

// The old site's Pay Online page, kept at the same URL for customers with an invoice link: EK's
// own payment portal (onlinestore.expresskitchens.com) in two frames, payment details first,
// then pay-an-invoice, exactly as the Stencil page embedded them.
const FRAMES = [
  {
    title: 'Payment details',
    src: 'https://onlinestore.expresskitchens.com/PaymentDetailsNew.aspx',
  },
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
      <PageBreadcrumbs breadcrumbs={[{ label: 'Pay online', href: '/pay-online' }]} />
      <PageHero
        description="Make a payment on your order or settle an invoice. Payments go straight to our secure portal; have your invoice or order number ready."
        kicker="Pay online"
        kickerIsHeading
        title="Pay your Express Kitchens invoice"
      />
      {FRAMES.map((frame) => (
        <HomeSection compact key={frame.src}>
          <div className="overflow-hidden rounded-3xl border border-contrast-100 bg-white">
            <iframe
              className="block h-[720px] w-full"
              loading="lazy"
              src={frame.src}
              title={frame.title}
            />
          </div>
        </HomeSection>
      ))}
    </>
  );
}
