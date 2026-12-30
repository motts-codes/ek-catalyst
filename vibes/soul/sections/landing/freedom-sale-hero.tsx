import { Image } from '~/components/image';

const F = '/images/landing/freedom';

export interface SaleCard {
  image: string;
  title: string;
  subtitle: string;
  href: string;
}

// The Freedom Sale page: a fixed kitchen backdrop, centred logos, the headline, the "register"
// ticket and a card per cabinet line on offer. No form (the old page's was hidden).
export function FreedomSaleHero({
  badge,
  headline,
  cards,
  note,
}: {
  badge?: string;
  headline: string;
  cards: SaleCard[];
  note: string;
}) {
  return (
    <section className="tr-freedom">
      <Image
        alt=""
        className="tr-hero-image"
        fetchPriority="high"
        height={598}
        preload
        sizes="100vw"
        src={`${F}/desktop.webp`}
        width={1500}
      />
      <Image
        alt=""
        className="tr-hero-image tr-mobile-hero"
        height={432}
        sizes="100vw"
        src={`${F}/mobile-hero.webp`}
        width={846}
      />

      <div className="tr-grid">
        <div className="tr-center-col">
          <div className="tr-container">
            <div className="tr-logo-area">
              <a href="/">
                <img
                  alt="Express Kitchens"
                  className="tr-landing-logo"
                  height={66}
                  src={`${F}/ek-logo-center.png`}
                  width={347}
                />
              </a>
              <img
                alt="Freedom Sale"
                className="tr-fs-logo"
                height={157}
                src={`${F}/fs-logo.svg`}
                width={150}
              />
            </div>

            {badge != null && <div className="tr-offer-badge">{badge}</div>}

            <h1 className="tr-headline">{headline}</h1>

            <img
              alt="Register to unlock the offer"
              className="tr-register-ticket"
              height={126}
              src={`${F}/register-ticket.png`}
              width={260}
            />

            <div className="tr-products-container">
              <div className="tr-products-grid">
                {cards.map((card) => (
                  <a className="tr-product-card" href={card.href} key={card.href}>
                    <img
                      alt=""
                      className="tr-product-image"
                      height={92}
                      src={card.image}
                      width={80}
                    />
                    <div className="tr-product-content">
                      <h2 className="tr-product-title">{card.title}</h2>
                      <p className="tr-product-subtitle">{card.subtitle}</p>
                      <span className="tr-product-btn">
                        SHOP NOW
                        <img
                          alt=""
                          className="tr-product-arrow"
                          height={14}
                          src={`${F}/arrow.svg`}
                          width={14}
                        />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
              <p className="tr-products-note">{note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
