import { permanentRedirect } from '~/i18n/routing';

// The page was reviewed at this address before it took over the ad URL (31 Dec 2026).
export default async function BookADesignConsultPreview({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  permanentRedirect({ href: '/book-a-free-design-consult', locale });
}
