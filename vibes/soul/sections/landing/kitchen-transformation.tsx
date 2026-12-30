'use client';

import { useEffect, useRef, useState } from 'react';

import { Image } from '~/components/image';

// Before / after slider. The position lives in a CSS variable (--pos) on the container; the
// stylesheet derives both clip paths and the handle from it. On first sight it "peeks" 40 → 60 →
// 50 % so visitors notice it can be dragged.
export function KitchenTransformation({
  before = '/images/landing/before_img.webp',
  after = '/images/landing/after_img.webp',
}: {
  before?: string;
  after?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [mode, setMode] = useState<'idle' | 'peeking' | 'dragging'>('idle');
  const [pos, setPosState] = useState(50);

  const setPos = (pct: number) => {
    const next = Math.min(100, Math.max(0, pct));

    container.current?.style.setProperty('--pos', `${next}%`);
    setPosState(Math.round(next));
  };

  // Left / right arrows move the divider 5 % (Home / End to either edge).
  const onKeyDown = (event: { key: string; preventDefault: () => void }) => {
    const step = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[event.key];

    if (step == null) return;

    event.preventDefault();
    setMode('idle');
    setPos(pos + step);
  };

  useEffect(() => {
    const el = container.current;

    if (!el) return;

    const timers: number[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;

        observer.disconnect();
        setMode('peeking');
        [
          [300, 40],
          [1100, 60],
          [1900, 50],
        ].forEach(([delay, pct]) =>
          timers.push(
            window.setTimeout(() => {
              if (!dragging.current) setPos(pct ?? 50);
            }, delay),
          ),
        );
        timers.push(window.setTimeout(() => setMode((m) => (m === 'peeking' ? 'idle' : m)), 2700));
      },
      { threshold: 0.5 },
    );

    observer.observe(el);

    const move = (clientX: number) => {
      const rect = el.getBoundingClientRect();

      setPos(((clientX - rect.left) / rect.width) * 100);
    };
    const onMouseMove = (event: MouseEvent) => {
      if (dragging.current) move(event.clientX);
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];

      if (dragging.current && touch) move(touch.clientX);
    };
    const stop = () => {
      if (!dragging.current) return;

      dragging.current = false;
      setMode('idle');
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', stop);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', stop);

    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', stop);
    };
  }, []);

  const start = (event: { preventDefault: () => void; cancelable?: boolean }) => {
    dragging.current = true;
    setMode('dragging');
    if (event.cancelable !== false) event.preventDefault();
  };

  return (
    <section className="kitchen-transformation" id="difference">
      <div className="container-narrow">
        <div className="transformation-header">
          <span className="transformation-tagline">THE DIFFERENCE IT MAKES</span>
          <h2 className="transformation-title">
            This is what <span className="highlight">changing your kitchen</span> actually changes.
          </h2>
        </div>

        <div className="slider-wrapper">
          <div className={`slider-container ${mode === 'idle' ? '' : mode}`} ref={container}>
            <div className="before-image">
              <Image
                alt="Before"
                height={893}
                sizes="(min-width: 1064px) 984px, 100vw"
                src={before}
                width={1600}
              />
            </div>
            <div className="after-image">
              <Image
                alt="After"
                height={900}
                sizes="(min-width: 1064px) 984px, 100vw"
                src={after}
                width={1600}
              />
            </div>
            {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- the wide
                drag strip; the round handle below is the keyboard-operable control */}
            <div className="slider-handle" onMouseDown={start} onTouchStart={start} />
            <div className="slider-line">
              <div
                aria-label="Compare before and after"
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={pos}
                className="pulse-container"
                onKeyDown={onKeyDown}
                onMouseDown={start}
                onTouchStart={start}
                role="slider"
                tabIndex={0}
              >
                <img alt="" height={20} src="/images/landing/slider-icon.svg" width={20} />
              </div>
            </div>
          </div>
        </div>

        <div className="transformation-footer">
          <div className="footer-block footer-before">
            <span className="footer-label">BEFORE</span>
            <p className="footer-text">The kitchen you&apos;ve been apologizing for.</p>
          </div>
          <div className="footer-center">
            <p className="footer-promo">An Express Kitchens transformation.</p>
          </div>
          <div className="footer-block footer-after">
            <span className="footer-label">AFTER</span>
            <p className="footer-text">The kitchen you can&apos;t wait to show people.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
