import { type ReactNode } from 'react';

import { Image } from '~/components/image';

import { LazyVideo } from './lazy-video';

interface Pill {
  label: string;
  tone: 'cream' | 'blue' | 'pink';
}

interface Props {
  title: ReactNode;
  description: ReactNode;
  pills: Pill[];
  ctaHref: string;
  ctaLabel: string;
  /** Poster frame; shown on its own on phones. */
  poster: string;
  /** Desktop clip, fetched once in view. */
  video?: string;
}

// Two-column hero: copy, pills, the call to action and the two trust badges on the left; the
// kitchen clip (desktop) or its still (phones) on the right.
export function LandingHero({
  title,
  description,
  pills,
  ctaHref,
  ctaLabel,
  poster,
  video,
}: Props) {
  return (
    <section className="ek-hero">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 col-md-12 left-column">
            <div className="ek-hero-content pe-lg-4">
              <h1 className="ek-hero-title">{title}</h1>
              <p className="ek-hero-desc">{description}</p>
              <div className="ek-pills">
                {pills.map((pill) => (
                  <span className={`ek-pill ek-pill-${pill.tone}`} key={pill.label}>
                    {pill.label}
                  </span>
                ))}
              </div>
              <div className="ek-hero-actions">
                <a className="ek-btn-primary" href={ctaHref}>
                  {ctaLabel}
                </a>
              </div>
              <div className="ek-trust-badges">
                <img
                  alt="Price Match Guarantee"
                  className="ek-badge-img"
                  height={70}
                  src="/images/landing/badge-price-match.svg"
                  width={60}
                />
                <img
                  alt="Avail 0% APR Finance"
                  className="ek-badge-img"
                  height={70}
                  src="/images/landing/badge-finance.svg"
                  width={60}
                />
              </div>
            </div>
          </div>
          <div className="col-lg-6 col-md-12 d-flex align-items-start justify-content-center">
            <div className="ek-hero-img-wrapper">
              {/* The LCP element on phones: a responsive still, preloaded (priority). On desktop
                  the same file is the clip's poster, so it is fetched once either way. */}
              <Image
                alt="Kitchen"
                className="ek-hero-video ek-hero-image-mobile"
                height={1000}
                fetchPriority="high"
                preload
                sizes="(min-width: 992px) 50vw, 100vw"
                src={poster}
                width={1400}
              />
              {video != null && (
                <LazyVideo
                  className="ek-hero-video ek-hero-video-desktop"
                  height={1080}
                  minWidth={769}
                  poster={poster}
                  src={video}
                  width={1920}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
