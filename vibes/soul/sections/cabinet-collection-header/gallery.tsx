'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useCollectionFinish } from '@/vibes/soul/sections/cabinet-finish/context';
import { Image } from '~/components/image';
import { doorHasOwnMargin } from '~/lib/cabinets/door-photo';

// Collection image gallery for the header: a large main image + a thumbnail strip. images[0] is the
// initial main image; a thumbnail swaps it on click, and on hover the way the product page's
// gallery does. Client component so the swap is interactive.
export function Gallery({
  images,
  name,
  doorImages = [],
  kitchenImages = [],
  photosByFinish = {},
}: {
  images: string[];
  name: string;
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

  const [active, setActive] = useState(0);
  const main = shown[active] ?? shown[0];

  // A new colour starts the gallery over on its first photo.
  useEffect(() => {
    setActive(0);
  }, [page?.selected]);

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
        setActive(index);
      }, 120);
    },
    [cancelHover],
  );

  useEffect(() => cancelHover, [cancelHover]);

  const fitClass = (src: string | undefined, thumb = false) => {
    if (src != null && kitchenImages.includes(src)) return 'object-cover';

    // A door render with its own margin fills the frame; a tight store crop gets padding.
    if (src != null && doorImages.includes(src)) {
      if (doorHasOwnMargin(src)) return 'object-cover';

      return thumb ? 'object-contain p-1.5' : 'object-contain p-10 @xl:p-14';
    }

    // Other images (spec sheets, graphics) fit the frame edge to edge on their long side.
    return 'object-contain';
  };

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-[#FAFAFA]">
        {main != null && (
          <Image
            alt={name}
            className={`size-full ${fitClass(main)}`}
            height={900}
            sizes="(min-width: 48rem) 40vw, 100vw"
            src={main}
            unoptimized
            width={1200}
          />
        )}
      </div>

      {shown.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {shown.map((src, i) => (
            <button
              aria-label={`View image ${i + 1}`}
              // Thin brand-red outline on the active thumbnail with 2px of white inside it — the
              // same treatment as the PDP gallery and the finish swatches.
              className={`size-16 rounded-xl border p-[2px] transition-colors ${
                i === active
                  ? 'border-[var(--button-primary-background,#d90716)]'
                  : 'border-transparent hover:border-contrast-200'
              }`}
              key={src}
              onClick={() => {
                cancelHover();
                setActive(i);
              }}
              onFocus={() => setActive(i)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') onThumbHover(i);
              }}
              onPointerLeave={cancelHover}
              type="button"
            >
              <span className="relative block size-full overflow-hidden rounded-[10px] bg-[#FAFAFA]">
                <Image
                  alt={`${name} ${i + 1}`}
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
