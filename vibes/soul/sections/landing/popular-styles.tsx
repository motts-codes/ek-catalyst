'use client';

import { useState } from 'react';

import { type CabinetLine, CabinetLineCard } from '@/vibes/soul/sections/cabinet-lines';

export interface LandingLine {
  line: CabinetLine;
  type: 'framed' | 'frameless';
}

const FEATURES = [
  { icon: '/images/landing/icon_save_money.svg', label: 'Save Money' },
  { icon: '/images/landing/icon_hassle_free.svg', label: 'Hassle-Free' },
  { icon: '/images/landing/icon_carb2.svg', label: 'Carb2 Compliant' },
  { icon: '/images/landing/icon_ready.svg', label: 'Ready to Install' },
  { icon: '/images/landing/icon_semi_custom.svg', label: 'Semi-Custom' },
];

const SWATCHES = ['#e8eceb', '#ffffff', '#d1b46a', '#bfa18f', '#8c3b1a', '#838d83'];

// "Most popular styles": framed / frameless toggle over the site's own collection cards
// (CabinetLineCard, with the live 10×10 price, as on /cabinets/assembled-cabinets). Hidden cards
// fade out over 0.2 s, then leave the grid.
export function PopularStyles({ lines }: { lines: LandingLine[] }) {
  const [filter, setFilter] = useState<'framed' | 'frameless'>('framed');
  const [leaving, setLeaving] = useState<'framed' | 'frameless' | null>(null);

  const pick = (next: 'framed' | 'frameless') => {
    if (next === filter) return;

    setLeaving(filter);
    window.setTimeout(() => {
      setFilter(next);
      setLeaving(null);
    }, 200);
  };

  return (
    <section className="ek-popular-section" id="productSection">
      <div className="ek-popular-container container">
        <div className="ek-popular-header text-center">
          <span className="ek-tagline-cream">MOST POPULAR STYLES</span>
          <h2 className="ek-section-title">
            Find the <span className="ek-text-red">one that feels like yours.</span>
          </h2>
          <p className="ek-popular-subtitle">
            From framed classics to clean frameless designs,
            <br />
            Shop assembled cabinet styles our customers love most right now.
          </p>
          <p className="ek-popular-highlight-text">
            Each cabinet features soft-close doors and drawers, customizable storage, and more.
          </p>
          <div className="ek-header-badges">
            <img
              alt="Price Match Guarantee"
              className="ek-badge-img"
              height={50}
              loading="lazy"
              src="/images/landing/badge-price-match.svg"
              width={50}
            />
            <img
              alt="0% APR Finance"
              className="ek-badge-img"
              height={50}
              loading="lazy"
              src="/images/landing/badge-finance.svg"
              width={50}
            />
          </div>
        </div>

        <div className="ek-filters-wrap d-flex align-items-center justify-content-center gap-lg-4 mb-5 flex-wrap gap-3">
          <div className="ek-type-toggle">
            {(['framed', 'frameless'] as const).map((type) => (
              <button
                aria-pressed={filter === type}
                className={filter === type ? 'ek-toggle-btn active' : 'ek-toggle-btn'}
                key={type}
                onClick={() => pick(type)}
                type="button"
              >
                {type === 'framed' ? 'Framed' : 'Frameless'}
              </button>
            ))}
          </div>
          <div aria-hidden className="ek-color-swatches d-flex align-items-center gap-2">
            {SWATCHES.map((color) => (
              <div
                className="ek-swatch"
                key={color}
                style={{
                  backgroundColor: color,
                  border: color === '#ffffff' ? '1px solid #e0e0e0' : undefined,
                }}
              />
            ))}
          </div>
          <div className="ek-feature-list d-flex align-items-center flex-wrap gap-3">
            {FEATURES.map((f) => (
              <div className="ek-feature-item" key={f.label}>
                <img alt="" height={16} loading="lazy" src={f.icon} width={16} />
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="row g-5 row-gap-lg ek-products-row" id="popular-styles-grid">
          {lines.map(({ line, type }) => {
            const shown = type === filter || type === leaving;

            return (
              <div
                className={`col-lg-4 col-md-6 col-12 mb-4 style-grid-item${type === leaving ? 'filtered-out' : ''}`}
                hidden={!shown}
                key={line.entityId}
              >
                <CabinetLineCard line={line} />
              </div>
            );
          })}
        </div>

        <div className="ek-popular-footer mt-5 text-start">
          <p>
            *Note: Based on a standard 10x10 kitchen. Price reflects a fixed cabinet selection -
            contact us to build a custom configuration.
          </p>
        </div>
      </div>
    </section>
  );
}
