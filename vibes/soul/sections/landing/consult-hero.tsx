import { Image } from '~/components/image';

import { ConsultForm } from './consult-form';

const C = '/images/landing/consult';

// The consult landing page's opener: photo, headline, designers strip and badges on the left,
// the red booking form on the right.
export function ConsultHero({
  form,
  source,
  next,
}: {
  form: string;
  source: string;
  next: string;
}) {
  return (
    <section className="tr-main">
      <div className="tr-hero-container container">
        <div className="row align-items-start justify-content-center">
          <div className="col-lg-6 col-md-12 tr-left-col">
            <Image
              alt="Virtual consultation"
              className="tr-consultation-image"
              height={275}
              fetchPriority="high"
              preload
              sizes="(min-width: 576px) 500px, 100vw"
              src={`${C}/consultation.webp`}
              width={584}
            />
            <h1 className="tr-main-heading">
              <span className="tr-red-text">The kitchen you&apos;ve pictured,</span>
              <br /> designed around you.
            </h1>
            <p className="tr-sub-heading">
              Sit down with an Express Kitchens designer — in a showroom or virtually — and plan
              your remodel around your space, your style, and your budget. It&apos;s free, and
              there&apos;s no obligation.
            </p>
            <div className="tr-designers-row">
              <Image
                alt="Award-winning designers"
                height={51}
                sizes="400px"
                src={`${C}/designers.png`}
                width={585}
              />
            </div>
            <div className="tr-badges-row">
              <div className="tr-custom-badge">
                <img
                  alt="Price Match Guarantee"
                  height={134}
                  loading="lazy"
                  src="/images/landing/badge-price-match.svg"
                  width={114}
                />
              </div>
              <div className="tr-custom-badge">
                <img
                  alt="0% APR Finance"
                  height={134}
                  loading="lazy"
                  src="/images/landing/badge-finance.svg"
                  width={114}
                />
              </div>
            </div>
          </div>

          <div className="col-lg-6 col-md-12 mt-lg-0 mt-5">
            <ConsultForm form={form} next={next} source={source} />
          </div>
        </div>
      </div>
    </section>
  );
}
