'use client';

import { clsx } from 'clsx';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { slideFillPositioned } from '@/vibes/soul/lib/slide-fill';
import { Image } from '~/components/image';

export interface SlidePhoto {
  src: string;
  alt: string;
  /** Taller than wide (or square): shown whole over a blurred copy instead of cropped to 4:3. */
  portrait?: boolean;
}

interface Props {
  photos: SlidePhoto[];
  /** What the photos show, for the carousel's accessible name. */
  label: string;
  /** The first photo is the page's first picture: load it eagerly. */
  priority?: boolean;
  className?: string;
}

const SIZES = '(min-width: 64rem) 40vw, 100vw';

// One photo in the 4:3 frame. Landscape photos fill it; portrait and square ones (vanities,
// pantries, product shots) sit whole on a blurred, dimmed copy of themselves, so nothing gets
// cropped away and the frame still reads as one picture.
function Slide({ photo, priority = false }: { photo: SlidePhoto; priority?: boolean }) {
  const eager = priority ? { fetchPriority: 'high' as const, preload: true } : {};

  if (!photo.portrait) {
    return (
      <Image
        alt={photo.alt}
        className="object-cover"
        fill
        {...eager}
        sizes={SIZES}
        src={photo.src}
      />
    );
  }

  return (
    <>
      <Image
        alt=""
        aria-hidden
        className="scale-110 object-cover opacity-60 blur-xl"
        fill
        sizes="320px"
        src={photo.src}
      />
      <Image
        alt={photo.alt}
        className="object-contain p-3"
        fill
        {...eager}
        sizes={SIZES}
        src={photo.src}
      />
    </>
  );
}

const frameClassName = 'relative aspect-[4/3] overflow-hidden rounded-2xl bg-contrast-100';

// The round white arrow buttons over the photo. Hidden until the frame is hovered on devices
// that can hover; always there on touch screens, where there is no hover to reveal them.
const arrowClassName = clsx(
  'absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md ring-1 ring-black/5 backdrop-blur transition-opacity',
  'after:rounded-full after:bg-foreground hover:text-white focus-visible:opacity-100 focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-primary',
  '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/slides:opacity-100 [@media(hover:hover)]:group-focus-within/slides:opacity-100',
  slideFillPositioned,
);

// A clean slideshow for a set photographed more than once: swipe or arrow through the photos,
// dots and a "2 / 4" counter show where you are; the arrow keys work once a control has focus.
// One photo renders as a plain framed picture.
export function ImageSlideshow({ photos, label, priority = false, className }: Props) {
  const [emblaRef, embla] = useEmblaCarousel({ loop: photos.length > 1, duration: 22 });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => {
    if (embla) setSelected(embla.selectedSnap());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;

    onSelect();
    embla.on('select', onSelect);
    embla.on('reinit', onSelect);

    return () => {
      embla.off('select', onSelect);
      embla.off('reinit', onSelect);
    };
  }, [embla, onSelect]);

  const [first] = photos;

  if (photos.length <= 1) {
    return (
      <div className={clsx(frameClassName, className)}>
        {first && <Slide photo={first} priority={priority} />}
      </div>
    );
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      embla?.goToPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      embla?.goToNext();
    }
  };

  return (
    <div
      aria-label={`${label} photos`}
      aria-roledescription="carousel"
      className={clsx('group/slides relative', className)}
      role="region"
    >
      <div className={clsx(frameClassName, 'cursor-grab active:cursor-grabbing')} ref={emblaRef}>
        <div className="flex h-full touch-pan-y">
          {photos.map((photo, i) => (
            <div
              aria-label={`${i + 1} of ${photos.length}`}
              aria-roledescription="slide"
              className="relative h-full min-w-0 flex-[0_0_100%]"
              key={photo.src}
              role="group"
            >
              <Slide photo={photo} priority={priority && i === 0} />
            </div>
          ))}
        </div>
      </div>

      <button
        aria-label="Previous photo"
        className={clsx(arrowClassName, 'left-3')}
        onClick={() => embla?.goToPrev()}
        onKeyDown={onKeyDown}
        type="button"
      >
        <ChevronLeft aria-hidden size={20} strokeWidth={2.25} />
      </button>
      <button
        aria-label="Next photo"
        className={clsx(arrowClassName, 'right-3')}
        onClick={() => embla?.goToNext()}
        onKeyDown={onKeyDown}
        type="button"
      >
        <ChevronRight aria-hidden size={20} strokeWidth={2.25} />
      </button>

      <span
        aria-live="polite"
        className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur"
      >
        {selected + 1} / {photos.length}
      </span>

      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {photos.map((photo, i) => (
          <button
            aria-current={i === selected ? 'true' : undefined}
            aria-label={`Show photo ${i + 1}`}
            className={clsx(
              'h-1.5 rounded-full shadow-sm ring-1 ring-black/10 transition-all duration-300',
              i === selected ? 'w-5 bg-white' : 'w-1.5 bg-white/70 hover:bg-white',
            )}
            key={photo.src}
            onClick={() => embla?.goTo(i)}
            onKeyDown={onKeyDown}
            type="button"
          />
        ))}
      </div>
    </div>
  );
}
