import { type ReactNode } from 'react';

import { Image } from '~/components/image';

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

interface Props {
  form: string;
  source: string;
  next: string;
  logoHref: string;
  /** Photo above the headline (the consult pair), if the page has one. */
  image?: { src: string; width: number; height: number; alt: string };
  headline: ReactNode;
  /** The "award-winning designers" strip, if the page has one. */
  designers?: { src: string; width: number; height: number };
  subheadline: ReactNode;
  /** Check-marked reasons to believe (the windows page). */
  reasons?: string[];
  formTitle: string;
  options: RedFormOption[];
  submitLabel: string;
  /** Folder under /images/landing with 1.webp … 18.webp, and their size. */
  gallery: { folder: string; width: number; height: number };
}

// The red one-screen landing pages (kitchen remodeling, windows for contractors): logo, copy
// and the booking form on the left; three slowly scrolling columns of photos on the right.
export function RemodelHero({
  form,
  source,
  next,
  logoHref,
  image,
  headline,
  designers,
  subheadline,
  reasons,
  formTitle,
  options,
  submitLabel,
  gallery,
}: Props) {
  const images = Array.from(
    { length: 18 },
    (_, i) => `/images/landing/${gallery.folder}/${i + 1}.webp`,
  );

  return (
    <section className="tr-remodel">
      <div className="tr-grid">
        <div className="tr-left-col">
          <div className="tr-container">
            <div className="tr-logo-area">
              <a href={logoHref}>
                <img
                  alt="Express Kitchens"
                  className="tr-landing-logo"
                  height={66}
                  src="/images/landing/consult/EK_logo_white.png"
                  width={462}
                />
              </a>
            </div>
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
              next={next}
              options={options}
              source={source}
              submitLabel={submitLabel}
              title={formTitle}
            />
          </div>
        </div>

        <div aria-hidden className="tr-right-col">
          <div className="tr-gallery-container">
            <GalleryColumn images={images.slice(0, 6)} size={gallery} />
            <GalleryColumn images={images.slice(6, 12)} size={gallery} />
            <GalleryColumn images={images.slice(12, 18)} size={gallery} />
          </div>
        </div>
      </div>
    </section>
  );
}
