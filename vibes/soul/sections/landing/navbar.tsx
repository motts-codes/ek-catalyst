'use client';

import { useEffect, useState } from 'react';

// Sticky landing-page bar: the EK logo and one outlined call to action. Past 50 px of scroll it
// thins out and frosts (the `scrolled` class), as on the Astro original.
export function LandingNavbar({ ctaHref, ctaLabel }: { ctaHref: string; ctaLabel: string }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={scrolled ? 'ek-navbar scrolled' : 'ek-navbar'}>
      <div className="ek-container ek-navbar-content">
        <div className="ek-logo">
          <div className="ek-logo-wrapper">
            <a href="/">
              <img
                alt="Express Kitchens"
                className="ek-logo-img"
                height={32}
                src="/images/landing/logo.svg"
                width={193}
              />
            </a>
          </div>
        </div>
        <div className="ek-cta-container">
          <a href={ctaHref}>
            <button className="ek-cta-button" type="button">
              {ctaLabel}
            </button>
          </a>
        </div>
      </div>
    </nav>
  );
}
