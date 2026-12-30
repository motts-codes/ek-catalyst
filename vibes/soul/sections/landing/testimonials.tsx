'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface Testimonial {
  image: string;
  name: string;
  title: string;
  text: string;
}

// First name and initial only, as on the home page (Arun, 30 Dec 2026).
const CDN = 'https://cdn11.bigcommerce.com/s-dsdbflh9ev/images/stencil/original/image-manager';

export const EK_TESTIMONIALS: Testimonial[] = [
  {
    image: `${CDN}/review-1-elizabeth.png?t=1774706604`,
    name: 'Elizabeth M.',
    title: 'Exactly what I wanted!',
    text: '"I am so very pleased with Express Kitchen!! I can\'t say enough great things about Susan!! She is so kind and so very knowledgeable..."',
  },
  {
    image: `${CDN}/review-2-lauren.png?t=1774706606`,
    name: 'Lauren F.',
    title: 'Collaboration was amazing',
    text: '"I had such a great experience. This being the first time I\'ve ever done a kitchen remodel I appreciated Deb Wolak\'s ability..."',
  },
  {
    image: `${CDN}/review-3-uncle-brad.png?t=1774706608`,
    name: 'Brad',
    title: 'TOP-NOTCH Customer Service',
    text: '"This was a great buying experience. Sharmin and Raffi are to be commended for their TOP-NOTCH customer service..."',
  },
  {
    image: `${CDN}/review-4-maria.png?t=1774706611`,
    name: 'Maria S.',
    title: 'Dream kitchen delivered!',
    text: '"The whole process from design to delivery was seamless. The team made it so easy and stress-free. Absolutely love the result..."',
  },
  {
    image: `${CDN}/review-5-james.png?t=1774706614`,
    name: 'James T.',
    title: 'Worth every penny',
    text: '"Skeptical about ordering cabinets online, but Express Kitchens exceeded every expectation. Quality is truly outstanding..."',
  },
];

const visibleCards = () => {
  if (window.innerWidth > 1150) return 3;

  return window.innerWidth > 768 ? 2 : 1;
};

const Arrow = ({
  dir,
  mobile,
  disabled,
  onClick,
}: {
  dir: 'prev' | 'next';
  mobile: boolean;
  disabled: boolean;
  onClick: () => void;
}) => (
  <button
    aria-label={dir === 'prev' ? 'Previous review' : 'Next review'}
    className={`ek-carousel-control ${dir} ${mobile ? 'mobile-arrow' : 'desktop-arrow'}`}
    disabled={disabled}
    onClick={onClick}
    type="button"
  >
    <img alt="" height={24} src="/images/landing/testimonial_arrow_icon.svg" width={24} />
  </button>
);

// Review cards in a track that slides one card at a time; 3 / 2 / 1 cards show by width.
export function LandingTestimonials({
  testimonials = EK_TESTIMONIALS,
  ctaHref = '#productSection',
  ctaLabel = 'Shop Trending Cabinets',
  showCta = true,
}: {
  testimonials?: Testimonial[];
  ctaHref?: string;
  ctaLabel?: string;
  /** The consult page hides the "Shop Trending Cabinets" button. */
  showCta?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(3);

  useEffect(() => {
    const onResize = () => setVisible(visibleCards());

    onResize();
    window.addEventListener('resize', onResize);

    return () => window.removeEventListener('resize', onResize);
  }, []);

  const last = Math.max(0, testimonials.length - visible);
  const current = Math.min(index, last);
  const move = useCallback((to: number) => setIndex(to), []);

  useEffect(() => {
    const el = track.current;
    const card = el?.firstElementChild;

    if (!el || !(card instanceof HTMLElement)) return;

    el.style.transform = `translateX(-${current * (card.offsetWidth + 25)}px)`;
  }, [current, visible]);

  const arrows = (mobile: boolean) => ({
    prev: (
      <Arrow
        dir="prev"
        disabled={current === 0}
        mobile={mobile}
        onClick={() => move(Math.max(0, current - 1))}
      />
    ),
    next: (
      <Arrow
        dir="next"
        disabled={current >= last}
        mobile={mobile}
        onClick={() => move(Math.min(last, current + 1))}
      />
    ),
  });
  const desktop = arrows(false);
  const mobileArrows = arrows(true);

  return (
    <section className="ek-testimonial-section" id="ek-testimonial-section">
      <div aria-hidden className="ek-testimonial-bg">
        <img
          alt=""
          height={1041}
          loading="lazy"
          src="/images/landing/testimonial_bg_image.webp"
          width={2000}
        />
      </div>
      <div className="ek-testimonial-container">
        <div className="ek-testimonial-header">
          <span className="ek-testimonial-tag">REAL KITCHENS. REAL FAMILIES.</span>
          <h2>
            Don&apos;t <span>take our word</span> for it.
          </h2>
          <p>
            5,000+ verified reviews across Google, BBB, and Houzz · Rated A+ by the Better Business
            Bureau
          </p>
        </div>

        <div className="ek-testimonial-carousel">
          {desktop.prev}
          <div className="ek-carousel-inner">
            {mobileArrows.prev}
            {mobileArrows.next}
            <div className="ek-carousel-viewport">
              <div className="ek-carousel-track" ref={track}>
                {testimonials.map((t) => (
                  <div className="ek-testimonial-card" key={t.name}>
                    <img
                      alt=""
                      className="ek-testimonial-image"
                      height={180}
                      loading="lazy"
                      src={t.image}
                      width={380}
                    />
                    <div className="ek-card-content">
                      <h3 className="ek-card-name">{t.name}</h3>
                      <div aria-label="5 stars" className="ek-stars">
                        ★★★★★
                      </div>
                      <p className="ek-card-title">{t.title}</p>
                      <p className="ek-card-quote">{t.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {desktop.next}
        </div>

        {showCta && (
          <div className="ek-testimonial-cta">
            <a className="ek-cta-button" href={ctaHref}>
              {ctaLabel}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
