'use client';

import { clsx } from 'clsx';
import { forwardRef, useEffect, useRef, useState } from 'react';

import { Banner } from '@/vibes/soul/primitives/banner';
import { Navigation } from '@/vibes/soul/primitives/navigation';

import { UtilityBar } from './utility-bar';

interface Props {
  navigation: React.ComponentPropsWithoutRef<typeof Navigation>;
  banner?: React.ComponentPropsWithoutRef<typeof Banner>;
}

// Scroll distance (px) before a direction change hides or reveals the nav. The down figure
// absorbs trackpad jitter while reading; the up figure keeps a nudge from popping the nav in.
const HIDE_AFTER = 12;
const SHOW_AFTER = 8;

// The rendered height of an element, kept current by a ResizeObserver (0 until it mounts).
function useMeasuredHeight(element: HTMLElement | null) {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!element) return;

    const resizeObserver = new ResizeObserver((entries: ResizeObserverEntry[]) => {
      // eslint-disable-next-line no-restricted-syntax
      for (const entry of entries) {
        setHeight(entry.contentRect.height);
      }
    });

    resizeObserver.observe(element);

    return () => {
      resizeObserver.disconnect();
    };
  }, [element]);

  return height;
}

// Hide-on-scroll-down / show-on-scroll-up for a `position: sticky` header. `stuckAt` is the
// scroll offset where the sticky element reaches the top of the viewport (everything above it
// in the flow); `height` is the sticky element's own height. Returns whether the nav is stuck
// (floating over content) and whether it is slid out of view.
function useScrollDirection(stuckAt: number, height: number) {
  const [floating, setFloating] = useState(false);
  const [hidden, setHidden] = useState(false);
  const thresholds = useRef({ stuckAt, height });
  const anchor = useRef<number | null>(null);

  thresholds.current = { stuckAt, height };

  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;

    const update = () => {
      ticking = false;

      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;

      // Rubber-banding past either end (iOS) reports bogus directions; ignore those frames.
      if (y < 0 || y > max) return;

      const delta = y - last;
      const { stuckAt: start, height: own } = thresholds.current;

      last = y;
      setFloating(y > start);

      // Until the nav has been scrolled fully past, it just rides with the page.
      if (y <= start + own) {
        anchor.current = null;
        setHidden(false);

        return;
      }

      // `anchor` is where the current run in one direction began; a reversal resets it.
      if (anchor.current == null || Math.sign(delta) !== Math.sign(y - anchor.current)) {
        anchor.current = y - delta;
      }

      const run = y - anchor.current;

      if (run > HIDE_AFTER) setHidden(true);
      else if (run < -SHOW_AFTER) setHidden(false);
    };

    const onScroll = () => {
      if (ticking) return;

      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return { floating, hidden };
}

export const HeaderSection = forwardRef<React.ComponentRef<'div'>, Props>(
  ({ navigation, banner }, ref) => {
    const [bannerElement, setBannerElement] = useState<HTMLElement | null>(null);
    const [utilityElement, setUtilityElement] = useState<HTMLElement | null>(null);
    const [stickyElement, setStickyElement] = useState<HTMLElement | null>(null);
    const bannerHeight = useMeasuredHeight(bannerElement);
    const utilityHeight = useMeasuredHeight(utilityElement);
    const navHeight = useMeasuredHeight(stickyElement);
    const { floating, hidden } = useScrollDirection(bannerHeight + utilityHeight, navHeight);

    // The Homeowner/Pro switch lives in the utility strip (per the wireframe), not the nav row —
    // pull it out of the navigation props so the Navigation primitive doesn't render it too.
    const { audienceToggle, deliveryZip, ...navigationProps } = navigation;

    return (
      // `contents`: a sticky element can only stick within its parent's box, so the nav must be a
      // flow child of <body> (whose box spans the page), not of a header-sized wrapper. The
      // `@container` therefore sits on each of the two full-width children instead, so the width
      // classes below still resolve exactly like the page sections do — the utility strip and the
      // nav card share the hero's container: max-w-screen-2xl with the same responsive side
      // padding (px-4 / @xl:px-6 / @4xl:px-8).
      <div className="contents" ref={ref}>
        {banner && <Banner ref={setBannerElement} {...banner} />}
        {/* Thin utility strip — sits above the sticky nav and scrolls away with the page. */}
        <div className="@container" ref={setUtilityElement}>
          <UtilityBar
            audienceToggle={audienceToggle}
            deliveryZip={deliveryZip}
            mode={navigation.audienceMode}
          />
        </div>
        {/* The nav is `sticky`, never `fixed`: it rides with the page under the utility strip,
            pins itself at the top once that has scrolled away, and slides out/in on scroll
            direction with a transform. Sticky stays in the flow, so there is no fixed→static
            hand-off (and no jump) when the page returns to the top. z-40 lifts it above
            positioned page content (the hero's slide dots) so the open mega menu is unobstructed. */}
        <div
          className={clsx(
            'sticky top-0 z-40 transition-transform duration-300 @container [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
            hidden && '-translate-y-full',
          )}
          ref={setStickyElement}
        >
          <div className="mx-auto max-w-screen-2xl px-4 pt-1 @xl:px-6 @4xl:px-8">
            {/* On narrow screens the CTA moves into the mobile menu (first row) — no extra row
                under the nav. Call + the audience switch live in the utility bar. */}
            <Navigation {...navigationProps} isFloating={floating} />
          </div>
        </div>
      </div>
    );
  },
);

HeaderSection.displayName = 'HeaderSection';
