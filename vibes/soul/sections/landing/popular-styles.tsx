'use client';

import { useState } from 'react';

export interface PopularStyle {
  img: string;
  name: string;
  highlight: string;
  currentPrice: string;
  currentCents: string;
  oldPrice: string;
  oldCents: string;
  monthly: string;
  monthlyCents: string;
  leadTime: string;
  desc: string;
  type: 'framed' | 'frameless';
  link: string;
}

const CDN = 'https://cdn11.bigcommerce.com/s-dsdbflh9ev/images/stencil/original/image-manager';
const LP = '?redirected_from=aclp';

// The 10×10 figures are the ones on the Stencil landing page (static there too). Links point at
// the live assembled collection pages.
export const ASSEMBLED_STYLES: PopularStyle[] = [
  {
    img: `${CDN}/avon-kitchen.jpg?t=1774707662`,
    name: 'AVON',
    highlight: 'PAINTED WHITE',
    currentPrice: '3,289',
    currentCents: '55',
    oldPrice: '3,840',
    oldCents: '69',
    monthly: '50',
    monthlyCents: '73',
    leadTime: '3 Wks',
    desc: 'Clean lines, warm feel, and priced for real life — the Avon shaker delivers without compromise.',
    type: 'framed',
    link: `/cabinets/assembled-cabinets/avon${LP}`,
  },
  {
    img: `${CDN}/lexington-cabinet-kitchen.jpg?t=1774707995`,
    name: 'LEXINGTON',
    highlight: 'PAINTED WHITE',
    currentPrice: '4,619',
    currentCents: '76',
    oldPrice: '5,393',
    oldCents: '77',
    monthly: '71',
    monthlyCents: '25',
    leadTime: '3 Wks',
    desc: 'The Lexington brings timeless raised-panel character — a classic American kitchen style built to last.',
    type: 'framed',
    link: `/cabinets/assembled-cabinets/lexington${LP}`,
  },
  {
    img: `${CDN}/derry-cabinet-kitchen.jpg?t=1774707987`,
    name: 'DERRY',
    highlight: 'PAINTED STRATUS',
    currentPrice: '3,928',
    currentCents: '63',
    oldPrice: '4,586',
    oldCents: '84',
    monthly: '60',
    monthlyCents: '59',
    leadTime: '3 Wks',
    desc: 'Understated craftsmanship and honest value — the Derry shaker lets the rest of your kitchen shine.',
    type: 'framed',
    link: `/cabinets/assembled-cabinets/prism-derry${LP}`,
  },
  {
    img: `${CDN}/dover-cabinet-kitchen.jpg?t=1774707989`,
    name: 'DOVER',
    highlight: 'CARAMEL FINISH',
    currentPrice: '3,004',
    currentCents: '98',
    oldPrice: '3,508',
    oldCents: '44',
    monthly: '46',
    monthlyCents: '34',
    leadTime: '3 Wks',
    desc: 'The Dover offers classic shaker simplicity with a clean painted finish that never goes out of style.',
    type: 'framed',
    link: `/cabinets/assembled-cabinets/dover${LP}`,
  },
  {
    img: `${CDN}/dublin-cabinet-kitchen.jpg?t=1774707992`,
    name: 'DUBLIN',
    highlight: 'EXPRESSO FINISH',
    currentPrice: '3,928',
    currentCents: '63',
    oldPrice: '4,586',
    oldCents: '84',
    monthly: '60',
    monthlyCents: '59',
    leadTime: '3 Wks',
    desc: 'Rich detail and solid construction — Dublin brings warmth and character to any kitchen remodel.',
    type: 'framed',
    link: `/cabinets/assembled-cabinets/dublin${LP}`,
  },
  {
    img: `${CDN}/eden.jpg?t=1774707669`,
    name: 'EM EDEN',
    highlight: 'GREY WOOD',
    currentPrice: '3,868',
    currentCents: '56',
    oldPrice: '4,835',
    oldCents: '70',
    monthly: '51',
    monthlyCents: '10',
    leadTime: '16 Wks',
    desc: 'Where clean lines meet lasting durability — Eden sleek slab doors bring a quietly modern edge.',
    type: 'frameless',
    link: `/cabinets/assembled-cabinets/euro-max-eden${LP}`,
  },
  {
    img: `${CDN}/madison.jpg?t=1774707673`,
    name: 'EM MADISON',
    highlight: 'SUPER WHITE',
    currentPrice: '3,602',
    currentCents: '30',
    oldPrice: '4,502',
    oldCents: '88',
    monthly: '47',
    monthlyCents: '58',
    leadTime: '16 Wks',
    desc: 'Minimal and refined — the Madison slab door delivers clean lines that let your space do the talking.',
    type: 'frameless',
    link: `/cabinets/assembled-cabinets/euro-max-madison${LP}`,
  },
  {
    img: `${CDN}/manhattan-pm-pm115-carte-blanche-perfect-matte.jpg?t=1774707676`,
    name: 'EV MANHATTAN PM',
    highlight: 'PERFECT MATTE',
    currentPrice: '4,258',
    currentCents: '43',
    oldPrice: '5,323',
    oldCents: '04',
    monthly: '56',
    monthlyCents: '25',
    leadTime: '16 Wks',
    desc: 'Matte, minimal, and built to stay spotless — Manhattan slab doors are modern simplicity at its best.',
    type: 'frameless',
    link: `/cabinets/assembled-cabinets/euro-max-manhattan-pm${LP}`,
  },
  {
    img: `${CDN}/tribeca-a-l474-brushed-aluminum.jpg?t=1774707682`,
    name: 'TRIBECA A',
    highlight: 'WHITE CHOCOLATE',
    currentPrice: '3,667',
    currentCents: '66',
    oldPrice: '4,584',
    oldCents: '58',
    monthly: '48',
    monthlyCents: '45',
    leadTime: '16 Wks',
    desc: 'Deep, textured, and built to take whatever a kitchen throws at it — a finish that feels considered.',
    type: 'frameless',
    link: `/cabinets/assembled-cabinets/euro-max-tribeca-a${LP}`,
  },
  {
    img: `${CDN}/tribeca-b-l591k-acacia-honey.jpg?t=1774707685`,
    name: 'TRIBECA B',
    highlight: 'SHEER BEAUTY',
    currentPrice: '3,728',
    currentCents: '48',
    oldPrice: '4,660',
    oldCents: '60',
    monthly: '49',
    monthlyCents: '25',
    leadTime: '16 Wks',
    desc: 'Warm Acacia Honey tones with a bold slab profile — Tribeca B makes your kitchen the centerpiece.',
    type: 'frameless',
    link: `/cabinets/assembled-cabinets/euro-max-tribeca-b${LP}`,
  },
  {
    img: `${CDN}/tribeca-c-m2010y-after-hours.jpg?t=1774707688`,
    name: 'TRIBECA C',
    highlight: 'AFTER HOURS',
    currentPrice: '3,791',
    currentCents: '45',
    oldPrice: '4,739',
    oldCents: '31',
    monthly: '50',
    monthlyCents: '08',
    leadTime: '16 Wks',
    desc: 'Dark, dramatic After Hours finish — Tribeca C is for kitchens that refuse to blend into the background.',
    type: 'frameless',
    link: `/cabinets/assembled-cabinets/euro-max-tribeca-c${LP}`,
  },
];

const FEATURES = [
  { icon: '/images/landing/icon_save_money.svg', label: 'Save Money' },
  { icon: '/images/landing/icon_hassle_free.svg', label: 'Hassle-Free' },
  { icon: '/images/landing/icon_carb2.svg', label: 'Carb2 Compliant' },
  { icon: '/images/landing/icon_ready.svg', label: 'Ready to Install' },
  { icon: '/images/landing/icon_semi_custom.svg', label: 'Semi-Custom' },
];

const SWATCHES = ['#e8eceb', '#ffffff', '#d1b46a', '#bfa18f', '#8c3b1a', '#838d83'];

const Price = ({ dollars, cents }: { dollars: string; cents: string }) => (
  <>
    <span className="currency">$</span>
    <span className="dollars">{dollars}</span>
    <span className="cents">{cents}</span>
  </>
);

// "Most popular styles": framed / frameless toggle over the product cards. Hidden cards fade out
// over 0.2 s, then leave the grid.
export function PopularStyles({ styles = ASSEMBLED_STYLES }: { styles?: PopularStyle[] }) {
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
          {styles.map((product) => {
            const shown = product.type === filter || product.type === leaving;

            return (
              <div
                className={`col-lg-4 col-md-6 col-12 mb-4 style-grid-item${product.type === leaving ? 'filtered-out' : ''}`}
                hidden={!shown}
                key={product.name}
              >
                <div className="ek-product-card">
                  <div className="ek-product-img-wrap">
                    <img
                      alt={product.name}
                      className="ek-product-img"
                      height={300}
                      loading="lazy"
                      src={product.img}
                      width={400}
                    />
                  </div>
                  <div className="ek-product-details">
                    <h3 className="ek-product-title">
                      {product.name} <span className="ek-text-red">{product.highlight}</span>
                    </h3>
                    <div className="ek-price-grid">
                      <div className="ek-price-block ek-price-primary">
                        <div className="ek-price-current">
                          <Price cents={product.currentCents} dollars={product.currentPrice} />
                        </div>
                        <div className="ek-price-old">
                          <Price cents={product.oldCents} dollars={product.oldPrice} />
                        </div>
                      </div>
                      <div className="ek-price-block ek-price-monthly">
                        <div className="as-low">As Low As</div>
                        <div className="monthly-val">
                          <span className="currency-small">$</span>
                          <span className="dollars-small">{product.monthly}</span>
                          <span className="cents-small">{product.monthlyCents}</span>
                          <span className="per-month">/Month</span>
                        </div>
                      </div>
                      <div className="ek-price-block ek-price-lead">
                        <img
                          alt="Delivery"
                          className="truck-icon"
                          height={24}
                          loading="lazy"
                          src="/images/landing/ek_truck_icon.svg"
                          width={24}
                        />
                        <span>{product.leadTime}</span>
                      </div>
                    </div>
                    <p className="ek-product-desc">{product.desc}</p>
                    <a
                      className="ek-btn-shop"
                      href={product.link}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <img
                        alt=""
                        className="cart-icon"
                        height={18}
                        loading="lazy"
                        src="/images/landing/ek_shopping_cart.svg"
                        width={18}
                      />
                      Shop Now
                    </a>
                  </div>
                </div>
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
