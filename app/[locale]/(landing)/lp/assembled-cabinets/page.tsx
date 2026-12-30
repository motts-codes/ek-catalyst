import { permanentRedirect } from '~/i18n/routing';

// The page was reviewed at this address before it took over the ad URL (30 Dec 2026).
export default async function AssembledCabinetsPreview({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  permanentRedirect({ href: '/shop-assembled-cabinets-lp', locale });
}
