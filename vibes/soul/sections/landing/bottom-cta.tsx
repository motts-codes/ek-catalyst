import { type ReactNode } from 'react';

// Closing red card: headline, a line of copy and one button, over a kitchen photo.
export function BottomCta({
  title = "Let's design your kitchen.",
  description = (
    <>
      It&apos;s free, there&apos;s no obligation, and it&apos;s the first step to the
      <br className="desktop-br" /> kitchen you&apos;ve always pictured.
    </>
  ),
  ctaLabel = 'Book your free consult →',
  href = '#book-consult',
  image = '/images/landing/consult/ek-bottom-cta-banner.webp',
}: {
  title?: ReactNode;
  description?: ReactNode;
  ctaLabel?: string;
  href?: string;
  image?: string;
}) {
  return (
    <section className="ek-bottom-cta-section">
      <div className="container">
        <div className="ek-bottom-cta-card">
          <img
            alt=""
            className="ek-bottom-cta-bg"
            height={634}
            loading="lazy"
            src={image}
            width={2235}
          />
          <h2 className="ek-bottom-cta-title">{title}</h2>
          <p className="ek-bottom-cta-desc">{description}</p>
          <a className="ek-bottom-cta-btn" href={href}>
            {ctaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}
