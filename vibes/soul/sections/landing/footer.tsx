const BADGES = [
  { src: 'badge_nkba.svg', alt: 'NKBA' },
  { src: 'badge_kcma.svg', alt: 'KCMA' },
  { src: 'badge_carb2.svg', alt: 'CARB2' },
  { src: 'badge_a_plus.svg', alt: 'A+ Rating' },
];
const CARDS = [
  { src: 'card_amex.svg', alt: 'Amex' },
  { src: 'card_discover.svg', alt: 'Discover' },
  { src: 'card_mastercard.svg', alt: 'MasterCard' },
  { src: 'card_visa.svg', alt: 'Visa' },
  { src: 'badge_homeadvisor.svg', alt: 'HomeAdvisor' },
  { src: 'badge_bbb_a.svg', alt: 'BBB A+' },
];

// Landing-page footer: the square logo with the Bristol address and phone on the left, the
// accreditation and payment badges on the right, the copyright on a row of its own below. The
// Stencil original also had a "108 Year Journey" logo and a two-line promise; Arun asked for both
// to go (30 Dec 2026).
export function LandingFooter() {
  return (
    <footer className="ek-footer">
      <div className="ek-footer-overlay" />
      <div className="ek-footer-container position-relative container">
        <div className="row align-items-center footer-mobile">
          <div className="col-lg-6 col-md-6 mb-lg-0 mb-4">
            <div className="ek-footer-contact d-flex justify-content-center justify-content-md-start align-items-center gap-3">
              <img
                alt="Express Kitchens"
                className="ek-square-logo"
                height={50}
                loading="lazy"
                src="/images/landing/ek_logo_square_red.svg"
                width={50}
              />
              <div className="ek-contact-info text-start">
                <p className="mb-0">
                  <a className="ek-footer-link" href="/showrooms/bristol">
                    18 Main Street, Bristol CT, 06010
                  </a>
                </p>
                <p className="mb-0">
                  <a className="ek-footer-link" href="/">
                    www.expresskitchens.com
                  </a>
                </p>
                <a className="ek-phone-link" href="tel:860-247-1000">
                  <h3 className="ek-phone mb-0">860-247-1000</h3>
                </a>
              </div>
            </div>
          </div>

          <div className="col-lg-6 col-md-6 text-md-end text-center">
            <div className="ek-footer-badges d-flex justify-content-center justify-content-md-end mb-3 gap-3">
              {BADGES.map((b) => (
                <img
                  alt={b.alt}
                  className="brand-badge"
                  height={30}
                  key={b.src}
                  loading="lazy"
                  src={`/images/landing/${b.src}`}
                  width={60}
                />
              ))}
            </div>
            <div className="ek-footer-cards d-flex justify-content-center justify-content-md-end flex-wrap gap-2">
              {CARDS.map((c) => (
                <img
                  alt={c.alt}
                  className="payment-card"
                  height={25}
                  key={c.src}
                  loading="lazy"
                  src={`/images/landing/${c.src}`}
                  width={40}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="ek-footer-bottom text-center">
          <p className="ek-footer-copyright mb-0">
            &copy; {new Date().getFullYear()} Express Kitchens.
          </p>
        </div>
      </div>
    </footer>
  );
}
