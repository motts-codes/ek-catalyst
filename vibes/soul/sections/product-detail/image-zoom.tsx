'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { clsx } from 'clsx';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Image } from '~/components/image';

// Product photo zoom (Arun, 4 Dec 2026; the live store and every competitor have one):
//
//  • Mouse: hovering the main photo shows a square loupe that follows the cursor with the image
//    at 2.5x inside it, like Nike / Home Depot. Clicking opens the full-screen view.
//  • Touch: tapping the photo opens the full-screen view; tapping the big photo toggles 2x,
//    which then pans by scrolling. Arrows / swipe-free prev-next move between the photos.
//
// The zoom source is the BigCommerce image at 1600px (the gallery itself serves ~700px). A plain
// URL (the cabinet collection gallery's full-size files) is magnified as it is.

const LOUPE = 200;
const LOUPE_SCALE = 2.5;
const ZOOM_WIDTH = 1600;
// A touch that travels this far sideways (and more sideways than up) is a swipe to the next photo.
const SWIPE = 48;

const zoomSrc = (src: string) => src.replace('{:size}', `${ZOOM_WIDTH}w`);

// The box the contained photo actually paints inside its frame (object-contain letterboxes), in
// frame coordinates. The image's own padding (door samples sit inset) is not part of the photo.
function containedRect(img: HTMLImageElement, frame: DOMRect) {
  const style = getComputedStyle(img);
  const pad = {
    left: parseFloat(style.paddingLeft) || 0,
    right: parseFloat(style.paddingRight) || 0,
    top: parseFloat(style.paddingTop) || 0,
    bottom: parseFloat(style.paddingBottom) || 0,
  };
  const boxW = frame.width - pad.left - pad.right;
  const boxH = frame.height - pad.top - pad.bottom;
  const natural = img.naturalWidth / img.naturalHeight || 1;
  const boxRatio = boxW / boxH;
  const cover = style.objectFit === 'cover';
  const fitsWidth = cover ? natural <= boxRatio : natural >= boxRatio;
  const width = fitsWidth ? boxW : boxH * natural;
  const height = fitsWidth ? boxW / natural : boxH;

  return {
    left: pad.left + (boxW - width) / 2,
    top: pad.top + (boxH - height) / 2,
    width,
    height,
  };
}

interface LoupeState {
  x: number;
  y: number;
  bgX: number;
  bgY: number;
  bgW: number;
  bgH: number;
}

export function ZoomableSlide({
  src,
  alt,
  fit,
  priority,
  onOpen,
  zoomLabel = 'Zoom image',
  imageClassName = 'bg-[var(--product-gallery-image-background,hsl(var(--contrast-100)))]',
  sizes = '(min-width: 42rem) 50vw, 100vw',
  unoptimized,
}: {
  src: string;
  alt: string;
  fit: 'contain' | 'cover';
  priority: boolean;
  onOpen: () => void;
  zoomLabel?: string;
  /** Extra classes on the photo itself (background, padding for inset door samples). */
  imageClassName?: string;
  sizes?: string;
  /** Plain full-size files (no `{:size}` token): skip Next's optimizer, as the page already does. */
  unoptimized?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [loupe, setLoupe] = useState<LoupeState | null>(null);
  const [canHover, setCanHover] = useState(false);
  const downRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanHover(query.matches);

    update();
    query.addEventListener('change', update);

    return () => query.removeEventListener('change', update);
  }, []);

  const moveLoupe = (event: ReactPointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    const img = frame?.querySelector('img');

    if (!canHover || !frame || !img) return;

    const box = frame.getBoundingClientRect();
    const rect = containedRect(img, box);
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;

    // Outside the photo itself (in the letterbox): nothing to magnify.
    if (x < rect.left || x > rect.left + rect.width || y < rect.top || y > rect.top + rect.height) {
      setLoupe(null);

      return;
    }

    const bgW = rect.width * LOUPE_SCALE;
    const bgH = rect.height * LOUPE_SCALE;

    setLoupe({
      x,
      y,
      bgW,
      bgH,
      bgX: -((x - rect.left) * LOUPE_SCALE - LOUPE / 2),
      bgY: -((y - rect.top) * LOUPE_SCALE - LOUPE / 2),
    });
  };

  // Embla drags the slides; only a press that did not move opens the viewer.
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    downRef.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const down = downRef.current;

    downRef.current = null;

    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 8) onOpen();
  };

  return (
    <div
      className={clsx('absolute inset-0', canHover && 'cursor-zoom-in')}
      onPointerDown={onPointerDown}
      onPointerLeave={() => setLoupe(null)}
      onPointerMove={moveLoupe}
      onPointerUp={onPointerUp}
      ref={frameRef}
    >
      <Image
        alt={alt}
        className={clsx(imageClassName, { contain: 'object-contain', cover: 'object-cover' }[fit])}
        fetchPriority={priority ? 'high' : undefined}
        fill
        preload={priority}
        sizes={sizes}
        src={src}
        unoptimized={unoptimized}
      />
      {/* Keyboard / screen-reader route into the viewer; sighted mouse users click the photo. */}
      <button
        aria-label={zoomLabel}
        className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-white/90 text-foreground opacity-0 shadow-sm ring-1 ring-black/10 transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--product-gallery-focus,hsl(var(--primary)))] max-sm:opacity-100"
        onClick={(event) => {
          event.stopPropagation();
          onOpen();
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onPointerUp={(event) => event.stopPropagation()}
        type="button"
      >
        <ZoomIn size={18} strokeWidth={1.75} />
      </button>
      {loupe && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-10 rounded-lg border border-white bg-white bg-no-repeat shadow-[0_8px_30px_rgb(0_0_0/0.25)] ring-1 ring-black/15"
          style={{
            width: LOUPE,
            height: LOUPE,
            left: loupe.x - LOUPE / 2,
            top: loupe.y - LOUPE / 2,
            backgroundImage: `url("${zoomSrc(src)}")`,
            backgroundSize: `${loupe.bgW}px ${loupe.bgH}px`,
            backgroundPosition: `${loupe.bgX}px ${loupe.bgY}px`,
          }}
        />
      )}
    </div>
  );
}

export function ImageLightbox({
  images,
  index,
  onIndexChange,
  open,
  onOpenChange,
  closeLabel = 'Close',
  previousLabel = 'Previous image',
  nextLabel = 'Next image',
  unoptimized,
}: {
  images: Array<{ src: string; alt: string }>;
  index: number;
  onIndexChange: (index: number) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  closeLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  unoptimized?: boolean;
}) {
  const [zoomed, setZoomed] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);
  const image = images[index];
  const step = (delta: number) => {
    const next = index + delta;

    if (next >= 0 && next < images.length) onIndexChange(next);
  };

  // Touch: a sideways swipe on the fitted photo moves to the previous / next one (zoomed, the
  // same gesture pans, so it is left to the scroller). A swipe must not also toggle the zoom.
  const onTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];

    swipedRef.current = false;
    touchRef.current = touch && !zoomed ? { x: touch.clientX, y: touch.clientY } : null;
  };
  const onTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchRef.current;
    const touch = event.changedTouches[0];

    touchRef.current = null;

    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy)) return;

    swipedRef.current = true;
    step(dx < 0 ? 1 : -1);
  };

  // Desktop (a real pointer): the zoomed photo pans with the mouse, as on nike.com; touch pans by
  // dragging (the stage scrolls).
  const panWithMouse = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;

    if (!zoomed || !el || event.pointerType !== 'mouse') return;

    const box = el.getBoundingClientRect();
    const fx = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const fy = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));

    el.scrollLeft = fx * (el.scrollWidth - el.clientWidth);
    el.scrollTop = fy * (el.scrollHeight - el.clientHeight);
  };

  // A fresh photo (or a reopened viewer) starts fitted; zooming in scrolls to the middle.
  useEffect(() => setZoomed(false), [index, open]);
  useEffect(() => {
    const el = scrollerRef.current;

    if (!zoomed || !el) return;

    el.scrollTo({
      left: (el.scrollWidth - el.clientWidth) / 2,
      top: (el.scrollHeight - el.clientHeight) / 2,
    });
  }, [zoomed]);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' && index < images.length - 1) onIndexChange(index + 1);
      if (event.key === 'ArrowLeft' && index > 0) onIndexChange(index - 1);
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [open, index, images.length, onIndexChange]);

  if (!image) return null;

  const arrow =
    'absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md ring-1 ring-black/10 transition-colors hover:bg-[#fdf3f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--product-gallery-focus,hsl(var(--primary)))] disabled:opacity-30';

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-white data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[120] flex flex-col focus:outline-none"
          // Radix would focus the close button, which draws its focus ring the moment the viewer
          // opens; focus the (outline-free) stage instead. Tab still reaches the buttons.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            contentRef.current?.focus();
          }}
          ref={contentRef}
        >
          <Dialog.Title className="sr-only">{image.alt || 'Product image'}</Dialog.Title>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-xs text-contrast-500">
              {index + 1} / {images.length}
            </span>
            <Dialog.Close asChild>
              <button
                aria-label={closeLabel}
                className="rounded-lg p-1.5 text-foreground transition-colors hover:text-[var(--button-primary-background,#d90716)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--product-gallery-focus,hsl(var(--primary)))]"
                type="button"
              >
                <X size={24} strokeWidth={1.5} />
              </button>
            </Dialog.Close>
          </div>
          <div className="relative min-h-0 flex-1">
            {images.length > 1 && (
              <>
                <button
                  aria-label={previousLabel}
                  className={clsx(arrow, 'left-3')}
                  disabled={index <= 0}
                  onClick={() => onIndexChange(index - 1)}
                  type="button"
                >
                  <ChevronLeft size={22} strokeWidth={1.5} />
                </button>
                <button
                  aria-label={nextLabel}
                  className={clsx(arrow, 'right-3')}
                  disabled={index >= images.length - 1}
                  onClick={() => onIndexChange(index + 1)}
                  type="button"
                >
                  <ChevronRight size={22} strokeWidth={1.5} />
                </button>
              </>
            )}
            {/* Fitted: the photo fills the stage. Zoomed: 2x, panned by scrolling (touch drags). */}
            <div
              className={clsx(
                'h-full w-full overflow-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in',
              )}
              onPointerMove={panWithMouse}
              onTouchEnd={onTouchEnd}
              onTouchStart={onTouchStart}
              ref={scrollerRef}
            >
              <button
                aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
                aria-pressed={zoomed}
                className={clsx(
                  'block focus:outline-none',
                  zoomed ? 'h-[200%] w-[200%]' : 'h-full w-full',
                )}
                onClick={() => {
                  if (!swipedRef.current) setZoomed((value) => !value);
                }}
                type="button"
              >
                <span className="relative block h-full w-full">
                  <Image
                    alt={image.alt}
                    className="object-contain"
                    fill
                    sizes="100vw"
                    src={image.src}
                    unoptimized={unoptimized}
                  />
                </span>
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
