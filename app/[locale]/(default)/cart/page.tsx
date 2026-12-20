import { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';

import { Streamable } from '@/vibes/soul/lib/streamable';
import { Price } from '@/vibes/soul/primitives/price-label';
import { Cart as CartComponent, CartEmptyState } from '@/vibes/soul/sections/cart';
import { CartAnalyticsProvider } from '~/app/[locale]/(default)/cart/_components/cart-analytics-provider';
import { pricesTransformer } from '~/data-transformers/prices-transformer';
import { getCartId } from '~/lib/cart';
import { describeShippingOption } from '~/lib/cart/shipping-option-label';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { LINE_NAME_SEPARATOR } from '~/lib/custom-doors/line-item';
import { applyDeliveryZipToCart } from '~/lib/delivery/delivery-zip-action';
import { getDeliveryZip } from '~/lib/delivery/zip';
import { formatDeliveryZip } from '~/lib/delivery/zip-shared';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { Slot } from '~/lib/makeswift/slot';
import { pageMeta } from '~/lib/seo/page-meta';
import { exists } from '~/lib/utils';

import { restoreLineItem } from './_actions/restore-line-item';
import { updateCouponCode } from './_actions/update-coupon-code';
import { updateGiftCertificate } from './_actions/update-gift-certificate';
import { updateLineItem } from './_actions/update-line-item';
import { updateShippingInfo } from './_actions/update-shipping-info';
import { CartViewed } from './_components/cart-viewed';
import { CheckoutPreconnect } from './_components/checkout-preconnect';
import { getCart } from './page-data';

interface Props {
  params: Promise<{ locale: string }>;
}

const CHECKOUT_URL = process.env.TRAILING_SLASH !== 'false' ? '/checkout/' : '/checkout';

// Brand, SKU, line total and the "Change options" link for a cart line.
function lineItemDetails(
  item: {
    sku: string | null;
    extendedSalePrice: { value: number; currencyCode: string };
  } & Parameters<typeof changeOptionsHref>[0],
  format: Awaited<ReturnType<typeof getFormatter>>,
) {
  return {
    sku: item.sku ?? undefined,
    lineTotal: format.number(item.extendedSalePrice.value, {
      style: 'currency',
      currency: item.extendedSalePrice.currencyCode,
    }),
    // Per-unit charged price (discounts included), for the cart's instant totals.
    unitPrice: item.quantity > 0 ? item.extendedSalePrice.value / item.quantity : undefined,
    currencyCode: item.extendedSalePrice.currencyCode,
    changeHref: changeOptionsHref(item),
  };
}

// "Change options" sends the visitor back to the product page with the current choices
// pre-selected and the cart line to replace; the page's add-to-cart then updates that line.
function changeOptionsHref(item: {
  entityId: string;
  quantity: number;
  url: string;
  selectedOptions: Array<{ __typename: string; entityId: number; valueEntityId?: number }>;
}): string | undefined {
  const params = new URLSearchParams();

  item.selectedOptions.forEach((option) => {
    if (
      (option.__typename === 'CartSelectedMultipleChoiceOption' ||
        option.__typename === 'CartSelectedCheckboxOption') &&
      option.valueEntityId !== undefined
    ) {
      params.set(String(option.entityId), String(option.valueEntityId));
    }
  });

  if ([...params.keys()].length === 0) return undefined;

  params.set('editLine', item.entityId);
  params.set('qty', String(item.quantity));

  return `${new URL(item.url).pathname}?${params.toString()}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: '/cart', locale });
  const seo = pageMeta('/cart');

  return {
    title: makeswiftMetadata?.title ? { absolute: makeswiftMetadata.title } : seo.title,
    description: makeswiftMetadata?.description || seo.description,
    robots: { index: false, follow: true },
  };
}

const getAnalyticsData = async (cartId: string) => {
  const data = await getCart({ cartId });

  const cart = data.site.cart;

  if (!cart) {
    return [];
  }

  const lineItems = [...cart.lineItems.physicalItems, ...cart.lineItems.digitalItems].filter(
    (item) => !item.parentEntityId, // Only include top-level items
  );

  return lineItems.map((item) => {
    return {
      entityId: item.entityId,
      id: item.productEntityId,
      name: item.name,
      brand: item.brand ?? '',
      sku: item.sku ?? '',
      price: item.listPrice.value,
      quantity: item.quantity,
      currency: item.listPrice.currencyCode,
    };
  });
};

// The tax row's text: the figure once BigCommerce has an address to tax against, "Calculating"
// while the remembered ZIP is being quoted on load, else a prompt for the ZIP.
function taxValue({
  amount,
  hasAddress,
  estimating,
  pendingLabel,
  calculatingLabel,
}: {
  amount: string;
  hasAddress: boolean;
  estimating: boolean;
  pendingLabel: string;
  calculatingLabel: string;
}): string {
  if (hasAddress) return amount;

  return estimating ? calculatingLabel : pendingLabel;
}

// eslint-disable-next-line complexity
export default async function Cart({ params }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  const t = await getTranslations('Cart');
  const tGiftCertificates = await getTranslations('GiftCertificates');
  const format = await getFormatter();
  const cartId = await getCartId();

  const emptyState = (
    <>
      <Slot label="Cart top content" snapshotId="cart-top-content" />
      <CartEmptyState
        cta={{ label: t('Empty.cta'), href: '/shop-all' }}
        subtitle={t('Empty.subtitle')}
        title={t('Empty.title')}
      />
      <Slot label="Cart bottom content" snapshotId="cart-bottom-content" />
    </>
  );

  if (!cartId) {
    return emptyState;
  }

  const currencyCode = await getPreferredCurrencyCode();
  const data = await getCart({ cartId, currencyCode });

  const cart = data.site.cart;
  const checkout = data.site.checkout;
  const giftCertificatesEnabled = data.site.settings?.giftCertificates?.isEnabled ?? false;

  if (!cart) {
    return emptyState;
  }

  const taxIncluded = cart.isTaxIncluded;

  const lineItems = [
    ...cart.lineItems.giftCertificates,
    ...cart.lineItems.physicalItems,
    ...cart.lineItems.digitalItems,
  ].filter((item) => !('parentEntityId' in item) || !item.parentEntityId);

  const formattedLineItems = lineItems.map((item) => {
    if (item.__typename === 'CartGiftCertificate') {
      return {
        typename: item.__typename,
        id: item.entityId,
        title: t('GiftCertificate.giftCertificate'),
        subtitle: `${t('GiftCertificate.to')}: ${item.recipient.name} (${item.recipient.email})${item.message ? `, ${t('GiftCertificate.message')}: ${item.message}` : ''}`,
        quantity: 1,
        price: format.number(item.amount.value, {
          style: 'currency',
          currency: item.amount.currencyCode,
        }),
        unitPrice: item.amount.value,
        currencyCode: item.amount.currencyCode,
        sender: item.sender,
        recipient: item.recipient,
        message: item.message,
        href: undefined,
        selectedOptions: [],
        productEntityId: 0,
        variantEntityId: 0,
      };
    }

    let inventoryMessages;

    if (item.__typename === 'CartPhysicalItem') {
      if (item.stockPosition?.quantityOutOfStock === item.quantity) {
        inventoryMessages = {
          outOfStockMessage: data.site.settings?.inventory?.showOutOfStockMessage
            ? data.site.settings.inventory.defaultOutOfStockMessage
            : undefined,
        };
      } else {
        inventoryMessages = {
          quantityReadyToShipMessage:
            data.site.settings?.inventory?.showQuantityOnHand &&
            !!item.stockPosition?.quantityOnHand
              ? t('quantityReadyToShip', {
                  quantity: item.stockPosition.quantityOnHand,
                })
              : undefined,
          quantityBackorderedMessage:
            data.site.settings?.inventory?.showQuantityOnBackorder &&
            !!item.stockPosition?.quantityBackordered
              ? t('quantityOnBackorder', {
                  quantity: item.stockPosition.quantityBackordered,
                })
              : undefined,
          quantityOutOfStockMessage:
            data.site.settings?.inventory?.showOutOfStockMessage &&
            !!item.stockPosition?.quantityOutOfStock
              ? t('partiallyAvailable', {
                  quantity: item.quantity - item.stockPosition.quantityOutOfStock,
                })
              : undefined,
          backorderMessage:
            data.site.settings?.inventory?.showBackorderMessage &&
            !!item.stockPosition?.quantityBackordered
              ? (item.stockPosition.backorderMessage ?? undefined)
              : undefined,
        };
      }
    }

    const catalogProduct = item.catalogProductWithOptionSelections;
    const price: Price =
      (catalogProduct && pricesTransformer(catalogProduct, format, taxIncluded ? 'INC' : 'EX')) ??
      format.number(item.listPrice.value, {
        style: 'currency',
        currency: item.listPrice.currencyCode,
      });

    // One entry per chosen option (plus the brand). The cart shows them one per line; the joined
    // string is kept for anything that still reads `subtitle`.
    const details = [
      ...item.selectedOptions.map((option) => {
        switch (option.__typename) {
          case 'CartSelectedMultipleChoiceOption':
          case 'CartSelectedCheckboxOption':
            return `${option.name}: ${option.value}`;

          case 'CartSelectedNumberFieldOption':
            return `${option.name}: ${option.number}`;

          case 'CartSelectedMultiLineTextFieldOption':
          case 'CartSelectedTextFieldOption':
            return `${option.name}: ${option.text}`;

          case 'CartSelectedDateFieldOption':
            return `${option.name}: ${format.dateTime(new Date(option.date.utc))}`;

          default:
            return '';
        }
      }),
      item.brand ? `Brand: ${item.brand}` : '',
    ].filter(Boolean);

    return {
      typename: item.__typename,
      id: item.entityId,
      quantity: item.quantity,
      price,
      subtitle: details.join(', '),
      details,
      title: item.name,
      ...lineItemDetails(item, format),
      image: item.image?.url ? { src: item.image.url, alt: item.name } : undefined,
      href: new URL(item.url).pathname,
      selectedOptions: item.selectedOptions,
      productEntityId: item.productEntityId,
      variantEntityId: item.variantEntityId,
      inventoryMessages,
    };
  });

  // Custom items (made-to-order doors from /custom-doors) have no product behind them: no image,
  // no options, no link. The line name carries the spec, split here into title and subtitle.
  const customLineItems = cart.lineItems.customItems.map((item) => {
    const [title, ...spec] = item.name.split(LINE_NAME_SEPARATOR);

    return {
      typename: 'CartCustomItem',
      id: item.entityId,
      title: title ?? item.name,
      subtitle: spec.length > 0 ? spec.join(', ') : 'Made to order',
      sku: item.sku ?? undefined,
      quantity: item.quantity,
      price: format.number(item.listPrice.value, {
        style: 'currency',
        currency: item.listPrice.currencyCode,
      }),
      unitPrice: item.quantity > 0 ? item.extendedListPrice.value / item.quantity : undefined,
      currencyCode: item.extendedListPrice.currencyCode,
      lineTotal: format.number(item.extendedListPrice.value, {
        style: 'currency',
        currency: item.extendedListPrice.currencyCode,
      }),
      href: undefined,
      selectedOptions: [],
      productEntityId: 0,
      variantEntityId: 0,
      customName: item.name,
      customListPrice: item.listPrice.value,
    };
  });

  const totalCouponDiscount =
    checkout?.coupons.reduce((sum, coupon) => sum + coupon.discountedAmount.value, 0) ?? 0;

  const totalLineItemDiscount = [
    ...cart.lineItems.physicalItems,
    ...cart.lineItems.digitalItems,
  ].reduce((sum, item) => sum + item.discountedAmount.value, 0);

  const totalDiscount = cart.discountedAmount.value + totalLineItemDiscount;

  const giftCertificatesSummary =
    checkout?.giftCertificates.reduce<Array<{ code: string; used: number }>>((acc, c) => {
      acc.push({
        code: c.code,
        used: c.used.value,
      });

      return acc;
    }, []) ?? [];

  const shippingConsignment =
    checkout?.shippingConsignments?.find((consignment) => consignment.selectedShippingOption) ||
    checkout?.shippingConsignments?.[0];

  // The visitor's remembered ZIP (utility bar). When the cart has no estimate yet, the page quotes
  // shipping for it on load, so the summary is right without anyone typing.
  const deliveryZip = await getDeliveryZip();
  // Quote on load when a ZIP is known and the cart has no address yet, or has one saved without a
  // state code (older carts): without the code BigCommerce can't match the tax zone.
  const savedAddress = shippingConsignment?.address;
  const staleAddress = Boolean(
    savedAddress && !savedAddress.stateOrProvinceCode && deliveryZip?.state,
  );
  const needsEstimate = Boolean(deliveryZip) && (!savedAddress || staleAddress);
  // The quote runs from the shipping form on mount, with the checkout this render already has so
  // it skips a second cart read. Bound here: the form only sees a zero-argument action.
  const autoEstimate =
    needsEstimate && deliveryZip && checkout?.entityId
      ? {
          label: t('CheckoutSummary.Shipping.estimating', {
            place: formatDeliveryZip(deliveryZip),
          }),
          run: applyDeliveryZipToCart.bind(null, deliveryZip, {
            checkoutEntityId: checkout.entityId,
            consignmentEntityId: shippingConsignment?.entityId ?? null,
            lineItems: [...cart.lineItems.physicalItems, ...cart.lineItems.digitalItems].map(
              (item) => ({ lineItemEntityId: item.entityId, quantity: item.quantity }),
            ),
          }),
        }
      : undefined;

  const showShippingForm =
    shippingConsignment?.address && !shippingConsignment.selectedShippingOption;

  const checkoutUrl = data.site.settings?.url.checkoutUrl;

  return (
    <>
      <Slot label="Cart top content" snapshotId="cart-top-content" />
      <CartAnalyticsProvider data={Streamable.from(() => getAnalyticsData(cartId))}>
        {checkoutUrl ? <CheckoutPreconnect url={checkoutUrl} /> : null}
        <CartComponent
          breadcrumbs={[
            { label: t('Breadcrumbs.home'), href: '/' },
            { label: t('heading'), href: '/cart' },
          ]}
          cart={{
            lineItems: [...formattedLineItems, ...customLineItems],
            total: format.number(checkout?.grandTotal?.value || 0, {
              style: 'currency',
              currency: cart.currencyCode,
            }),
            subtotalValue: checkout?.subtotal?.value ?? 0,
            totalValue: checkout?.grandTotal?.value ?? 0,
            totalLabel: t('CheckoutSummary.total'),
            totalSubtitle:
              taxIncluded && checkout?.taxTotal
                ? t('CheckoutSummary.totalIncludesTax', {
                    tax: format.number(checkout.taxTotal.value, {
                      style: 'currency',
                      currency: cart.currencyCode,
                    }),
                  })
                : undefined,
            summaryItems: [
              {
                kind: 'subtotal' as const,
                label: t('CheckoutSummary.subTotal'),
                value: format.number(checkout?.subtotal?.value ?? 0, {
                  style: 'currency',
                  currency: cart.currencyCode,
                }),
              },
              totalDiscount > 0
                ? {
                    label: t('CheckoutSummary.discounts'),
                    value: `-${format.number(totalDiscount, {
                      style: 'currency',
                      currency: cart.currencyCode,
                    })}`,
                  }
                : null,
              totalCouponDiscount > 0
                ? {
                    label: t('CheckoutSummary.CouponCode.couponCode'),
                    value: `-${format.number(totalCouponDiscount, {
                      style: 'currency',
                      currency: cart.currencyCode,
                    })}`,
                  }
                : null,
              ...giftCertificatesSummary.map((gc) => ({
                label: `${t('GiftCertificate.giftCertificate')} (${gc.code})`,
                value: `-${format.number(gc.used, {
                  style: 'currency',
                  currency: cart.currencyCode,
                })}`,
              })),
            ].filter(exists),
            // Rendered under the shipping block: tax depends on the destination and the carrier.
            // BigCommerce only works it out once the cart has an address, so until then the row
            // says so instead of showing $0.00, which read as "no tax" (Arun, 20 Dec 2026).
            tax:
              !taxIncluded && checkout?.taxTotal
                ? {
                    // Worked out from the ZIP alone; checkout recomputes it from the full address.
                    label: t('CheckoutSummary.taxEstimated'),
                    value: taxValue({
                      amount: format.number(checkout.taxTotal.value, {
                        style: 'currency',
                        currency: cart.currencyCode,
                      }),
                      hasAddress: Boolean(savedAddress) && !staleAddress,
                      estimating: Boolean(autoEstimate),
                      pendingLabel: t('CheckoutSummary.taxPendingZip'),
                      calculatingLabel: t('CheckoutSummary.taxCalculating'),
                    }),
                  }
                : undefined,
          }}
          changeOptionsLabel={t('changeOptions')}
          checkoutAction={CHECKOUT_URL}
          checkoutLabel={t('proceedToCheckout')}
          columnLabels={{
            details: t('Columns.details'),
            price: t('Columns.price'),
            quantity: t('Columns.quantity'),
            total: t('Columns.total'),
          }}
          couponCode={{
            action: updateCouponCode,
            couponCodes: checkout?.coupons.map((coupon) => coupon.code) ?? [],
            ctaLabel: t('CheckoutSummary.CouponCode.apply'),
            label: t('CheckoutSummary.CouponCode.couponCode'),
            placeholder: t('CheckoutSummary.CouponCode.placeholder'),
            removeLabel: t('CheckoutSummary.CouponCode.removeCouponCode'),
          }}
          decrementLineItemLabel={t('decrement')}
          deleteLineItemLabel={t('removeItem')}
          emptyState={{
            title: t('Empty.title'),
            subtitle: t('Empty.subtitle'),
            cta: { label: t('Empty.cta'), href: '/shop-all' },
          }}
          giftCertificate={
            giftCertificatesEnabled
              ? {
                  action: updateGiftCertificate,
                  giftCertificateCodes: checkout?.giftCertificates.map((gc) => gc.code) ?? [],
                  ctaLabel: t('GiftCertificate.apply'),
                  label: t('GiftCertificate.giftCertificateCode'),
                  placeholder: tGiftCertificates('CheckBalance.inputPlaceholder'),
                  removeLabel: t('GiftCertificate.removeGiftCertificate'),
                }
              : undefined
          }
          incrementLineItemLabel={t('increment')}
          itemLabels={{ one: t('itemOne'), other: t('itemOther') }}
          key={`${cart.entityId}-${cart.version}`}
          lineItemAction={updateLineItem}
          lineItemActionPendingLabel={t('cartUpdateInProgress')}
          offersLabel={t('CheckoutSummary.offersAndRewards')}
          quantityLabel={t('quantity')}
          restoreLineItemAction={restoreLineItem}
          shipping={{
            action: updateShippingInfo,
            address: shippingConsignment?.address
              ? {
                  country: shippingConsignment.address.countryCode,
                  city:
                    shippingConsignment.address.city !== ''
                      ? (shippingConsignment.address.city ?? undefined)
                      : undefined,
                  // Prefer the code ("CT") for the "Bristol, CT 06010" line; BigCommerce fills the
                  // name field with "Connecticut" once the code is set.
                  state:
                    shippingConsignment.address.stateOrProvinceCode ||
                    shippingConsignment.address.stateOrProvince ||
                    undefined,
                  postalCode:
                    shippingConsignment.address.postalCode !== ''
                      ? (shippingConsignment.address.postalCode ?? undefined)
                      : undefined,
                }
              : undefined,
            shippingOptions: shippingConsignment?.availableShippingOptions
              ? shippingConsignment.availableShippingOptions.map((option) => ({
                  ...describeShippingOption(option.description),
                  value: option.entityId,
                  price: format.number(option.cost.value, {
                    style: 'currency',
                    currency: checkout?.cart?.currencyCode,
                  }),
                }))
              : undefined,
            shippingOption: shippingConsignment?.selectedShippingOption
              ? {
                  value: shippingConsignment.selectedShippingOption.entityId,
                  ...describeShippingOption(shippingConsignment.selectedShippingOption.description),
                  price: format.number(shippingConsignment.selectedShippingOption.cost.value, {
                    style: 'currency',
                    currency: checkout?.cart?.currencyCode,
                  }),
                }
              : undefined,
            showShippingForm,
            shippingLabel: taxIncluded
              ? t('CheckoutSummary.Shipping.shippingExcludingTax')
              : t('CheckoutSummary.Shipping.shipping'),
            addLabel: t('CheckoutSummary.Shipping.add'),
            changeLabel: t('CheckoutSummary.Shipping.change'),
            postalCodeLabel: t('CheckoutSummary.Shipping.zipCode'),
            postalCodeHint: t('CheckoutSummary.Shipping.zipHint'),
            estimateNote: t('CheckoutSummary.Shipping.estimateNote'),
            defaultPostalCode: deliveryZip?.zip,
            updateShippingOptionsLabel: t('CheckoutSummary.Shipping.updatedShippingOptions'),
            viewShippingOptionsLabel: t('CheckoutSummary.Shipping.viewShippingOptions'),
            cancelLabel: t('CheckoutSummary.Shipping.cancel'),
            editAddressLabel: t('CheckoutSummary.Shipping.editAddress'),
            shippingOptionsLabel: t('CheckoutSummary.Shipping.shippingOptions'),
            updateShippingLabel: t('CheckoutSummary.Shipping.updateShipping'),
            addShippingLabel: t('CheckoutSummary.Shipping.addShipping'),
            noShippingOptionsLabel: t('CheckoutSummary.Shipping.noShippingOptions'),
            autoEstimate,
          }}
          summaryTitle={t('CheckoutSummary.title')}
          title={t('heading')}
        />
      </CartAnalyticsProvider>
      <Slot label="Cart bottom content" snapshotId="cart-bottom-content" />
      <CartViewed
        currencyCode={cart.currencyCode}
        lineItems={lineItems}
        subtotal={checkout?.subtotal?.value}
      />
    </>
  );
}
