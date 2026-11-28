import { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';

import { Order, OrderList } from '@/vibes/soul/sections/order-list';
import { ordersTransformer } from '~/data-transformers/orders-transformer';
import { defaultPageInfo, pageInfoTransformer } from '~/data-transformers/page-info-transformer';
import { pageMeta } from '~/lib/seo/page-meta';

import { getCustomerOrders } from './page-data';

export const metadata: Metadata = pageMeta('/account/orders');

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
    before?: string;
    after?: string;
  }>;
}

async function getOrders(after?: string, before?: string): Promise<Order[]> {
  const format = await getFormatter();
  const tGiftCertificate = await getTranslations('Cart.GiftCertificate');
  const tProgress = await getTranslations('Account.Orders.Progress');
  const tOrders = await getTranslations('Account.Orders');
  const customerOrdersDetails = await getCustomerOrders({
    ...(after && { after }),
    ...(before && { before }),
  });

  if (!customerOrdersDetails) {
    return [];
  }

  const { orders } = customerOrdersDetails;

  return ordersTransformer(orders, format, tGiftCertificate, tProgress, tOrders);
}

async function getPaginationInfo(after?: string, before?: string) {
  const customerOrdersDetails = await getCustomerOrders({
    ...(after && { after }),
    ...(before && { before }),
  });

  return pageInfoTransformer(customerOrdersDetails?.pageInfo ?? defaultPageInfo);
}

export default async function Orders({ params, searchParams }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  const { before, after } = await searchParams;
  const t = await getTranslations('Account.Orders');

  return (
    <OrderList
      dateLabel={t('datePlaced')}
      emptyStateActionLabel={t('EmptyState.cta')}
      emptyStateTitle={t('EmptyState.title')}
      hideItemsLabel={t('hideItems')}
      orderNumberLabel={t('orderNumber')}
      orders={getOrders(after, before)}
      paginationInfo={getPaginationInfo(after, before)}
      progressLabel={t('progressLabel')}
      quantityLabel={t('quantity')}
      showItemsLabel={t('showItems')}
      title={t('title')}
      totalLabel={t('totalPrice')}
      viewDetailsLabel={t('viewDetails')}
    />
  );
}
