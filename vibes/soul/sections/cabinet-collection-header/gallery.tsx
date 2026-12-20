'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useCollectionFinish } from '@/vibes/soul/sections/cabinet-finish/context';
import { ImageLightbox, ZoomableSlide } from '@/vibes/soul/sections/product-detail/image-zoom';
import { Image } from '~/components/image';
import { doorHasOwnMargin } from '~/lib/cabinets/door-photo';
import { collectionImageAlt, collectionImageKindFromSrc } from '~/lib/cabinets/image-alt';

// Collection image gallery for the header: a large main image + a thumbnail strip. images[0] is the
// initial main image; a thumbnail swaps it on click, and on hover the way the product page's
// gallery does. Client component so the swap is interactive.
export function Gallery({
  images,
  name,
  doorImages = [],
  kitchenImages = [],
  photosByFinish = {},
  selectedFinish,
}: {
  images: string[];
  name: string;
  /** The finish the page opened on (per-finish collections), named in the alt text. */
  selectedFinish?: string;
  /** Door-sample photos: tight crops of a door, shown contained with generous padding. */
  doorImages?: string[];
  /** Kitchen photos: the only images that fill (cover) the frame. Anything else — spec sheets,
   *  detail graphics — fits the frame proportionally (touching it on the long side), never cropped. */
  kitchenImages?: string[];
  /** Each colour's own photos (kitchen render, door sample) by finish name. On a page with the
   *  colour picker (Euro lines) the gallery leads with the picked colour's photos the moment it
   *  is picked; the server's re-render then sends the same order. */
  photosByFinish?: Record<string, { kitchen?: string; door?: string }>;
}) {
  const page = useCollectionFinish();
  const picked = page ? photosByFinish[page.selected] : undefined;
  const lead = [picked?.kitchen, picked?.door].filter((u): u is string => Boolean(u));
  // The picked colour's photos lead (in the server's order, so images[] decides kitchen-first or
  // door-first by audience); the other colours' photos stay out (one colour at a time).
  const owned = new Set(Object.values(photosByFinish).flatMap((p) => [p.kitchen, p.door]));
  const shown =
    lead.length > 0
      ? [
          ...images.filter((u) => lead.includes(u)),
          ...lead.filter((u) => !images.includes(u)),
          ...images.filter((u) => !owned.has(u)),
        ]
      : images;

  // What a photo is: the server names its own kitchen/door photos; a colour picked on the client
  // brings photos the server has not named yet, which photosByFinish identifies.
  const kindOf = useCallback(
    (src: string | undefined): 'kitchen' | 'door' | 'other' => {
      if (src == null) return 'other';

      const perFinish = Object.values(photosByFinish);

      if (kitchenImages.includes(src) || perFinish.some((p) => p.kitchen === src)) return 'kitchen';
      if (doorImages.includes(src) || perFinish.some((p) => p.door === src)) return 'door';

      return 'other';
    },
    [doorImages, kitchenImages, photosByFinish],
  );

  const [active, setActive] = useState(0);
  const main = shown[active] ?? shown[0];
  // Same zoom as the product gallery: hover loupe on the big photo, click/tap for the full-screen
  // viewer (Arun, 4 Dec 2026: "even in cabinets pages").
  const [viewerOpen, setViewerOpen] = useState(false);
  // The view the shopper chose (kitchen or door sample), kept across colour changes: someone
  // comparing door samples stays on the door sample as the colours change (Arun, 1 Dec 2026)
  // instead of being thrown back to the kitchen each time.
  const viewRef = useRef<'kitchen' | 'door' | 'other'>(kindOf(shown[0]));
  const shownRef = useRef(shown);

  shownRef.current = shown;

  const choose = useCallback(
    (index: number) => {
      setActive(index);
      viewRef.current = kindOf(shownRef.current[index]);
    },
    [kindOf],
  );

  // A new colour (or the server's re-render after one) re-opens on the same view.
  const shownKey = shown.join('\n');

  useEffect(() => {
    const index = shown.findIndex((src) => kindOf(src) === viewRef.current);

    setActive(index >= 0 ? index : 0);
    // shownKey stands in for shown (a fresh array each render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page?.selected, shownKey]);

  // Hover switches the big photo too (mouse only; touch and keyboard still click / focus), after
  // the same short wait as the product gallery so a cursor crossing the strip doesn't flick
  // through every image. The last hovered image stays up when the cursor leaves.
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
        choose(index);
      }, 120);
    },
    [cancelHover, choose],
  );

  useEffect(() => cancelHover, [cancelHover]);

  const fitClass = (src: string | undefined, thumb = false) => {
    const kind = kindOf(src);

    if (kind === 'kitchen') return 'object-cover';

    // A door photo with its own margin fills the frame; a tight crop gets padding.
    if (kind === 'door') {
      if (doorHasOwnMargin(src)) return 'object-cover';

      return thumb ? 'object-contain p-1.5' : 'object-contain p-10 @xl:p-14';
    }

    // Other images (spec sheets, graphics) fit the frame edge to edge on their long side.
    return 'object-contain';
  };

  // What each photo shows, for its alt text: the named kitchen/door slots first, then the file
  // name (construction diagram, features chart, specifications sheet); the finish is the one that
  // owns the photo, else the page's.
  const altOf = (src: string | undefined) => {
    const kind = kindOf(src);
    const owner = Object.entries(photosByFinish).find(
      ([, p]) => p.kitchen === src || p.door === src,
    )?.[0];

    return collectionImageAlt({
      collection: name,
      finish: owner ?? page?.selected ?? selectedFinish,
      kind: kind === 'other' ? collectionImageKindFromSrc(src) : kind,
    });
  };

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-[#FAFAFA]">
        {main != null && (
          // The page's largest image: fetched eagerly and first (preload + high priority) rather
          // than lazily, so the hero is painted before the thumbnails and the grid below it.
          <ZoomableSlide
            alt={altOf(main)}
            fit={fitClass(main).startsWith('object-cover') ? 'cover' : 'contain'}
            imageClassName={`bg-[#FAFAFA] ${fitClass(main).replace(/object-\w+\s?/, '')}`}
            onOpen={() => setViewerOpen(true)}
            priority
            sizes="(min-width: 48rem) 40vw, 100vw"
            src={main}
            unoptimized
          />
        )}
      </div>
      <ImageLightbox
        images={shown.map((src) => ({ src, alt: altOf(src) }))}
        index={active}
        onIndexChange={choose}
        onOpenChange={setViewerOpen}
        open={viewerOpen}
        unoptimized
      />

      {shown.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {shown.map((src, i) => (
            <button
              aria-pressed={i === active}
              // The thumbnail's alt text names the button (what the photo shows). Thin brand-red outline on the active thumbnail with 2px of white inside it — the
              // same treatment as the PDP gallery and the finish swatches. The rest get a light grey
              // outline: most photos are white kitchens on a white page (Arun, 20 Dec 2026).
              className={`size-16 rounded-xl border p-[2px] transition-colors ${
                i === active
                  ? 'border-[var(--button-primary-background,#d90716)]'
                  : 'border-contrast-200 hover:border-contrast-300'
              }`}
              key={src}
              onClick={() => {
                cancelHover();
                choose(i);
              }}
              onFocus={() => choose(i)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') onThumbHover(i);
              }}
              onPointerLeave={cancelHover}
              type="button"
            >
              <span className="relative block size-full overflow-hidden rounded-[10px] bg-[#FAFAFA]">
                <Image
                  alt={altOf(src)}
                  className={`size-full ${fitClass(src, true)}`}
                  height={128}
                  sizes="64px"
                  src={src}
                  unoptimized
                  width={128}
                />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
