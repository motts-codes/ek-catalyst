'use client';

import { forwardRef, useEffect, useState } from 'react';
import Headroom from 'react-headroom';

import { Banner } from '@/vibes/soul/primitives/banner';
import { Navigation } from '@/vibes/soul/primitives/navigation';

import { UtilityBar } from './utility-bar';

interface Props {
  navigation: React.ComponentPropsWithoutRef<typeof Navigation>;
  banner?: React.ComponentPropsWithoutRef<typeof Banner>;
}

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

export const HeaderSection = forwardRef<React.ComponentRef<'div'>, Props>(
  ({ navigation, banner }, ref) => {
    const [bannerElement, setBannerElement] = useState<HTMLElement | null>(null);
    const [utilityElement, setUtilityElement] = useState<HTMLElement | null>(null);
    const [isFloating, setIsFloating] = useState(false);
    const bannerHeight = useMeasuredHeight(bannerElement);
    const utilityHeight = useMeasuredHeight(utilityElement);

    // The Homeowner/Pro switch lives in the utility strip (per the wireframe), not the nav row —
    // pull it out of the navigation props so the Navigation primitive doesn't render it too.
    const { audienceToggle, deliveryZip, ...navigationProps } = navigation;

    return (
      // `@container` so the width classes below resolve exactly like the page sections do — the
      // utility strip and the nav card share the hero's container: max-w-screen-2xl with the same
      // responsive side padding (px-4 / @xl:px-6 / @4xl:px-8).
      <div className="@container" ref={ref}>
        {banner && <Banner ref={setBannerElement} {...banner} />}
        {/* Thin utility strip — sits above the sticky nav and scrolls away with the page. */}
        <div ref={setUtilityElement}>
          <UtilityBar
            audienceToggle={audienceToggle}
            deliveryZip={deliveryZip}
            mode={navigation.audienceMode}
          />
        </div>
        <Headroom
          onUnfix={() => setIsFloating(false)}
          onUnpin={() => setIsFloating(true)}
          // Headroom drops the nav back into the page flow (fixed → static, no animation) once
          // scrollY <= pinStart. With pinStart at the bottom edge of what sits above the nav, the
          // static position is exactly where the pinned nav already is, so the hand-off is
          // invisible and the utility strip then scrolls in above it. Left at the banner height,
          // the nav jumped down by the strip's height on reaching the top.
          pinStart={bannerHeight + utilityHeight}
          // Headroom's wrapper is a stacking context at z-index 1, which let positioned page
          // content (the hero's slide dots) show through the open mega menu. Lift the whole header.
          style={{ zIndex: 40 }}
        >
          <div className="mx-auto max-w-screen-2xl px-4 pt-1 @xl:px-6 @4xl:px-8">
            {/* On narrow screens the CTA moves into the mobile menu (first row) — no extra row
                under the nav. Call + the audience switch live in the utility bar. */}
            <Navigation {...navigationProps} isFloating={isFloating} />
          </div>
        </Headroom>
      </div>
    );
  },
);

HeaderSection.displayName = 'HeaderSection';
