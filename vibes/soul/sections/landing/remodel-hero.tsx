import { type ReactNode } from 'react';

import { Image } from '~/components/image';

import { LazyVideo } from './lazy-video';
import { type RedFormOption, RemodelForm } from './remodel-form';

const Check = () => (
  <svg aria-hidden className="tr-rtb-check" fill="none" viewBox="0 0 20 20">
    <circle cx="10" cy="10" fill="#000000" r="10" />
    <path
      d="M5.5 10.2l3 3 6-6.4"
      stroke="#ffffff"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
  </svg>
);

// One column of the gallery: its six photos twice over, so the slow CSS scroll loops without a
// seam. The second set is lazy.
function GalleryColumn({
  images,
  size,
}: {
  images: string[];
  size: { width: number; height: number };
}) {
  return (
    <div className="tr-gallery-column">
      {[...images, ...images].map((src, i) => (
        <img
          alt=""
          className="tr-gallery-image"
          height={size.height}
          key={`${src}-${i}`}
          loading={i >= images.length ? 'lazy' : undefined}
          src={src}
          width={size.width}
        />
      ))}
    </div>
  );
}

type Media =
  | { kind: 'gallery'; folder: string; width: number; height: number }
  | { kind: 'video'; src: string; poster: string };

interface Props {
  form: string;
  source: string;
  /** Thank-you forward; omit to thank the visitor in place. */
  next?: string;
  logoHref: string;
  /** The white-on-red logo by default; the countertop page uses the white-and-red one. */
  logo?: { src: string; width: number; height: number };
  /** Dark photo background instead of the flat red (the countertop sale). */
  dark?: boolean;
  /** Small red pill above the headline ("LIMITED PERIOD OFFER | ENDS 30th JUNE"). */
  badge?: string;
  /** Photo above the headline (the consult pair), if the page has one. */
  image?: { src: string; width: number; height: number; alt: string };
  headline: ReactNode;
  /** The "award-winning designers" strip, if the page has one. */
  designers?: { src: string; width: number; height: number };
  subheadline: ReactNode;
  /** Check-marked reasons to believe (the windows page). */
  reasons?: string[];
  /** A graphic between the copy and the form (the countertop prices). */
  figure?: { src: string; width: number; height: number; alt: string };
  formTitle: string;
  radioHeader?: string;
  /** "First Name*" unless the page asks for the full name. */
  namePlaceholder?: string;
  options: RedFormOption[];
  submitLabel: string;
  submittedLabel?: string;
  /** Right column: scrolling photo columns, or one looping clip. */
  media: Media;
}

// The red one-screen landing pages (kitchen remodeling, windows for contractors): logo, copy
// and the booking form on the left; three slowly scrolling columns of photos on the right.
export function RemodelHero({
  form,
  source,
  next,
  logoHref,
  logo = { src: '/images/landing/consult/EK_logo_white.png', width: 462, height: 66 },
  dark = false,
  badge,
  image,
  headline,
  designers,
  subheadline,
  reasons,
  figure,
  formTitle,
  radioHeader,
  namePlaceholder,
  options,
  submitLabel,
  submittedLabel,
  media,
}: Props) {
  const images =
    media.kind === 'gallery'
      ? Array.from({ length: 18 }, (_, i) => `/images/landing/${media.folder}/${i + 1}.webp`)
      : [];

  return (
    <section className={dark ? 'tr-remodel tr-dark' : 'tr-remodel'}>
      <div className="tr-grid">
        <div className="tr-left-col">
          <div className="tr-container">
            <div className="tr-logo-area">
              <a href={logoHref}>
                <img
                  alt="Express Kitchens"
                  className="tr-landing-logo"
                  height={logo.height}
                  src={logo.src}
                  width={logo.width}
                />
              </a>
            </div>
            {badge != null && <div className="tr-offer-badge">{badge}</div>}
            {image != null && (
              <Image
                alt={image.alt}
                className="tr-consultation-image"
                fetchPriority="high"
                height={image.height}
                preload
                sizes="360px"
                src={image.src}
                width={image.width}
              />
            )}
            <h1 className="tr-headline">{headline}</h1>
            {designers != null && (
              <img
                alt="Expert designers"
                className="tr-designers-image"
                height={designers.height}
                src={designers.src}
                width={designers.width}
              />
            )}
            <p className="tr-subheadline">{subheadline}</p>
            {figure != null && (
              <img
                alt={figure.alt}
                className="tr-figure"
                height={figure.height}
                src={figure.src}
                width={figure.width}
              />
            )}
            {reasons != null && (
              <ul className="tr-rtb-grid">
                {reasons.map((reason) => (
                  <li className="tr-rtb-item" key={reason}>
                    <Check />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            )}
            <RemodelForm
              form={form}
              namePlaceholder={namePlaceholder}
              next={next}
              options={options}
              radioHeader={radioHeader}
              source={source}
              submitLabel={submitLabel}
              submittedLabel={submittedLabel}
              title={formTitle}
            />
          </div>
        </div>

        <div aria-hidden className="tr-right-col">
          {media.kind === 'gallery' ? (
            <div className="tr-gallery-container">
              <GalleryColumn images={images.slice(0, 6)} size={media} />
              <GalleryColumn images={images.slice(6, 12)} size={media} />
              <GalleryColumn images={images.slice(12, 18)} size={media} />
            </div>
          ) : (
            <LazyVideo
              className="tr-kitchen-hero"
              height={800}
              poster={media.poster}
              posterNow
              src={media.src}
              width={600}
            />
          )}
        </div>
      </div>
    </section>
  );
}
