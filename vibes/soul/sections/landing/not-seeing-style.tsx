import { type ReactNode } from 'react';

import { Image } from '~/components/image';

interface Props {
  /** Small pill above the title (the consult page's "SEE IT IN PERSON?"). */
  tagline?: string;
  title?: ReactNode;
  description?: ReactNode;
  ctaLabel?: string;
  href?: string;
  image?: string;
  /** Even split with the photo (consult page) instead of the 5 / 7 split. */
  wide?: boolean;
}

// Cream banner: "Not seeing your style?" with a link to the full assembled range, or, on the
// consult page, the six-showrooms invitation pointing at the form.
export function NotSeeingStyle({
  tagline,
  title = 'Not seeing your style?',
  description = (
    <>
      We carry dozens more across every
      <br />
      finish and door profile.
    </>
  ),
  ctaLabel = 'View All Styles',
  href = '/cabinets/assembled-cabinets',
  image = '/images/landing/banner_kitchen.webp',
  wide = false,
}: Props) {
  return (
    <section
      className={wide ? 'ek-not-seeing-style-section ek-nss-wide' : 'ek-not-seeing-style-section'}
      id="ek-not-seeing-style-section"
    >
      <div className="container">
        <div className="ek-nss-card">
          <div className="row g-0 align-items-stretch">
            <div className={`col-md-6 ${wide ? 'col-lg-6' : 'col-lg-5'} ek-nss-text-col`}>
              <div className="ek-nss-content">
                {tagline != null && <span className="ek-nss-tagline">{tagline}</span>}
                <h2 className="ek-nss-title">{title}</h2>
                <p className="ek-nss-desc">{description}</p>
                <a className="ek-btn-view-all" href={href}>
                  {ctaLabel}
                </a>
              </div>
            </div>
            <div className={`col-md-6 ${wide ? 'col-lg-6' : 'col-lg-7'} ek-nss-img-col`}>
              <Image
                alt="More kitchen styles"
                className="ek-nss-image"
                height={450}
                sizes="(min-width: 992px) 58vw, 100vw"
                src={image}
                width={800}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
