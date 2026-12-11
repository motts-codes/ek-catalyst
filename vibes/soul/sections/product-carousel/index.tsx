import { clsx } from 'clsx';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ReactNode } from 'react';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import {
  Carousel,
  CarouselButtons,
  CarouselContent,
  CarouselItem,
  CarouselScrollbar,
} from '@/vibes/soul/primitives/carousel';
import {
  type CardSavedItems,
  type Product,
  ProductCard,
  type ProductCardAddToCartAction,
  ProductCardSkeleton,
  type ProductCardWishlistAction,
} from '@/vibes/soul/primitives/product-card';
import * as Skeleton from '@/vibes/soul/primitives/skeleton';

export type CarouselProduct = Product;

export interface ProductCarouselProps {
  products: Streamable<CarouselProduct[]>;
  className?: string;
  colorScheme?: 'light' | 'dark';
  aspectRatio?: '5:6' | '3:4' | '1:1';
  emptyStateTitle?: Streamable<string>;
  emptyStateSubtitle?: Streamable<string>;
  scrollbarLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  placeholderCount?: number;
  showButtons?: boolean;
  showScrollbar?: boolean;
  hideOverflow?: boolean;
  /** `compact` fits five cards per row on desktop instead of four (cards at 0.8×). */
  density?: 'default' | 'compact';
  /**
   * Replaces the scrollbar + arrows row under the cards. Rendered inside the carousel, so it can
   * use the carousel primitives (e.g. arrows portalled into a tab row).
   */
  controls?: ReactNode;
  /** The card to render each product with (defaults to the shared ProductCard). */
  CardComponent?: typeof ProductCard;
  /** Direct add-to-cart for no-option products; without it cards link to the product page. */
  addToCartAction?: ProductCardAddToCartAction;
  /** Wish-list heart on each card; `savedItems` (null for guests) fills the saved ones. */
  wishlistAction?: ProductCardWishlistAction;
  savedItems?: Streamable<CardSavedItems | null>;
}

const ITEM_CLASS = {
  // Phones: 58% so one card reads whole with the next peeking in (Arun, 4 Dec 2026).
  default: 'basis-1/2 pl-3 max-sm:basis-[58%] @md:basis-1/3 @lg:basis-1/3 @2xl:basis-1/4 @2xl:pl-5',
  compact:
    'basis-1/2 pl-3 max-sm:basis-[58%] @md:basis-1/3 @2xl:basis-1/4 @2xl:pl-5 @4xl:basis-1/5',
};

// eslint-disable-next-line valid-jsdoc
/**
 * This component supports various CSS variables for theming. Here's a comprehensive list, along
 * with their default values:
 *
 * ```css
 * :root {
 *   --product-carousel-light-empty-title: hsl(var(--foreground));
 *   --product-carousel-light-empty-subtitle: hsl(var(--contrast-500));
 *   --product-carousel-dark-empty-title: hsl(var(--background));
 *   --product-carousel-dark-empty-subtitle: hsl(var(--contrast-100));
 *   --product-carousel-empty-title-font-family: var(--font-family-heading);
 *   --product-carousel-empty-subtitle-font-family: var(--font-family-body);
 * }
 * ```
 */
export function ProductCarousel({
  products: streamableProducts,
  className,
  colorScheme = 'light',
  aspectRatio = '5:6',
  emptyStateTitle = 'No products found',
  emptyStateSubtitle = 'Try browsing our complete catalog of products.',
  scrollbarLabel = 'Scroll',
  previousLabel = 'Previous',
  nextLabel = 'Next',
  placeholderCount = 8,
  showButtons = true,
  showScrollbar = true,
  hideOverflow = true,
  density = 'default',
  controls,
  CardComponent = ProductCard,
  addToCartAction,
  wishlistAction,
  savedItems: streamableSavedItems = null,
}: ProductCarouselProps) {
  return (
    <Stream
      fallback={
        <ProductsCarouselSkeleton
          className={className}
          density={density}
          hideControls={controls != null}
          hideOverflow={hideOverflow}
          placeholderCount={placeholderCount}
        />
      }
      value={Streamable.all([streamableProducts, streamableSavedItems])}
    >
      {([products, savedItems]) => {
        if (products.length === 0) {
          return (
            <ProductsCarouselEmptyState
              className={className}
              colorScheme={colorScheme}
              density={density}
              emptyStateSubtitle={emptyStateSubtitle}
              emptyStateTitle={emptyStateTitle}
              hideOverflow={hideOverflow}
              placeholderCount={placeholderCount}
            />
          );
        }

        return (
          // When the carousel clips (hideOverflow), give the track vertical padding inside the clip
          // box and pull the box back by the same amount, so the cards' hover lift + shadow aren't
          // cut off at the bottom and the layout doesn't move.
          <Carousel
            className={clsx(className, hideOverflow && '-my-8')}
            hideOverflow={hideOverflow}
          >
            <CarouselContent
              className={clsx(
                '-ml-3 @2xl:-ml-5',
                hideOverflow && 'py-8',
                controls == null && 'mb-10',
              )}
            >
              {products.map(({ id, ...product }) => (
                <CarouselItem className={ITEM_CLASS[density]} key={id}>
                  <CardComponent
                    addToCartAction={addToCartAction}
                    aspectRatio={aspectRatio}
                    colorScheme={colorScheme}
                    imageSizes="(min-width: 42rem) 25vw, (min-width: 32rem) 33vw, (min-width: 28rem) 50vw, 100vw"
                    product={{ id, ...product }}
                    wishlist={
                      savedItems?.items[id] ??
                      (savedItems ? { wishlistId: savedItems.defaultWishlistId } : undefined)
                    }
                    wishlistAction={wishlistAction}
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
            {controls}
            {controls == null && (showButtons || showScrollbar) && (
              <div className="mt-10 flex w-full items-center justify-between gap-8">
                <CarouselScrollbar
                  className={clsx(!showScrollbar && 'pointer-events-none invisible')}
                  colorScheme={colorScheme}
                  label={scrollbarLabel}
                />
                <CarouselButtons
                  className={clsx(!showButtons && 'pointer-events-none invisible')}
                  colorScheme={colorScheme}
                  nextLabel={nextLabel}
                  previousLabel={previousLabel}
                />
              </div>
            )}
          </Carousel>
        );
      }}
    </Stream>
  );
}

export function ProductsCarouselSkeleton({
  className,
  placeholderCount = 8,
  hideOverflow,
  density = 'default',
  hideControls = false,
}: Pick<ProductCarouselProps, 'className' | 'placeholderCount' | 'hideOverflow' | 'density'> & {
  hideControls?: boolean;
}) {
  return (
    <Skeleton.Root
      className={clsx('group-has-[[data-pending]]/product-carousel:animate-pulse', className)}
      hideOverflow={hideOverflow}
      pending
    >
      <div className="w-full">
        <div className="-ml-4 flex @2xl:-ml-5">
          {Array.from({ length: placeholderCount }).map((_, index) => (
            <div className={clsx('min-w-0 shrink-0 grow-0', ITEM_CLASS[density])} key={index}>
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      </div>
      {!hideControls && (
        <div className="mt-10 flex w-full items-center justify-between gap-8">
          <Skeleton.Box className="h-1 w-56 rounded" />
          <div className="flex gap-2">
            <Skeleton.Icon icon={<ArrowLeft aria-hidden className="h-6 w-6" strokeWidth={1.5} />} />
            <Skeleton.Icon
              icon={<ArrowRight aria-hidden className="h-6 w-6" strokeWidth={1.5} />}
            />
          </div>
        </div>
      )}
    </Skeleton.Root>
  );
}

export function ProductsCarouselEmptyState({
  className,
  placeholderCount = 8,
  emptyStateTitle,
  emptyStateSubtitle,
  hideOverflow,
  colorScheme = 'light',
  density = 'default',
}: Pick<
  ProductCarouselProps,
  | 'className'
  | 'placeholderCount'
  | 'emptyStateTitle'
  | 'emptyStateSubtitle'
  | 'hideOverflow'
  | 'colorScheme'
  | 'density'
>) {
  return (
    <Skeleton.Root className={clsx('relative', className)} hideOverflow={hideOverflow}>
      <div className="w-full">
        <div className="-ml-4 flex [mask-image:linear-gradient(to_bottom,_black_0%,_transparent_90%)] @2xl:-ml-5">
          {Array.from({ length: placeholderCount }).map((_, index) => (
            <div className={clsx('min-w-0 shrink-0 grow-0', ITEM_CLASS[density])} key={index}>
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      </div>
      <div className="absolute inset-0 mx-auto px-3 py-16 pb-3 @4xl:px-10 @4xl:pb-10 @4xl:pt-28">
        <div className="mx-auto max-w-xl space-y-2 text-center @4xl:space-y-3">
          <h3
            className={clsx(
              'font-[family-name:var(--product-carousel-empty-title-font-family,var(--font-family-heading))] text-2xl leading-tight @4xl:text-4xl @4xl:leading-none',
              {
                light: 'text-[var(--product-carousel-light-empty-title,hsl(var(--foreground)))]',
                dark: 'text-[var(--product-carousel-dark-empty-title,hsl(var(--background)))]',
              }[colorScheme],
            )}
          >
            {emptyStateTitle}
          </h3>
          <p
            className={clsx(
              'font-[family-name:var(--product-carousel-empty-subtitle-font-family,var(--font-family-body))] text-sm @4xl:text-lg',
              {
                light:
                  'text-[var(--product-carousel-light-empty-subtitle,hsl(var(--contrast-500)))]',
                dark: 'text-[var(--product-carousel-dark-empty-subtitle,hsl(var(--contrast-200)))]',
              }[colorScheme],
            )}
          >
            {emptyStateSubtitle}
          </p>
        </div>
      </div>
    </Skeleton.Root>
  );
}
