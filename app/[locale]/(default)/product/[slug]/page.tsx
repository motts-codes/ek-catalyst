import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { SearchParams } from 'nuqs/server';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import { Faq } from '@/vibes/soul/sections/faq';
import { FeaturedProductCarousel } from '@/vibes/soul/sections/featured-product-carousel';
import { FeaturesGrid } from '@/vibes/soul/sections/features-grid';
import { AboutRows } from '@/vibes/soul/sections/product-detail/about-rows';
import { ProductInformation } from '@/vibes/soul/sections/product-information';
import { auth, getSessionCustomerAccessToken } from '~/auth';
import { BreadcrumbSchema } from '~/components/seo/breadcrumb-schema';
import { faqTransformer } from '~/data-transformers/faq-transformer';
import { featuresGridTransformer } from '~/data-transformers/features-grid-transformer';
import { rewriteWysiwygContentUrls } from '~/data-transformers/html-content-transformer';
import { buildOptionDependencyMap } from '~/data-transformers/option-dependency-transformer';
import { pricesTransformer } from '~/data-transformers/prices-transformer';
import {
  customBadgeStyle,
  productCardTransformer,
} from '~/data-transformers/product-card-transformer';
import { productInfoFeaturesTransformer } from '~/data-transformers/product-info-features-transformer';
import {
  OptionPriceLabels,
  productOptionsTransformer,
} from '~/data-transformers/product-options-transformer';
import { collectionProgramPath, programListingPath } from '~/lib/cabinets/collection-url';
import { getFinishSwatches } from '~/lib/cabinets/finish-swatches';
import { EK_PHONE } from '~/lib/contact/phone';
import {
  COUNTERTOP_PHONE,
  COUNTERTOP_PRICE_UNIT,
  isQuotedCountertop,
  materialFromCategoryPaths,
  quotePageHref,
  stripCountertopPricingNote,
} from '~/lib/countertops/quote-form';
import { getPreferredCurrencyCode } from '~/lib/currency';
import { deliveryMessageFor, isShippingField } from '~/lib/delivery/delivery-message';
import { getMakeswiftPageMetadata } from '~/lib/makeswift';
import { ProductDetail } from '~/lib/makeswift/components/product-detail';
import { splitAboutRows } from '~/lib/products/about-rows';
import { splitDescriptionSpecs } from '~/lib/products/description-specs';
import { hiddenVariantSkus, pruneHiddenVariants } from '~/lib/products/hidden-variants';
import { getOptionPriceAdjusters, PriceAdjustment } from '~/lib/products/option-price-adjusters';
import { optionRulesFor } from '~/lib/products/option-rules';
import { optionValueImagesFor } from '~/lib/products/option-value-images';
import { hasVariantOnlyGallery } from '~/lib/products/variant-gallery';
import { getRecaptchaSiteKey } from '~/lib/recaptcha';
import { getMetadataAlternates } from '~/lib/seo/canonical';
import { socialMeta } from '~/lib/seo/social';
import { cardWishlistAction } from '~/lib/wishlist/card-wishlist-action';
import { getSavedItems } from '~/lib/wishlist/saved-items';

import { productCardAddToCartAction } from '../../(faceted)/product-card-add-to-cart';

import { addToCart } from './_actions/add-to-cart';
import { getMoreProductImages } from './_actions/get-more-images';
import { submitReview } from './_actions/submit-review';
import { ProductAnalyticsProvider } from './_components/product-analytics-provider';
import { ProductSchema } from './_components/product-schema';
import { ProductViewed } from './_components/product-viewed';
import { Reviews } from './_components/reviews';
import { WishlistButton } from './_components/wishlist-button';
import { WishlistButtonForm } from './_components/wishlist-button/form';
import {
  getProduct,
  getProductPageMetadata,
  getProductPricingAndRelatedProducts,
  getProductVariantsForSchema,
  getStreamableInventorySettingsQuery,
  getStreamableProduct,
  getStreamableProductInventory,
  getStreamableProductVariantInventory,
} from './page-data';

interface Props {
  params: Promise<{ slug: string; locale: string }>;
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const customerAccessToken = await getSessionCustomerAccessToken();

  const productId = Number(slug);

  const product = await getProductPageMetadata(productId, customerAccessToken);

  if (!product) {
    return notFound();
  }

  const makeswiftMetadata = await getMakeswiftPageMetadata({ path: product.path, locale });

  const { pageTitle, metaDescription, metaKeywords } = product.seo;
  const { url, altText: alt } = product.defaultImage || {};

  return {
    title: makeswiftMetadata?.title || pageTitle || product.name,
    description:
      makeswiftMetadata?.description ||
      metaDescription ||
      `${product.plainTextDescription.replaceAll(/\s+/g, ' ').trim().slice(0, 150)}...`,
    ...(metaKeywords && { keywords: metaKeywords.split(',') }),
    alternates: await getMetadataAlternates({ path: product.path, locale }),
    // The product photo at a real size (the raw URL carries a {:size} placeholder).
    ...socialMeta({
      path: product.path,
      image: url
        ? { url: url.replace('{:size}', '1200x1200'), alt: alt || product.name }
        : undefined,
    }),
  };
}

type ProductForDefaults = NonNullable<Awaited<ReturnType<typeof getProduct>>['product']>;

interface Selection {
  optionEntityId: number;
  valueEntityId: number;
}

// The option values to preselect for required multiple-choice options the URL doesn't set.
function defaultOptionSelections(product: ProductForDefaults, chosen: Selection[]): Selection[] {
  const chosenIds = new Set(chosen.map((selection) => selection.optionEntityId));
  const required = removeEdgesAndNodes(product.productOptions).filter(
    (option) => option.isRequired && !chosenIds.has(option.entityId) && 'values' in option,
  );

  if (required.length === 0) return [];

  // Prefer a purchasable variant that agrees with what the URL already chose (the colour from a
  // card swatch), so the size the page opens on exists in that colour; else the first
  // purchasable one: a combination that exists and can be bought.
  const variants = removeEdgesAndNodes(product.variants);
  const variantValues = (candidate: (typeof variants)[number]) =>
    removeEdgesAndNodes(candidate.productOptions).flatMap((option) =>
      'values' in option
        ? removeEdgesAndNodes(option.values).map((value) => ({
            optionEntityId: option.entityId,
            valueEntityId: value.entityId,
          }))
        : [],
    );
  const agreesWithChosen = (candidate: (typeof variants)[number]) => {
    const values = variantValues(candidate);

    return chosen.every((selection) =>
      values.some(
        (value) =>
          value.optionEntityId === selection.optionEntityId &&
          value.valueEntityId === selection.valueEntityId,
      ),
    );
  };
  const variant =
    variants.find((candidate) => candidate.isPurchasable && agreesWithChosen(candidate)) ??
    variants.find((candidate) => candidate.isPurchasable);
  const fromVariant = variant
    ? removeEdgesAndNodes(variant.productOptions).flatMap((option) => {
        const valueEntityId =
          'values' in option ? removeEdgesAndNodes(option.values)[0]?.entityId : undefined;

        return valueEntityId != null ? [{ optionEntityId: option.entityId, valueEntityId }] : [];
      })
    : [];

  return required.flatMap((option) => {
    const picked = fromVariant.find((selection) => selection.optionEntityId === option.entityId);

    if (picked) return [picked];

    // A variant option opens on its first value so the page shows a real variant. A modifier
    // (a question on the custom door) opens on its BigCommerce default only: with none set,
    // the shopper has to answer, as on BigCommerce's own storefront.
    const values = 'values' in option ? removeEdgesAndNodes(option.values) : [];
    const value =
      values.find((candidate) => candidate.isDefault) ??
      ('isVariantOption' in option && option.isVariantOption ? values[0] : undefined);

    return value ? [{ optionEntityId: option.entityId, valueEntityId: value.entityId }] : [];
  });
}

// Marketing pills above the product name, driven by the __is_bestseller / __is_trending custom
// fields (only when the value is exactly "yes"), plus the free-text __badge ("SHIPS NEXT DAY" on
// the vanity tops). Products without these fields show no pills. The __ prefix keeps them out of
// the Product Details spec table (which filters out all __-prefixed fields).
function pdpBadges(
  productFlags: Array<{ name: string; value: string | null }>,
): Array<{ label: string; color: string; textColor?: string }> {
  const isFlagYes = (name: string) =>
    productFlags
      .find((field) => field.name === name)
      ?.value?.trim()
      .toLowerCase() === 'yes';
  const customBadge =
    productFlags.find((field) => field.name === '__badge')?.value?.trim() || undefined;

  return [
    isFlagYes('__is_new') && { label: 'New', color: 'var(--pill-new-background)' },
    isFlagYes('__is_bestseller') && {
      label: 'Bestseller',
      color: 'var(--pill-bestseller-background)',
    },
    isFlagYes('__is_trending') && { label: 'Trending', color: 'var(--pill-trending-background)' },
    customBadge != null && customBadgeStyle(customBadge),
  ].filter((badge): badge is { label: string; color: string; textColor?: string } =>
    Boolean(badge),
  );
}

// The same defaults applied to the form fields, so the option shows as selected.
async function withDefaultSelections<F extends { name: string; defaultValue?: unknown }>(
  fields: Promise<F[]>,
  defaults: Selection[],
): Promise<F[]> {
  return (await fields).map((field) => {
    const picked = defaults.find((selection) => String(selection.optionEntityId) === field.name);

    return picked ? { ...field, defaultValue: String(picked.valueEntityId) } : field;
  });
}

// "+$1.00" / "−5%" beside an option value that changes the price, as Amazon lists size add-ons.
function formatPriceAdjustment(
  adjustment: PriceAdjustment,
  format: Awaited<ReturnType<typeof getFormatter>>,
  currency: string,
): string {
  const sign = adjustment.amount > 0 ? '+' : '\u2212';
  const amount = Math.abs(adjustment.amount);
  const body =
    adjustment.kind === 'percentage'
      ? `${amount}%`
      : format.number(amount, { style: 'currency', currency });

  return `${sign}${body}`;
}

// A snake_case custom-field name as a label: "door_shelf_drawer" -> "Door / shelf / drawer".
// Names with spaces or capitals are the merchant's own wording and pass through untouched.
function humanizeFieldName(name: string): string {
  if (!/^[a-z0-9]+(?:_[a-z0-9]+)+$/.test(name)) return name;

  const words = name.split('_').join(' / ');

  return words.charAt(0).toUpperCase() + words.slice(1);
}

// Cabinet SKUs carry their program in the "Program" custom field (Assembled / RTA). Their
// breadcrumb gets the program crumb that the collection page shows (Home / Cabinets / Assembled /
// Avon… / product), and the collection crumb links to that program's view of the collection, so
// "back" keeps the visitor in the journey they came from.
function withCabinetProgramCrumb(
  crumbs: Array<{ label: string; href: string }>,
  customFields: Array<{ name: string; value: string }>,
): Array<{ label: string; href: string }> {
  const last = crumbs[crumbs.length - 1];
  const raw = customFields
    .find((field) => field.name === 'Program')
    ?.value.trim()
    .toLowerCase();
  const PROGRAMS = { assembled: 'Assembled', rta: 'RTA' } as const;
  const program = raw === 'rta' || raw === 'assembled' ? raw : null;

  if (last == null || crumbs.length < 2 || !last.href.startsWith('/cabinets/') || program == null) {
    return crumbs;
  }

  return [
    ...crumbs.slice(0, -1),
    { label: PROGRAMS[program], href: programListingPath(program) },
    { label: last.label, href: collectionProgramPath(last.href, program) },
  ];
}

export default async function Product({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const options = await searchParams;

  // "Change options" from the cart: the line to replace and its quantity.
  const editLineItemId = typeof options.editLine === 'string' ? options.editLine : undefined;
  const defaultQuantity =
    typeof options.qty === 'string' && Number(options.qty) > 0 ? Number(options.qty) : undefined;

  // A repeated key (`?123=4&123=4`, from an older card link) arrives as an array: take its last
  // value rather than dropping the whole selection.
  const lastValue = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[value.length - 1] : value;
  const optionValueIds = Object.keys(options)
    .map((option) => ({
      optionEntityId: Number(option),
      valueEntityId: Number(lastValue(options[option])),
    }))
    .filter(
      (option) => !Number.isNaN(option.optionEntityId) && !Number.isNaN(option.valueEntityId),
    );

  const customerAccessToken = await getSessionCustomerAccessToken();
  const detachedWishlistFormId = 'product-add-to-wishlist-form';

  setRequestLocale(locale);

  const t = await getTranslations('Product');
  const format = await getFormatter();

  const productId = Number(slug);

  const [{ product: fullProduct, settings }, recaptchaSiteKey] = await Promise.all([
    getProduct(productId, customerAccessToken),
    getRecaptchaSiteKey(),
  ]);
  // Without the variants this storefront does not sell (lib/products/hidden-variants.ts).
  const baseProduct = pruneHiddenVariants(fullProduct, productId);
  const hiddenSkus = hiddenVariantSkus(productId);

  const reviewsEnabled = Boolean(settings?.reviews.enabled && !settings.display.showProductRating);
  const showRating = Boolean(settings?.reviews.enabled && settings.display.showProductRating);
  const taxDisplay = settings?.tax?.pdp;

  if (!baseProduct) {
    return notFound();
  }

  // With nothing chosen in the URL, open on a real variant: the first purchasable one (so the
  // combination exists), else each required option's default or first value. The price, stock
  // and the form then show that variant instead of a range and "Select … for availability".
  const defaultSelections = defaultOptionSelections(baseProduct, optionValueIds);

  optionValueIds.push(...defaultSelections);

  // Price add-ons for the option values (modifier adjusters), formatted in the shopper's currency.
  // Only products with choice options can have them; the lookup is cached for an hour.
  const optionPriceLabels: Promise<OptionPriceLabels> = (async () => {
    const hasChoices = removeEdgesAndNodes(baseProduct.productOptions).some(
      (option) => option.__typename === 'MultipleChoiceOption',
    );

    if (!hasChoices) return new Map<number, string>();

    const [adjusters, currencyCode] = await Promise.all([
      getOptionPriceAdjusters(productId),
      getPreferredCurrencyCode(),
    ]);

    return new Map(
      Array.from(adjusters, ([valueId, adjustment]) => [
        valueId,
        formatPriceAdjustment(adjustment, format, currencyCode ?? 'USD'),
      ]),
    );
  })();

  // Breadcrumbs: Home / <category trail> / <product name>.
  // A product can be assigned to several categories at once — including both a parent
  // (e.g. "Appliances") and its child ("Fridges & Freezers"). BigCommerce returns them in
  // assignment order, not deepest-first, so we pick the category whose breadcrumb trail is
  // longest (the most specific one) to get the full trail down to the subcategory.
  const categories = removeEdgesAndNodes(baseProduct.categories);
  const deepestCategory = categories.reduce<(typeof categories)[number] | undefined>(
    (deepest, category) => {
      const depth = removeEdgesAndNodes(category.breadcrumbs).length;
      const deepestDepth = deepest ? removeEdgesAndNodes(deepest.breadcrumbs).length : 0;

      return depth > deepestDepth ? category : deepest;
    },
    undefined,
  );
  const categoryCrumbs = deepestCategory
    ? removeEdgesAndNodes(deepestCategory.breadcrumbs).map(({ name, path }) => ({
        label: name,
        href: path ?? '#',
      }))
    : [];
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    ...withCabinetProgramCrumb(categoryCrumbs, removeEdgesAndNodes(baseProduct.customFields)),
    { label: baseProduct.name, href: baseProduct.path },
  ];

  // The __fulfillment custom field (delivery/pickup message) is shown in the purchase panel, not
  // in specifications. Present on products across categories; absent -> no fulfillment box.
  const fulfillmentMessage = removeEdgesAndNodes(baseProduct.customFields)
    .find((field) => field.name === '__fulfillment')
    ?.value?.trim();

  // Countertops are quoted, not carted: a product in any Countertops category (Samples excepted)
  // gets "Request a quote" + "Call to order" instead of the purchase panel, and its price reads
  // per sq. ft. Decided from the category paths (lib/countertops/quote-form); the __quote_only /
  // __price_unit custom fields override when present.
  const customField = (name: string) =>
    removeEdgesAndNodes(baseProduct.customFields)
      .find((field) => field.name === name)
      ?.value.trim();
  const categoryPaths = categories.flatMap((category) =>
    removeEdgesAndNodes(category.breadcrumbs).map((crumb) => crumb.path),
  );
  const quoteOnly = isQuotedCountertop(categoryPaths, customField('__quote_only'));
  // Show / require / disable rules between the product's options (the custom door;
  // lib/products/option-rules).
  const optionRules = optionRulesFor(productId);
  // First trust-block row (e.g. "Ships Next Day", "2 Day Pickup"): the store's "Shipping" custom
  // field, else the category default (lib/delivery/delivery-message). Absent -> "Shipping policy".
  const deliveryMessage = deliveryMessageFor(
    categoryPaths,
    removeEdgesAndNodes(baseProduct.customFields),
  );
  const priceUnit = customField('__price_unit') ?? (quoteOnly ? COUNTERTOP_PRICE_UNIT : undefined);
  // Quote-only products lose the "Please call … for pricing" line (the buttons say it).
  // The "Specifications:" block EK writes into descriptions becomes Product Information rows
  // (lib/products/description-specs); the prose before it stays as "About this item".
  const { about: description, specs: descriptionSpecs } = splitDescriptionSpecs(
    quoteOnly
      ? stripCountertopPricingNote(baseProduct.description, baseProduct.name)
      : baseProduct.description,
  );

  // "N bought in past month" social-proof count, from the __bought_last_month custom field.
  // Framework is real (see docs/BOUGHT-COUNT-SYNC.md): a scheduled job will write actual last-30-day
  // order tallies into this field. For now (sandbox store, no orders) it's seeded with dummy values
  // on a few products. Absent / non-numeric / below threshold -> no badge.
  const boughtLastMonthRaw = removeEdgesAndNodes(baseProduct.customFields)
    .find((field) => field.name === '__bought_last_month')
    ?.value?.replace(/[^0-9]/g, '');
  const boughtLastMonth =
    boughtLastMonthRaw && boughtLastMonthRaw !== '' ? Number(boughtLastMonthRaw) : undefined;

  const badges = pdpBadges(removeEdgesAndNodes(baseProduct.customFields));

  // Features grid (from the `features/grid` JSON metafield). Null when the product has none.
  const featuresGrid = featuresGridTransformer(baseProduct.featuresMetafield);

  // FAQ (from the `faq/list` JSON metafield). Null when the product has none.
  const faq = faqTransformer(baseProduct.faqMetafield);

  // Product Information > Features list (product_info/features metafield). Null -> col 1 hidden.
  const productInfoFeatures = productInfoFeaturesTransformer(
    baseProduct.productInfoFeaturesMetafield,
  );

  const streamableProduct = Streamable.from(async () => {
    const variables = {
      entityId: Number(productId),
      optionValueIds,
      useDefaultOptionSelections: true,
    };

    const product = await getStreamableProduct(variables, customerAccessToken);

    if (!product) {
      return notFound();
    }

    return product;
  });

  const streamableProductSku = Streamable.from(async () => (await streamableProduct).sku);

  const streamableProductInventory = Streamable.from(async () => {
    const variables = {
      entityId: Number(productId),
      optionValueIds,
      useDefaultOptionSelections: true,
    };

    const product = await getStreamableProductInventory(variables, customerAccessToken);

    if (!product) {
      return notFound();
    }

    return product;
  });

  const streamableProductVariantInventory = Streamable.from(async () => {
    const product = await streamableProductInventory;

    if (!product.inventory.hasVariantInventory) {
      return undefined;
    }

    const variables = {
      productId,
      sku: product.sku,
    };

    const variants = await getStreamableProductVariantInventory(variables, customerAccessToken);

    if (!variants) {
      return undefined;
    }

    return removeEdgesAndNodes(variants).find((v) => v.sku === product.sku);
  });

  // The variant family for the structured data (ProductGroup + hasVariant), only when there is
  // one: single-variant products keep the plain Product record.
  const streamableSchemaVariants = Streamable.from(async () =>
    removeEdgesAndNodes(baseProduct.variants).length > 1
      ? (await getProductVariantsForSchema(productId, customerAccessToken)).filter(
          (variant) => !hiddenSkus.has(variant.sku),
        )
      : [],
  );

  const streamableProductPricingAndRelatedProducts = Streamable.from(async () => {
    const currencyCode = await getPreferredCurrencyCode();

    const variables = {
      entityId: Number(productId),
      optionValueIds,
      useDefaultOptionSelections: true,
      currencyCode,
    };

    return await getProductPricingAndRelatedProducts(variables, customerAccessToken);
  });

  const streamablePrices = Streamable.from(async () => {
    const product = await streamableProductPricingAndRelatedProducts;

    if (!product) {
      return null;
    }

    return pricesTransformer(product, format, taxDisplay) ?? null;
  });

  const streamableImages = Streamable.from(async () => {
    const product = await streamableProduct;

    const images = removeEdgesAndNodes(product.images)
      .filter((image) => image.url !== product.defaultImage?.url)
      .map((image) => ({
        src: image.url,
        alt: image.altText,
      }));

    // One picture per colour (lib/products/variant-gallery): the selected variant's image, which
    // is not one of the product-level images, is the whole gallery.
    if (
      hasVariantOnlyGallery(productId) &&
      product.defaultImage &&
      !removeEdgesAndNodes(product.images).some((image) => image.url === product.defaultImage?.url)
    ) {
      return {
        images: [{ src: product.defaultImage.url, alt: product.defaultImage.altText }],
        pageInfo: { ...product.images.pageInfo, hasNextPage: false },
      };
    }

    return {
      images: product.defaultImage
        ? [{ src: product.defaultImage.url, alt: product.defaultImage.altText }, ...images]
        : images,
      pageInfo: product.images.pageInfo,
    };
  });

  const streameableCtaLabel = Streamable.from(async () => {
    const product = await streamableProductInventory;

    if (product.availabilityV2.status === 'Unavailable') {
      return t('ProductDetails.Submit.unavailable');
    }

    if (product.availabilityV2.status === 'Preorder') {
      return t('ProductDetails.Submit.preorder');
    }

    if (!product.inventory.isInStock) {
      return t('ProductDetails.Submit.outOfStock');
    }

    return editLineItemId
      ? t('ProductDetails.Submit.updateCartItem')
      : t('ProductDetails.Submit.addToCart');
  });

  // Out of stock (but not discontinued or preorder): the form swaps the cart buttons for a green
  // "Call to order" link, since the API would refuse the add anyway.
  const streamableCallToOrderHref = Streamable.from(async () => {
    const product = await streamableProductInventory;

    if (product.availabilityV2.status !== 'Available') {
      return null;
    }

    return product.inventory.isInStock ? null : EK_PHONE.href;
  });

  const streameableCtaDisabled = Streamable.from(async () => {
    const product = await streamableProductInventory;

    if (product.availabilityV2.status === 'Unavailable') {
      return true;
    }

    if (product.availabilityV2.status === 'Preorder') {
      return false;
    }

    if (!product.inventory.isInStock) {
      return true;
    }

    return false;
  });

  // Stock badge state — variant-aware (same inventory stream as the CTA) and consistent with the
  // Add-to-cart button: only 'out' when genuinely not purchasable. Preorder is purchasable, so it
  // is treated as in-stock for the badge (never shows red next to an enabled button).
  // 'limited' when the available quantity is 1–4 (needs a real quantity; if the store doesn't
  // expose stock levels, availableToSell is null and we fall back to plain 'in').
  // DEPENDENCY: the 'limited' state requires the store's "Display stock levels on storefront"
  // inventory setting to be ON — that's what exposes availableToSell to the storefront API. If
  // that setting is turned off, availableToSell goes null and 'limited' silently stops firing
  // (everything in-stock just shows 'in'). Do not hide the stock UI by toggling that setting off.
  // Available stock as a number (variant-aware), or null when the store doesn't expose stock
  // levels or the product tracks nothing meaningful. Shared by the stock badge AND the quantity
  // cap so they read one computation and re-resolve together on variant change.
  // Preorder returns null (uncapped by stock — it's purchasable beyond on-hand quantity).
  const streamableAvailableStock = Streamable.from(async () => {
    const product = await streamableProductInventory;

    if (product.availabilityV2.status === 'Preorder') {
      return null;
    }

    // streamableProductInventory is queried WITH the selected optionValueIds, so
    // product.inventory.aggregated.availableToSell is already the selected variant's quantity —
    // no separate by-SKU variant lookup needed (and variant SKUs can be empty, which broke that).
    return product.inventory.aggregated?.availableToSell ?? null;
  });

  // Badge state: 'out' | 'in' | { low: N } (shows "Only N in stock" when 1–4 available).
  const streamableStockStatus = Streamable.from(async () => {
    const product = await streamableProductInventory;

    if (product.availabilityV2.status === 'Unavailable') {
      return 'out' as const;
    }

    if (product.availabilityV2.status === 'Preorder') {
      return 'in' as const;
    }

    if (!product.inventory.isInStock) {
      return 'out' as const;
    }

    const availableToSell = await streamableAvailableStock;

    if (availableToSell != null && availableToSell > 0 && availableToSell < 5) {
      return { low: availableToSell };
    }

    return 'in' as const;
  });

  const streamableInventorySettings = Streamable.from(async () => {
    return await getStreamableInventorySettingsQuery(customerAccessToken);
  });

  const getBackorderAvailabilityPrompt = ({
    showBackorderAvailabilityPrompt,
    backorderAvailabilityPrompt,
    availableForBackorder,
    unlimitedBackorder,
  }: {
    showBackorderAvailabilityPrompt: boolean;
    backorderAvailabilityPrompt: string | null;
    availableForBackorder?: number | null;
    unlimitedBackorder?: boolean;
  }) => {
    if (!showBackorderAvailabilityPrompt || !backorderAvailabilityPrompt) {
      return null;
    }

    const hasBackorderAvailablity = !!availableForBackorder || unlimitedBackorder;

    if (!hasBackorderAvailablity) {
      return null;
    }

    return backorderAvailabilityPrompt;
  };

  const streamableStockDisplayData = Streamable.from(async () => {
    const [product, variant, inventorySetting] = await Streamable.all([
      streamableProductInventory,
      streamableProductVariantInventory,
      streamableInventorySettings,
    ]);

    if (!inventorySetting) {
      return null;
    }

    let inventory;

    if (product.inventory.hasVariantInventory) {
      inventory = variant?.inventory;
    } else {
      inventory = product.inventory;
    }

    if (!inventory) {
      return null;
    }

    const {
      stockLevelDisplay,
      showBackorderAvailabilityPrompt,
      showBackorderMessage,
      showQuantityOnBackorder,
      backorderAvailabilityPrompt,
    } = inventorySetting;

    // The store's default out-of-stock message ("Call … to place order") is replaced by the
    // "Call to order" button, so nothing is shown here.
    if (!inventory.isInStock) {
      return null;
    }

    const {
      availableToSell,
      warningLevel,
      availableOnHand,
      availableForBackorder,
      unlimitedBackorder,
    } = inventory.aggregated ?? {};

    if (stockLevelDisplay === 'DONT_SHOW') {
      return null;
    }

    const showsBackorderInfo =
      showBackorderAvailabilityPrompt || showBackorderMessage || showQuantityOnBackorder;

    // if no backorder info is to be displayed, then availableToSell is the stock quantity to be used
    const stockQuantity = showsBackorderInfo ? availableOnHand : availableToSell;

    if (!showsBackorderInfo && !stockQuantity) {
      return null;
    }

    if (stockLevelDisplay === 'SHOW_WHEN_LOW') {
      if (!warningLevel) {
        return null;
      }

      if (stockQuantity && stockQuantity > warningLevel) {
        return null;
      }
    }

    const availabilityMessage = getBackorderAvailabilityPrompt({
      showBackorderAvailabilityPrompt,
      backorderAvailabilityPrompt,
      availableForBackorder,
      unlimitedBackorder,
    });

    if (!availabilityMessage && stockQuantity === undefined) {
      return null;
    }

    return {
      stockLevelMessage: t('ProductDetails.currentStock', {
        quantity: stockQuantity ?? 0,
      }),
      backorderAvailabilityPrompt: availabilityMessage,
    };
  });

  const streamableBackorderDisplayData = Streamable.from(async () => {
    const [product, variant, inventorySetting] = await Streamable.all([
      streamableProductInventory,
      streamableProductVariantInventory,
      streamableInventorySettings,
    ]);

    let inventory;

    if (!product.inventory.hasVariantInventory) {
      inventory = product.inventory;
    } else {
      inventory = variant?.inventory;
    }

    if (!inventory?.aggregated || !inventorySetting) {
      return {
        availableOnHand: 0,
        availableForBackorder: 0,
        unlimitedBackorder: false,
        showQuantityOnBackorder: false,
        backorderMessage: null,
      };
    }

    const inventoryData = {
      availableOnHand: inventory.aggregated.availableOnHand,
      availableForBackorder: inventory.aggregated.availableForBackorder ?? 0,
      unlimitedBackorder: inventory.aggregated.unlimitedBackorder,
    };

    const { showQuantityOnBackorder, showBackorderMessage } = inventorySetting;

    const hasBackorderAvailablity =
      inventoryData.availableForBackorder > 0 || inventoryData.unlimitedBackorder;

    if (!hasBackorderAvailablity || !showBackorderMessage) {
      return {
        ...inventoryData,
        showQuantityOnBackorder: showQuantityOnBackorder && hasBackorderAvailablity,
        backorderMessage: null,
      };
    }

    let variantLocations;

    if (product.inventory.hasVariantInventory) {
      variantLocations = variant?.inventory?.byLocation;
    } else {
      const variants = removeEdgesAndNodes(product.variants);
      const baseVariant = variants.find((v) => v.sku === product.sku);

      variantLocations = baseVariant?.inventory?.byLocation;
    }

    if (!variantLocations) {
      return {
        ...inventoryData,
        showQuantityOnBackorder,
        backorderMessage: null,
      };
    }

    const inventoryByLocation = removeEdgesAndNodes(variantLocations).at(0);

    return {
      ...inventoryData,
      showQuantityOnBackorder,
      backorderMessage: inventoryByLocation?.backorderMessage || null,
    };
  });

  // The specification rows (SKU, weight, condition, custom fields). Extracted so they feed the
  // "Product Information" section's Product Details table, and are NO LONGER in the accordion.
  const streamableSpecifications = Streamable.from(async () => {
    const product = await streamableProduct;

    const customFields = removeEdgesAndNodes(product.customFields);
    // A custom field the description's Specifications block already states (Product Type vs
    // "Product type") is not repeated.
    const specKeys = new Set(descriptionSpecs.map((spec) => spec.name.trim().toLowerCase()));

    return (
      [
        { name: t('ProductDetails.Accordions.sku'), value: product.sku },
        {
          name: t('ProductDetails.Accordions.weight'),
          value:
            product.weight?.value != null ? `${product.weight.value} ${product.weight.unit}` : '',
        },
        { name: t('ProductDetails.Accordions.condition'), value: product.condition },
        ...customFields
          // Exclude all __-prefixed fields — they drive UI (fulfillment box, marketing pills), not
          // spec rows — "Shipping", which is the delivery line in the purchase panel, and
          // "Program", the cabinet listing's Assembled/RTA filter key (the description's
          // Assembly row says it in words).
          .filter(
            (field) =>
              !field.name.startsWith('__') &&
              !isShippingField(field.name) &&
              field.name.trim().toLowerCase() !== 'program',
          )
          .filter((field) => !specKeys.has(field.name.trim().toLowerCase()))
          // Live-store field names like "door_shelf_drawer" read as "Door / shelf / drawer".
          .map((field) => ({ name: humanizeFieldName(field.name), value: field.value })),
      ]
        // Drop any spec row without a value (empty SKU/condition, missing custom fields, etc.).
        .filter(
          (spec): spec is { name: string; value: string } =>
            spec.value != null && spec.value.trim() !== '',
        )
    );
  });

  const streameableAccordions = Streamable.from(async () => {
    const product = await streamableProduct;

    return [
      ...(product.warranty
        ? [
            {
              title: t('ProductDetails.Accordions.warranty'),
              content: (
                <div
                  className="prose"
                  dangerouslySetInnerHTML={{
                    __html: rewriteWysiwygContentUrls(product.warranty),
                  }}
                />
              ),
            },
          ]
        : []),
    ];
  });

  const streameableRelatedProducts = Streamable.from(async () => {
    const product = await streamableProductPricingAndRelatedProducts;

    if (!product) {
      return [];
    }

    const relatedProducts = removeEdgesAndNodes(product.relatedProducts);

    return productCardTransformer(
      relatedProducts,
      format,
      undefined,
      undefined,
      taxDisplay,
      undefined,
      undefined,
      await getFinishSwatches(),
    );
  });

  const streamableMinQuantity = Streamable.from(async () => {
    const product = await streamableProduct;

    return product.minPurchaseQuantity;
  });

  // Effective quantity cap = min(available stock, max-purchase-quantity setting). Whichever are
  // set constrain it; if neither, no cap (null). This flows to the form's `maxQuantity`,
  // which caps BOTH the +/- input AND the zod validation, so typing and clicking agree with the
  // server. `maxPurchaseQuantity` of 0 means "no limit" in BigCommerce. Falls back to the
  // purchase-limit only when stock is unknown (store setting off) or preorder (availableStock null).
  const streamableMaxQuantity = Streamable.from(async () => {
    const product = await streamableProduct;
    const availableStock = await streamableAvailableStock;

    const purchaseLimit =
      product.maxPurchaseQuantity != null && product.maxPurchaseQuantity > 0
        ? product.maxPurchaseQuantity
        : undefined;

    const caps = [purchaseLimit, availableStock ?? undefined].filter(
      (n): n is number => typeof n === 'number',
    );

    return caps.length > 0 ? Math.min(...caps) : null;
  });

  const streamableAnalyticsData = Streamable.from(async () => {
    const [extendedProduct, pricingProduct] = await Streamable.all([
      streamableProduct,
      streamableProductPricingAndRelatedProducts,
    ]);

    return {
      id: extendedProduct.entityId,
      name: extendedProduct.name,
      sku: extendedProduct.sku,
      brand: extendedProduct.brand?.name ?? '',
      price: pricingProduct?.pricesIncludingTax?.price.value ?? 0,
      currency: pricingProduct?.pricesIncludingTax?.price.currencyCode ?? '',
    };
  });

  const streamableUser = Streamable.from(async () => {
    const session = await auth();
    const firstName = session?.user?.firstName ?? '';
    const lastName = session?.user?.lastName ?? '';

    if (!firstName || !lastName) {
      return { email: session?.user?.email ?? '', name: '' };
    }

    const lastInitial = lastName.charAt(0).toUpperCase();
    const obfuscatedName = `${firstName} ${lastInitial}.`;

    return { email: session?.user?.email ?? '', name: obfuscatedName };
  });

  return (
    <>
      <ProductAnalyticsProvider data={streamableAnalyticsData}>
        <ProductDetail
          action={addToCart}
          additionalActions={
            <WishlistButton
              formId={detachedWishlistFormId}
              productId={productId}
              productSku={streamableProductSku}
            />
          }
          additionalInformationTitle={t('ProductDetails.additionalInformation')}
          breadcrumbs={breadcrumbs}
          callToOrderHref={streamableCallToOrderHref}
          ctaDisabled={streameableCtaDisabled}
          ctaLabel={streameableCtaLabel}
          decrementLabel={t('ProductDetails.decreaseQuantity')}
          defaultQuantity={defaultQuantity}
          deliveryMessage={deliveryMessage}
          editLineItemId={editLineItemId}
          emptySelectPlaceholder={t('ProductDetails.emptySelectPlaceholder')}
          fields={withDefaultSelections(
            optionPriceLabels.then(async (labels) =>
              productOptionsTransformer(
                baseProduct.productOptions,
                labels,
                optionValueImagesFor(productId),
                // Every PDP gets the swatch hover card / touch tile (cabinets included, since
                // 15 Dec 2026); only cabinet collection pages keep their own swatch behaviour.
                true,
                optionRules?.rules,
                await getFinishSwatches(),
              ),
            ),
            defaultSelections,
          )}
          fulfillmentMessage={fulfillmentMessage}
          incrementLabel={t('ProductDetails.increaseQuantity')}
          loadMoreImagesAction={getMoreProductImages}
          optionDependencyMap={buildOptionDependencyMap(baseProduct.variants?.edges)}
          prefetch={true}
          priceUnit={priceUnit}
          product={{
            id: baseProduct.entityId.toString(),
            title: baseProduct.name,
            // No description (e.g. countertops) -> no "About this item" block at all.
            // Bold-labelled bullet lists become label/value rows (lib/products/about-rows).
            description:
              description.trim() === '' ? null : (
                <div>
                  {splitAboutRows(description).map((segment, index) =>
                    segment.kind === 'rows' ? (
                      <AboutRows key={index} rows={segment.rows} />
                    ) : (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: rewriteWysiwygContentUrls(segment.html),
                        }}
                        key={index}
                      />
                    ),
                  )}
                </div>
              ),
            href: baseProduct.path,
            images: streamableImages,
            price: streamablePrices,
            reviewsEnabled,
            showRating,
            numberOfReviews: baseProduct.reviewSummary.numberOfReviews,
            subtitle: baseProduct.brand?.name,
            subtitleHref: baseProduct.brand?.path,
            sku: streamableProductSku,
            boughtLastMonth,
            badges,
            rating: baseProduct.reviewSummary.averageRating,
            accordions: streameableAccordions,
            minQuantity: streamableMinQuantity,
            maxQuantity: streamableMaxQuantity,
            stockDisplayData: streamableStockDisplayData,
            backorderDisplayData: streamableBackorderDisplayData,
          }}
          productId={baseProduct.entityId}
          quantityLabel={t('ProductDetails.quantity')}
          quoteOnly={
            quoteOnly
              ? {
                  quoteHref: quotePageHref(
                    baseProduct.name,
                    materialFromCategoryPaths(categoryPaths),
                  ),
                  phoneHref: COUNTERTOP_PHONE.href,
                  phoneLabel: COUNTERTOP_PHONE.label,
                }
              : undefined
          }
          recaptchaSiteKey={recaptchaSiteKey}
          requiredMarks={optionRules?.requiredMarks === true}
          reviewFormAction={submitReview}
          stockStatus={streamableStockStatus}
          thumbnailLabel={t('ProductDetails.thumbnail')}
          user={streamableUser}
        />
      </ProductAnalyticsProvider>

      {/* Full-width (edge-to-edge) separator between the main product area and the sections below.
          Rendered here (not inside ProductInformation) so it always shows, even when a product has
          no Product Information content. */}
      <hr className="w-full border-t border-[hsl(var(--product-detail-divider))] max-sm:hidden" />

      <Stream fallback={null} value={streamableSpecifications}>
        {(specifications) => (
          <ProductInformation
            features={productInfoFeatures}
            specifications={specifications}
            specs={descriptionSpecs}
          />
        )}
      </Stream>

      <FeaturesGrid featuresGrid={featuresGrid} />

      {/* Related products on the same pale grey the category grids use, so the band marks where
          the product's own information ends and the cards read as they do on listing pages. */}
      <FeaturedProductCarousel
        addToCartAction={productCardAddToCartAction}
        className="border-t border-contrast-100 bg-[#f9fafd]"
        density="compact"
        emptyStateSubtitle={t('RelatedProducts.browseCatalog')}
        emptyStateTitle={t('RelatedProducts.noRelatedProducts')}
        nextLabel={t('RelatedProducts.nextProducts')}
        previousLabel={t('RelatedProducts.previousProducts')}
        products={streameableRelatedProducts}
        savedItems={Streamable.from(async () =>
          getSavedItems(await getSessionCustomerAccessToken()),
        )}
        scrollbarLabel={t('RelatedProducts.scrollbar')}
        title={t('RelatedProducts.title')}
        wishlistAction={cardWishlistAction}
      />

      {showRating && baseProduct.reviewSummary.numberOfReviews > 0 && (
        <div id="reviews">
          <Reviews
            productId={productId}
            recaptchaSiteKey={recaptchaSiteKey}
            searchParams={searchParams}
            streamableImages={streamableImages}
            streamableProduct={streamableProduct}
          />
        </div>
      )}

      <Stream
        fallback={null}
        value={Streamable.from(async () =>
          Streamable.all([
            streamableProduct,
            streamableProductPricingAndRelatedProducts,
            streamableSchemaVariants,
          ]),
        )}
      >
        {([extendedProduct, pricingProduct, schemaVariants]) => (
          <>
            <BreadcrumbSchema breadcrumbs={breadcrumbs} />
            <ProductSchema
              product={{
                ...extendedProduct,
                pricesIncludingTax: pricingProduct?.pricesIncludingTax ?? null,
                pricesExcludingTax: pricingProduct?.pricesExcludingTax ?? null,
              }}
              quoteOnly={quoteOnly}
              taxDisplay={taxDisplay}
              variants={schemaVariants}
            />
            <ProductViewed
              product={{
                ...extendedProduct,
                pricesIncludingTax: pricingProduct?.pricesIncludingTax ?? null,
                pricesExcludingTax: pricingProduct?.pricesExcludingTax ?? null,
              }}
              taxDisplay={taxDisplay}
            />
          </>
        )}
      </Stream>

      <Faq faq={faq} />

      <WishlistButtonForm
        formId={detachedWishlistFormId}
        productId={productId}
        productSku={streamableProductSku}
        searchParams={searchParams}
      />
    </>
  );
}
