'use client';

import { clsx } from 'clsx';
import { EmblaCarouselType, EngineType } from 'embla-carousel';
import useEmblaCarousel from 'embla-carousel-react';
import { useTranslations } from 'next-intl';
import { startTransition, useCallback, useEffect, useRef, useState } from 'react';

import * as Skeleton from '@/vibes/soul/primitives/skeleton';
import { Image } from '~/components/image';

import { ImageLightbox, ZoomableSlide } from './image-zoom';

export type ProductGalleryLoadMoreAction = (
  productId: number,
  cursor: string,
  limit?: number,
) => Promise<{
  images: Array<{ src: string; alt: string }>;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}>;

export interface ProductGalleryProps {
  images: Array<{ alt: string; src: string }>;
  className?: string;
  thumbnailLabel?: string;
  aspectRatio?:
    | '1:1'
    | '4:5'
    | '5:4'
    | '3:4'
    | '4:3'
    | '2:3'
    | '3:2'
    | '16:9'
    | '9:16'
    | '5:6'
    | '6:5'
    | '16:15';
  fit?: 'contain' | 'cover';
  pageInfo?: { hasNextPage: boolean; endCursor: string | null };
  productId?: number;
  loadMoreAction?: ProductGalleryLoadMoreAction;
}

// eslint-disable-next-line valid-jsdoc
/**
 * This component supports various CSS variables for theming. Here's a comprehensive list, along
 * with their default values:
 *
 * ```css
 * :root {
 *   --product-gallery-focus: hsl(var(--primary));
 *   --product-gallery-image-background: hsl(var(--contrast-100));
 *   --product-gallery-image-border: hsl(var(--contrast-100));
 *   --product-gallery-image-border: hsl(var(--contrast-200));
 *   --product-gallery-image-border-hover: hsl(var(--contrast-300));
 *   --product-gallery-image-border-active: hsl(var(--foreground));
 *   --product-gallery-load-more: hsl(var(--foreground));
 * }
 * ```
 */
export function ProductGallery({
  images: initialImages,
  className,
  thumbnailLabel = 'View image number',
  aspectRatio = '4:5',
  fit = 'contain',
  pageInfo: initialPageInfo,
  productId,
  loadMoreAction,
}: ProductGalleryProps) {
  const t = useTranslations('Product.ProductDetails');

  const [images, setImages] = useState(initialImages);
  const [pageInfo, setPageInfo] = useState(initialPageInfo);
  const [hasMoreToLoad, setHasMoreToLoad] = useState(initialPageInfo?.hasNextPage ?? false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');

  const scrollListenerRef = useRef<() => void>(() => undefined);
  const listenForScrollRef = useRef(true);
  const hasMoreToLoadRef = useRef(hasMoreToLoad);

  // The full-screen viewer (hover loupe + click on a slide, see image-zoom.tsx).
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const openViewer = useCallback((index: number) => {
    setViewerIndex(index);
    setViewerOpen(true);
  }, []);

  const [emblaRef, emblaApi] = useEmblaCarousel();
  const [emblaThumbsRef, emblaThumbsApi] = useEmblaCarousel({
    containScroll: 'keepSnaps',
    dragFree: true,
  });

  // Keep ref in sync with state
  useEffect(() => {
    hasMoreToLoadRef.current = hasMoreToLoad;
  }, [hasMoreToLoad]);

  // LOCAL PATCH: resync gallery when the variant changes.
  // `images`/`pageInfo` are seeded from props via `useState`, which only reads the initializer
  // on mount. When a variant option changes, the server streams a new `initialImages` prop, but
  // the internal state would otherwise stay stale until a full page refresh remounts this
  // component. Re-seed state (and re-init embla, which caches slide nodes) whenever the incoming
  // image set changes. Keyed on the joined srcs so it only fires on an actual image change.
  const imagesKey = initialImages.map((image) => image.src).join('|');

  useEffect(() => {
    setImages(initialImages);
    setPageInfo(initialPageInfo);
    setHasMoreToLoad(initialPageInfo?.hasNextPage ?? false);
    setSelectedIndex(0);
    emblaApi?.reInit();
    emblaThumbsApi?.reInit();
    // `initialImages`/`initialPageInfo` are captured via `imagesKey`; embla APIs are stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey, emblaApi, emblaThumbsApi]);

  const onThumbClick = useCallback(
    (index: number) => {
      if (!emblaApi || !emblaThumbsApi) return;
      emblaApi.goTo(index);
    },
    [emblaApi, emblaThumbsApi],
  );

  // Hover switches the big photo too (mouse only; touch and keyboard still click / focus). A
  // short wait means a cursor sweeping along the strip doesn't flick through every image, and the
  // jump is instant rather than animated so a slow browse along the thumbnails feels direct. The
  // last hovered image stays up when the cursor leaves.
  const hoverTimerRef = useRef<number | null>(null);
  const cancelHover = useCallback(() => {
    if (hoverTimerRef.current != null) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = null;
  }, []);
  const onThumbHover = useCallback(
    (index: number) => {
      cancelHover();
      hoverTimerRef.current = window.setTimeout(() => {
        hoverTimerRef.current = null;
        emblaApi?.goTo(index, true);
      }, 120);
    },
    [emblaApi, cancelHover],
  );

  useEffect(() => cancelHover, [cancelHover]);

  const onSelect = useCallback(() => {
    if (!emblaApi || !emblaThumbsApi) return;
    setSelectedIndex(emblaApi.selectedSnap());

    emblaThumbsApi.goTo(emblaApi.selectedSnap());
  }, [emblaApi, emblaThumbsApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);

    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  const onSlideChanges = useCallback((carouselApi: EmblaCarouselType) => {
    const reloadEmbla = (): void => {
      const oldEngine = carouselApi.internalEngine();

      carouselApi.reInit();

      const newEngine = carouselApi.internalEngine();
      const copyEngineModules: Array<keyof EngineType> = [
        'scrollBody',
        'location',
        'offsetLocation',
        'previousLocation',
        'target',
      ];

      copyEngineModules.forEach((engineModule) => {
        Object.assign(newEngine[engineModule], oldEngine[engineModule]);
      });

      newEngine.translate.to(oldEngine.location.get());

      const { index } = newEngine.scrollTarget.byDistance(0, false);

      newEngine.indexCurrent.set(index);
      newEngine.animation.start();

      listenForScrollRef.current = true;
    };

    const reloadAfterPointerUp = (): void => {
      carouselApi.off('pointerup', reloadAfterPointerUp);
      reloadEmbla();
    };

    const engine = carouselApi.internalEngine();

    if (hasMoreToLoadRef.current && engine.dragHandler.pointerDown()) {
      const boundsActive = engine.limit.pastMaxBound(engine.target.get());

      engine.scrollBounds.toggleActive(boundsActive);
      carouselApi.on('pointerup', reloadAfterPointerUp);
    } else {
      reloadEmbla();
    }
  }, []);

  const loadMore = useCallback(
    (thumbsApi: EmblaCarouselType) => {
      const endCursor = pageInfo?.endCursor;

      if (!loadMoreAction || !productId || !endCursor || isLoading) return;

      listenForScrollRef.current = false;
      setIsLoading(true);
      setLoadingStatus(t('loadingMoreImages'));

      startTransition(async () => {
        const result = await loadMoreAction(productId, endCursor);

        if (!result.pageInfo.hasNextPage) {
          setHasMoreToLoad(false);
          thumbsApi.off('scroll', scrollListenerRef.current);
        }

        setImages((prev) => [...prev, ...result.images]);
        setPageInfo(result.pageInfo);
        setIsLoading(false);
        setLoadingStatus(t('imagesLoaded', { count: result.images.length }));
      });
    },
    [loadMoreAction, productId, pageInfo?.endCursor, isLoading, t],
  );

  const onThumbsScroll = useCallback(
    (thumbsApi: EmblaCarouselType) => {
      if (!listenForScrollRef.current) return;

      const slideCount = thumbsApi.slideNodes().length;
      const lastSlideIndex = slideCount - 1;
      const secondLastSlideIndex = slideCount - 2;
      const slidesInView = thumbsApi.slidesInView();

      // Trigger when last or second-to-last thumbnail is in view
      const shouldLoadMore =
        slidesInView.includes(lastSlideIndex) || slidesInView.includes(secondLastSlideIndex);

      if (shouldLoadMore) {
        loadMore(thumbsApi);
      }
    },
    [loadMore],
  );

  const addThumbsScrollListener = useCallback(
    (thumbsApi: EmblaCarouselType) => {
      scrollListenerRef.current = () => onThumbsScroll(thumbsApi);
      thumbsApi.on('scroll', scrollListenerRef.current);
    },
    [onThumbsScroll],
  );

  useEffect(() => {
    if (!emblaThumbsApi) return;

    addThumbsScrollListener(emblaThumbsApi);

    const onResize = () => emblaThumbsApi.reInit();

    window.addEventListener('resize', onResize);
    emblaThumbsApi.on('destroy', () => window.removeEventListener('resize', onResize));
    emblaThumbsApi.on('slideschanged', onSlideChanges);

    return () => {
      emblaThumbsApi.off('scroll', scrollListenerRef.current);
      emblaThumbsApi.off('slideschanged', onSlideChanges);
    };
  }, [emblaThumbsApi, addThumbsScrollListener, onSlideChanges]);

  return (
    <div
      className={clsx('sticky top-4 mt-6 flex flex-col gap-6 max-sm:mt-2 max-sm:gap-2', className)}
    >
      <div aria-live="polite" className="sr-only" role="status">
        {loadingStatus}
      </div>
      <div className="w-full overflow-hidden rounded-xl @xl:rounded-2xl" ref={emblaRef}>
        <div className="flex">
          {images.map((image, idx) => (
            <div
              className={clsx(
                'relative w-full shrink-0 grow-0 basis-full',
                {
                  '5:6': 'aspect-[5/6]',
                  '3:4': 'aspect-[3/4]',
                  '4:5': 'aspect-[4/5]',
                  '3:2': 'aspect-[3/2]',
                  '2:3': 'aspect-[2/3]',
                  '16:9': 'aspect-[16/9]',
                  '9:16': 'aspect-[9/16]',
                  '6:5': 'aspect-[6/5]',
                  '5:4': 'aspect-[5/4]',
                  '4:3': 'aspect-[4/3]',
                  '16:15': 'aspect-[16/15]',
                  '1:1': 'aspect-square',
                }[aspectRatio],
              )}
              key={idx}
            >
              <ZoomableSlide
                alt={image.alt}
                fit={fit}
                onOpen={() => openViewer(idx)}
                priority={idx === 0}
                src={image.src}
              />
            </div>
          ))}
        </div>
      </div>
      <ImageLightbox
        images={images}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onOpenChange={setViewerOpen}
        open={viewerOpen}
      />

      <div className="flex max-w-full shrink-0 flex-col gap-2">
        <div className="overflow-hidden" ref={emblaThumbsRef}>
          <div className="flex flex-row gap-2 p-1">
            {images.map((image, index) => (
              <button
                aria-label={`${thumbnailLabel} ${index + 1}`}
                className={clsx(
                  // 2px of white between the photo and the outline, matching the swatch rings.
                  'h-12 w-12 shrink-0 rounded-lg border p-[2px] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--product-gallery-focus,hsl(var(--primary)))] focus-visible:ring-offset-2 @md:h-16 @md:w-16',
                  // Inactive thumbnails keep a light grey outline so white photos on the white
                  // page still read as tiles (Arun, 20 Dec 2026).
                  index === selectedIndex
                    ? 'border-[var(--product-gallery-image-border-active,hsl(var(--foreground)))]'
                    : 'border-[var(--product-gallery-image-border,hsl(var(--contrast-200)))] hover:border-[var(--product-gallery-image-border-hover,hsl(var(--contrast-300)))]',
                )}
                key={index}
                onClick={() => {
                  cancelHover();
                  onThumbClick(index);
                }}
                onFocus={() => onThumbClick(index)}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') onThumbHover(index);
                }}
                onPointerLeave={cancelHover}
                type="button"
              >
                <div
                  className={clsx(
                    index === selectedIndex ? 'opacity-100' : 'opacity-50',
                    'relative h-full w-full overflow-hidden rounded-[5px] transition-all duration-300 hover:opacity-100',
                  )}
                >
                  <Image
                    alt={image.alt}
                    className="bg-[var(--product-gallery-image-background,hsl(var(--contrast-100)))] object-cover"
                    fill
                    sizes="(min-width: 28rem) 4rem, 3rem"
                    src={image.src}
                  />
                </div>
              </button>
            ))}
            {hasMoreToLoad && (
              <div className="flex animate-pulse gap-2">
                <Skeleton.Box className="h-12 w-12 shrink-0 rounded-lg @md:h-16 @md:w-16" />
                <Skeleton.Box className="h-12 w-12 shrink-0 rounded-lg @md:h-16 @md:w-16" />
                <Skeleton.Box className="h-12 w-12 shrink-0 rounded-lg @md:h-16 @md:w-16" />
                <Skeleton.Box className="h-12 w-12 shrink-0 rounded-lg @md:h-16 @md:w-16" />
                <Skeleton.Box className="h-12 w-12 shrink-0 rounded-lg @md:h-16 @md:w-16" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
