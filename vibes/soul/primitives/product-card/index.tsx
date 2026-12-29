import { clsx } from 'clsx';

import { Badge } from '@/vibes/soul/primitives/badge';
import { Price } from '@/vibes/soul/primitives/price-label';
import * as Skeleton from '@/vibes/soul/primitives/skeleton';
import { Link } from '~/components/link';

import { Rating } from '../rating';

import {
  AddToCartCta,
  CallToOrderCta,
  CTA_BUTTON_CLASS,
  ProductCardAddToCartAction,
} from './add-to-cart-cta';
import { Compare } from './compare';
import { DeliveryLine } from './delivery-line';
import { FinishAddToCart, FinishPill } from './finish-pill';
import {
  cardColorOption,
  cardSwatchOption,
  cardVariantSetup,
  colorSwatchOption,
  optionsCtaLabel,
  type RequiredOption,
} from './options';
import { SwatchAddToCart, SwatchViewOptions } from './options-cta';
import {
  CardImage,
  CardLink,
  CardPrice,
  CardVariantProvider,
  type CardVariants,
} from './variant-context';
import {
  type CardWishlistState,
  type ProductCardWishlistAction,
  WishlistHeart,
} from './wishlist-heart';

export type { CardVariants } from './variant-context';

export { cardWishlistState } from './wishlist-state';
export type {
  CardSavedItems,
  CardWishlistState,
  ProductCardWishlistAction,
} from './wishlist-state';

export type { RequiredOption } from './options';

export type { ProductCardAddToCartAction } from './add-to-cart-cta';

export interface Product {
  id: string;
  title: string;
  href: string;
  image?: { src: string; alt: string };
  /** The product's second photo, faded in while the card is hovered. */
  hoverImage?: { src: string; alt: string };
  price?: Price;
  subtitle?: string;
  badge?: string;
  /** Marketing pills (Bestseller / Trending / New / Sale) shown top-left on the image.
   *  `textColor` overrides the default dark text (used by the solid-red Sale pill for white text). */
  badges?: Array<{ label: string; color: string; textColor?: string }>;
  /** Sale percentage from the __sale custom field; drives the top-right "UP TO N% OFF" blurb. */
  salePercent?: number;
  /** Delivery/pickup message ("Shipping" custom field or category default); shown after the price. */
  deliveryMessage?: string;
  /** A short spec line under the title (cabinets: "2 doors · 1 shelf · 1 drawer"). */
  specLine?: string;
  /** Cabinet products: the SKU code for the pill above the name ("B12 (RT1)") and the full SKU. */
  sku?: { code: string; full: string };
  rating?: number;
  inventoryMessage?: string;
  /** BigCommerce reports no stock: the CTA becomes "Call to order" and the stock line is hidden. */
  outOfStock?: boolean;
  numberOfReviews?: number;
  /** True when the product has required options; the CTA then links to the PDP to choose them. */
  requiresOptions?: boolean;
  /** The required options themselves (names, swatch colours): swatches on the card or the CTA label. */
  requiredOptions?: RequiredOption[];
  /** Per swatch value: that variant's photo, price and purchasability (swaps in on the card). */
  cardVariants?: CardVariants;
  /** Quoted, not carted (countertops): "Request a quote" CTA, no delivery line. */
  quoteOnly?: boolean;
  /** Unit shown after the price, e.g. "sq. ft.". */
  priceUnit?: string;
  /** Quote-only: the material the quote form should open on (granite, quartz, sample…). */
  quoteMaterial?: string;
}

export interface ProductCardProps {
  className?: string;
  colorScheme?: 'light' | 'dark';
  aspectRatio?: '5:6' | '3:4' | '1:1';
  showCompare?: boolean;
  /** False hides the card's own CTA; a wishlist card has its own button beneath it. */
  showCta?: boolean;
  imagePriority?: boolean;
  imageSizes?: string;
  compareLabel?: string;
  compareParamName?: string;
  /** Direct add-to-cart action; the icon CTA on no-option products fires it. When omitted, even
   *  no-option products fall back to a PDP link. */
  addToCartAction?: ProductCardAddToCartAction;
  /** Where a quote-only product's CTA goes. Defaults to the product page's quote form; listing
   *  pages that render the form themselves pass their in-page anchor. */
  quoteHref?: string;
  /** Wish-list action for the heart on the image; without it no heart is shown. */
  wishlistAction?: ProductCardWishlistAction;
  /** This product's place in the customer's wish lists (filled heart when saved). */
  wishlist?: CardWishlistState;
  product: Product;
  showRating?: boolean;
}

// Wish-list heart: top-right of the photo, below the sale blurb when there is one. Above the
// full-card link (z-10) so a tap saves instead of opening the product. Nothing without an action.
function CardHeart({
  action,
  belowSaleBlurb,
  id,
  wishlist,
}: {
  action?: ProductCardWishlistAction;
  belowSaleBlurb: boolean;
  id: string;
  wishlist?: CardWishlistState;
}) {
  if (action == null) return null;

  return (
    <WishlistHeart
      action={action}
      className={belowSaleBlurb ? 'right-2 top-[58px] @md:top-[64px]' : 'right-2 top-2'}
      productId={Number(id)}
      wishlist={wishlist}
    />
  );
}

/**
 * This component supports various CSS variables for theming. Here's a comprehensive list, along
 * with their default values:
 *
 * ```css
 * :root {
 *   --product-card-focus: hsl(var(--primary));
 *   --product-card-light-offset: hsl(var(--background));
 *   --product-card-light-background: hsl(var(--contrast-100));
 *   --product-card-light-title: hsl(var(--foreground));
 *   --product-card-light-subtitle: hsl(var(--foreground) / 75%);
 *   --product-card-light-message: hsl(var(--foreground) / 75%);
 *   --product-card-dark-offset: hsl(var(--foreground));
 *   --product-card-dark-background: hsl(var(--contrast-500));
 *   --product-card-dark-title: hsl(var(--background));
 *   --product-card-dark-subtitle: hsl(var(--background) / 75%);
 *   --product-card-dark-message: hsl(var(--background) / 75%);
 *   --product-card-font-family: var(--font-family-body);
 * }
 * ```
 */
// Lines reserved for the title: three keeps brand, price and CTA aligned across a row; a
// quote-only card (countertops) has no brand or price under the name, so two is enough.
const titleMinHeight = (quoteOnly: boolean) => (quoteOnly ? 'min-h-[2lh]' : 'min-h-[4lh]');

// The price row keeps its gap above only when there is a price (or finish dot) to show.
const priceRowClassName = (price: unknown, colorOption: unknown) =>
  clsx(
    'flex items-start justify-between gap-2',
    (price != null || colorOption != null) && 'mt-3 max-sm:mt-1.5',
  );

export function ProductCard({
  product: {
    id,
    title,
    subtitle,
    specLine,
    sku,
    badge,
    badges,
    salePercent,
    deliveryMessage,
    price,
    image,
    hoverImage,
    href,
    requiresOptions,
    requiredOptions,
    cardVariants,
    quoteOnly = false,
    priceUnit,
    quoteMaterial,
    inventoryMessage,
    outOfStock = false,
    rating,
    numberOfReviews,
  },
  showRating = false,
  colorScheme = 'light',
  className,
  showCompare = false,
  showCta = true,
  aspectRatio = '5:6',
  compareLabel,
  compareParamName,
  addToCartAction,
  quoteHref,
  wishlistAction,
  wishlist,
  imagePriority = false,
  imageSizes = '(min-width: 80rem) 20vw, (min-width: 64rem) 25vw, (min-width: 42rem) 33vw, (min-width: 24rem) 50vw, 100vw',
}: ProductCardProps) {
  const onSale = typeof salePercent === 'number' && salePercent > 0;
  // The cabinet lines' one "Color" swatch option: the finish pill and the page-level finish use it.
  const colorOption = colorSwatchOption(requiredOptions);

  return (
    <article
      className={clsx(
        // Same shape as the home card: no card chrome at rest, the photo on its own white panel
        // and the copy straight on the page below it. On hover the whole card turns white, lifts
        // and picks up the category tiles' soft shadow, so it reads as one object.
        'group flex h-full min-w-0 max-w-md flex-col rounded-2xl font-[family-name:var(--card-font-family,var(--font-family-body))] transition-[transform,box-shadow,background-color] duration-300 ease-out @container hover:-translate-y-1 hover:bg-white hover:shadow-[0_24px_48px_-28px_rgb(0_0_0/0.3)]',
        // Phones: the grid runs edge to edge (the Nike two-up), so a card fills its column, and
        // the card's own corners match the photo panel's 8px so the hover/pressed white does not
        // bulge out at the bottom (Arun, 4 Dec 2026).
        'max-sm:max-w-none max-sm:rounded-lg',
        className,
      )}
    >
      <CardVariantProvider {...cardVariantSetup(requiredOptions)} variants={cardVariants}>
        <div className="relative flex flex-1 flex-col">
          <div
            className={clsx(
              // Phones: a smaller radius on the photo panel, the only outlined part of the card.
              'relative overflow-hidden rounded-2xl max-sm:rounded-lg',
              {
                '5:6': 'aspect-[5/6]',
                '3:4': 'aspect-[3/4]',
                '1:1': 'aspect-square',
              }[aspectRatio],
              // White image backdrop (products are shot on white), with a hairline inset ring so the
              // panel keeps an edge against the pale listing band (Arun, 1 Dec 2026: white goods on
              // a white panel on a near-white band had none). The card itself stays chrome-free.
              {
                light:
                  'bg-white ring-1 ring-inset ring-black/[0.08] transition-[box-shadow] duration-300 group-hover:ring-transparent',
                dark: 'bg-[var(--product-card-dark-background,hsl(var(--contrast-500)))]',
              }[colorScheme],
            )}
          >
            {image != null ? (
              <CardImage
                alt={image.alt}
                className={clsx(
                  // Contain (show the whole product, not cropped) and scale DOWN on hover.
                  // One transition for the hover scale and the photo crossfades (variant swap, hover photo).
                  'h-full w-full scale-100 select-none object-contain p-4 transition-[transform,opacity] duration-500 ease-out group-hover:scale-95 max-sm:p-2',
                  {
                    light: 'bg-[var(--product-card-light-background,hsl(var(--contrast-100))]',
                    dark: 'bg-[var(--product-card-dark-background,hsl(var(--contrast-500))]',
                  }[colorScheme],
                )}
                hover={hoverImage}
                preload={imagePriority}
                sizes={imageSizes}
                src={image.src}
              />
            ) : (
              <div
                className={clsx(
                  'break-words px-5 pt-5 text-2xl font-bold leading-snug tracking-tighter opacity-10 transition-transform duration-500 ease-out group-hover:scale-105 @xs:text-4xl',
                  {
                    light: 'text-[var(--product-card-light-title,hsl(var(--foreground)))]',
                    dark: 'text-[var(--product-card-dark-title,hsl(var(--background)))]',
                  }[colorScheme],
                )}
              >
                {title}
              </div>
            )}
            {badge != null && badge !== '' && (
              <Badge className="absolute left-3 top-3" shape="rounded">
                {badge}
              </Badge>
            )}
          </div>
          {/* Marketing pills — positioned against the (non-clipped) card wrapper, NOT the image
            container (which is overflow-hidden and would clip them at the corner). */}
          {badges != null && badges.length > 0 && (
            <div className="absolute left-2 top-2 flex flex-wrap items-start gap-1">
              {badges.map((b) => (
                <span
                  className="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase leading-none tracking-wide text-foreground"
                  key={b.label}
                  style={{ backgroundColor: b.color, color: b.textColor }}
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}

          {/* Sale blurb — top-right, driven by the __sale custom field (percentage). Placeholder red
            disc for now; will be replaced with the supplied SVG shape. "UP TO / N% / OFF" in 3 lines. */}
          {onSale && (
            <div className="absolute right-0 top-0 flex size-[52px] flex-col items-center justify-center rounded-full bg-[var(--pill-sale-background,#d90716)] text-center leading-none text-[var(--pill-sale-text,#fff)] @md:size-[58px]">
              <span className="text-[7px] font-semibold uppercase tracking-wide">Up to</span>
              <span className="text-[15px] font-bold @md:text-base">{salePercent}%</span>
              <span className="text-[7px] font-semibold uppercase tracking-wide">Off</span>
            </div>
          )}

          <CardHeart action={wishlistAction} belowSaleBlurb={onSale} id={id} wishlist={wishlist} />

          {/* Phones: tighter vertical rhythm inside the card (Arun, 4 Dec 2026). */}
          <div className="flex flex-1 flex-col items-start gap-x-4 gap-y-3 px-4 pb-3 pt-3 @xs:pt-4 max-sm:gap-y-2 max-sm:pb-2 max-sm:pt-2">
            <div className="flex w-full flex-1 flex-col text-sm @[16rem]:text-base">
              <SkuPill sku={sku} />
              <span
                className={clsx(
                  // Reserve a full 4 lines (min-h) even for short titles so the brand, price and
                  // CTA below align across cards in a row. Quote-only cards (countertops) have no
                  // brand or price under the name, so two lines is enough and the button sits
                  // closer (Arun, 3 Dec 2026). Four lines and a medium weight with a little
                  // letter-spacing (19 Dec 2026): EK's cabinet names are ~90 characters and the
                  // distinguishing part ("w/(2) Roll-out Trays") sits at the end, so three bold
                  // lines cut exactly the words that tell the B12FH variants apart.
                  // One size down from the card's text (13px / 15px) with a snug line height.
                  'mt-1 line-clamp-4 text-[13px] font-medium leading-snug tracking-[0.01em] @[16rem]:text-[15px]',
                  titleMinHeight(quoteOnly),
                  {
                    light: 'text-[var(--product-card-light-title,hsl(var(--foreground)))]',
                    dark: 'text-[var(--product-card-dark-title,hsl(var(--background)))]',
                  }[colorScheme],
                )}
              >
                {title}
              </span>
              {subtitle != null && subtitle !== '' && (
                <span
                  className={clsx(
                    'mt-1 block text-xs font-normal',
                    // Brand name in grey (contrast-400 is the lightest grey that passes AA at 12px).
                    {
                      light: 'text-contrast-400',
                      dark: 'text-[var(--product-card-dark-subtitle,hsl(var(--background)/75%))]',
                    }[colorScheme],
                  )}
                >
                  {subtitle}
                </span>
              )}
              {specLine != null && specLine !== '' && (
                <span
                  className={clsx(
                    'mt-2.5 block text-xs font-normal',
                    {
                      light: 'text-contrast-500',
                      dark: 'text-[var(--product-card-dark-subtitle,hsl(var(--background)/75%))]',
                    }[colorScheme],
                  )}
                >
                  {specLine}
                </span>
              )}
              {/* Price with, on a collection page, the finish dot it is priced in at the right
                  (a bare dot; lifted above the full-card link so it can be clicked). A range
                  price may wrap; the dot keeps its size and stays on the first line. A plain gap
                  separates it from the title block (the hairline that sat here went, 3 Dec 2026). */}
              <div className={priceRowClassName(price, colorOption)}>
                <CardPrice colorScheme={colorScheme} price={price} unit={priceUnit} />
                {colorOption != null && (
                  <span className="relative z-10 mt-1.5 shrink-0 @[16rem]:mt-2">
                    <FinishPill option={colorOption} />
                  </span>
                )}
              </div>
              <DeliveryLine message={deliveryMessage} />
              {showRating && typeof rating === 'number' && rating > 0 && (
                <Rating
                  className="mb-2 mt-1"
                  numberOfReviews={numberOfReviews}
                  rating={rating}
                  size={14}
                />
              )}
              <span
                className={clsx(
                  'block text-sm font-normal',
                  {
                    light: 'text-[var(--product-card-light-message,hsl(var(--foreground)/75%))]',
                    dark: 'text-[var(--product-card-dark-message,hsl(var(--background)/75%))]',
                  }[colorScheme],
                )}
              >
                {outOfStock ? null : inventoryMessage}
              </span>
              {ctaShown(href, showCta) && (
                // CTA wrapper: mt-auto pins it to the card bottom so buttons align across a row;
                // pt-2 guarantees a little space above the button even on the tallest card.
                <div className="relative z-10 mt-auto pt-3 max-sm:pt-2">
                  <CardCta
                    addToCartAction={addToCartAction}
                    href={href}
                    id={id}
                    outOfStock={outOfStock}
                    productName={title}
                    quoteHref={quoteHref}
                    quoteMaterial={quoteMaterial}
                    quoteOnly={quoteOnly}
                    requiredOptions={requiredOptions}
                    requiresOptions={requiresOptions}
                  />
                </div>
              )}
            </div>
          </div>
          {href !== '#' && (
            <CardLink
              aria-label={title}
              className={clsx(
                'absolute inset-0 rounded-b-lg rounded-t-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--product-card-focus,hsl(var(--primary)))] focus-visible:ring-offset-4 max-sm:rounded-t-lg',
                {
                  light: 'ring-offset-[var(--product-card-light-offset,hsl(var(--background)))]',
                  dark: 'ring-offset-[var(--product-card-dark-offset,hsl(var(--foreground)))]',
                }[colorScheme],
              )}
              href={href}
              id={id}
            >
              <span className="sr-only">View product</span>
            </CardLink>
          )}
        </div>
        {showCompare && (
          // Always shown (hover-only would vanish on touch), but stepped back: a 16px box with a
          // tighter corner, the label in the brand-line grey (4.7:1 on white), a quiet grey outline
          // instead of the form red, and a little air above so it reads as the secondary option
          // under the CTA. It still fills red when checked.
          <div className="mx-4 mt-auto shrink-0 pb-3 pt-1 [--checkbox-light-label:hsl(var(--contrast-400))] [--checkbox-light-unchecked-border-hover:#4a4a4a] [--checkbox-light-unchecked-border:#8a8a8a] max-sm:pb-2 max-sm:pt-0.5 [&_button]:!size-4 [&_button]:!rounded-[3px] [&_label]:!text-xs [&_svg]:!size-2.5">
            <Compare
              colorScheme={colorScheme}
              label={compareLabel}
              paramName={compareParamName}
              product={{ id, title, href, image }}
            />
          </div>
        )}
      </CardVariantProvider>
    </article>
  );
}

// The SKU code contractors quote ("B12 (RT1)"), in a cream pill above the name of cabinet
// products (the site's cream #f6ebd6, near-black text at 14.7:1; was grey until 1 Dec 2026); the
// full SKU (with the line) is the tooltip and what a screen reader hears.
function SkuPill({ sku }: { sku: Product['sku'] }) {
  if (sku == null) return null;

  return (
    <span
      className="mb-1.5 inline-flex w-fit max-w-full items-center rounded-full bg-[#f6ebd6] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1a1a1a]"
      title={sku.full}
    >
      <span aria-hidden className="truncate">
        {sku.code}
      </span>
      <span className="sr-only">SKU {sku.full}</span>
    </span>
  );
}

// A placeholder link (href '#') and a wishlist card (its own button beneath) get no CTA.
function ctaShown(href: string, showCta: boolean): boolean {
  return href !== '#' && showCta;
}

// The card's one CTA: "Request a quote" for quote-only products; "Call to order" when the store
// has no stock; "Add to Cart" for products without options (when the action is wired); swatches +
// "Add to Cart" for a single small swatch option; otherwise "Choose size / finish / options" to
// the product page.

export function CardCta({
  quoteOnly,
  quoteHref,
  quoteMaterial,
  productName,
  href,
  id,
  requiresOptions,
  requiredOptions,
  addToCartAction,
  outOfStock = false,
}: {
  quoteOnly: boolean;
  outOfStock?: boolean;
  quoteHref?: string;
  /** Named in the quote link (?product=…) so the quote form knows which stone. */
  productName?: string;
  /** Carried in the quote link (&material=…) so the form opens on the right material. */
  quoteMaterial?: string;
  href: string;
  id: string;
  requiresOptions?: boolean;
  requiredOptions?: RequiredOption[];
  addToCartAction?: ProductCardAddToCartAction;
}) {
  if (quoteOnly) {
    // A page URL (the quote page) gets the product name and material appended; an in-page anchor
    // is left as is.
    const params = new URLSearchParams();

    if (productName) params.set('product', productName);
    if (quoteMaterial) params.set('material', quoteMaterial);

    const query = params.toString();
    const target =
      quoteHref && !quoteHref.startsWith('#') && query
        ? `${quoteHref}${quoteHref.includes('?') ? '&' : '?'}${query}`
        : (quoteHref ?? href);

    return (
      <Link className={CTA_BUTTON_CLASS} href={target}>
        Request a quote
      </Link>
    );
  }

  if (outOfStock) {
    return <CallToOrderCta />;
  }

  if (requiresOptions === false && addToCartAction != null) {
    return <AddToCartCta action={addToCartAction} id={id} />;
  }

  // One colour swatch option of any size: on a collection page the page's finish picks the
  // variant; otherwise swatches on the card for a small set, else the product page.
  const colorOption = colorSwatchOption(requiredOptions);

  if (colorOption != null && addToCartAction != null) {
    return (
      <FinishAddToCart
        action={addToCartAction}
        href={href}
        id={id}
        label={optionsCtaLabel(requiredOptions)}
        option={colorOption}
      />
    );
  }

  const swatchOption = cardSwatchOption(requiredOptions);

  if (swatchOption != null && addToCartAction != null) {
    return <SwatchAddToCart action={addToCartAction} id={id} option={swatchOption} />;
  }

  // A colour-only product on a card without an add-to-cart action (Makeswift product lists):
  // the colours still show and the link opens the product page on the pick.
  if (colorOption != null) {
    return (
      <SwatchViewOptions
        href={href}
        label={optionsCtaLabel(requiredOptions)}
        option={colorOption}
      />
    );
  }

  // Size and colour (closet units): the colours still show, and the link carries the pick.
  const colorAmongOthers = cardColorOption(requiredOptions);

  if (colorAmongOthers != null) {
    return (
      <SwatchViewOptions
        href={href}
        // The colour is chosen on the card, so the link names what is left ("Choose size").
        label={optionsCtaLabel(requiredOptions?.filter((o) => o.id !== colorAmongOthers.id))}
        option={colorAmongOthers}
      />
    );
  }

  return <ViewOptionsCta href={href} label={optionsCtaLabel(requiredOptions)} />;
}

// The link to the product page for products whose options can't be chosen on the card, labelled
// with what there is to choose ("Choose size"); the same outline pill as "Add to Cart". On a
// narrow card (two-up on phones) the specific label would wrap, so it reads "Choose options".
function ViewOptionsCta({ href, label }: { href: string; label: string }) {
  return (
    <Link className={CTA_BUTTON_CLASS} href={href}>
      <span className="@[14rem]:hidden">Choose options</span>
      <span className="hidden @[14rem]:inline">{label}</span>
    </Link>
  );
}

export function ProductCardSkeleton({
  className,
  aspectRatio = '5:6',
}: Pick<ProductCardProps, 'className' | 'aspectRatio'>) {
  return (
    <Skeleton.Root className={clsx(className)}>
      <Skeleton.Box
        className={clsx(
          'rounded-[var(--product-card-border-radius,1rem)]',
          {
            '5:6': 'aspect-[5/6]',
            '3:4': 'aspect-[3/4]',
            '1:1': 'aspect-square',
          }[aspectRatio],
        )}
      />
      <div className="mt-2 flex flex-col items-start gap-x-4 gap-y-3 px-1 @xs:mt-3 @2xl:flex-row">
        <div className="w-full text-sm @[16rem]:text-base">
          <Skeleton.Text characterCount={10} className="rounded" />
          <Skeleton.Text characterCount={8} className="rounded" />
          <Skeleton.Text characterCount={6} className="rounded" />
        </div>
      </div>
    </Skeleton.Root>
  );
}
