import { Image } from '~/components/image';

// Cream banner: "Not seeing your style?" with a link to the full assembled range.
export function NotSeeingStyle({
  href = '/cabinets/assembled-cabinets',
  image = '/images/landing/banner_kitchen.webp',
}: {
  href?: string;
  image?: string;
}) {
  return (
    <section className="ek-not-seeing-style-section">
      <div className="container">
        <div className="ek-nss-card">
          <div className="row g-0 align-items-stretch">
            <div className="col-md-6 col-lg-5 ek-nss-text-col">
              <div className="ek-nss-content">
                <h2 className="ek-nss-title">Not seeing your style?</h2>
                <p className="ek-nss-desc">
                  We carry dozens more across every
                  <br />
                  finish and door profile.
                </p>
                <a
                  className="ek-btn-view-all"
                  href={href}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  View All Styles
                </a>
              </div>
            </div>
            <div className="col-md-6 col-lg-7 ek-nss-img-col">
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
