import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';

import { GiftCertificatesSection } from '@/vibes/soul/sections/gift-certificates-section';
import { redirect } from '~/i18n/routing';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { getMetadataAlternates } from '~/lib/seo/canonical';
import { pageMeta } from '~/lib/seo/page-meta';

import { getGiftCertificatesData } from './page-data';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: '/gift-certificates', locale });
  const seo = pageMeta('/gift-certificates');

  return {
    title: makeswiftMetadata?.title ? { absolute: makeswiftMetadata.title } : seo.title,
    description: makeswiftMetadata?.description || seo.description,
    alternates: await getMetadataAlternates({ path: '/gift-certificates', locale }),
  };
}

export default async function GiftCertificates(props: Props) {
  const { locale } = await props.params;

  setRequestLocale(locale);

  const t = await getTranslations('GiftCertificates');
  const format = await getFormatter();
  const currencyCode = await getPreferredCurrencyCode();
  const data = await getGiftCertificatesData(currencyCode);

  if (!data.giftCertificatesEnabled) {
    return redirect({ href: '/', locale });
  }

  const exampleBalance = format.number(25.0, {
    style: 'currency',
    currency: currencyCode ?? data.defaultCurrency,
  });

  return (
    <GiftCertificatesSection
      checkBalanceHref="/gift-certificates/balance"
      checkBalanceLabel={t('checkBalanceLabel')}
      description={t('description')}
      exampleBalance={exampleBalance}
      logo={data.logo}
      purchaseHref="/gift-certificates/purchase"
      purchaseLabel={t('purchaseLabel')}
      title={t('title')}
    />
  );
}
