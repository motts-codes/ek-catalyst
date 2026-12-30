import { Image } from '~/components/image';

import { TaxRefundForm } from './tax-refund-form';

const T = '/images/landing/taxrefund';

const PERKS = [
  { image: `${T}/perk-plywood.png`, text: 'Plywood box free upgrade' },
  { image: `${T}/perk-soft-close.png`, text: 'Soft-close hinges & drawers' },
  { image: `${T}/perk-rollout-trays.png`, text: 'Rollout trays discount & organizers' },
  { image: `${T}/perk-free-shipping.png`, text: 'Free shipping on handles & free samples' },
];

// The tax-refund page: red screen, copy and the perks box beside a floating "kitchen in a gift
// box", the form below the perks, the two white badges under the box.
export function TaxRefundHero({ form, source }: { form: string; source: string }) {
  return (
    <section className="tr-taxrefund">
      <div className="tr-container">
        <div className="tr-logo-area">
          <a href="/">
            <img
              alt="Express Kitchens"
              className="tr-landing-logo"
              height={66}
              src="/images/landing/consult/EK_logo_white.png"
              width={462}
            />
          </a>
        </div>

        <div className="tr-grid">
          <div className="tr-left-col">
            <div className="tr-tagline">TAX REFUND SPECIAL — LIMITED PERIOD OFFER</div>
            <h1 className="tr-headline">Your Tax Refund Can Become a New Kitchen by Next Week.</h1>
            <p className="tr-subheadline">
              50,000 all-plywood cabinets ready-to-ship. Factory-direct prices. Installed in days,
              not months.
            </p>

            <div className="tr-perks-box">
              <p className="tr-perks-header">Every upgrade included. No hidden costs</p>
              <ul className="tr-perks-grid">
                {PERKS.map((perk) => (
                  <li className="tr-perk-item" key={perk.text}>
                    <div className="tr-perk-img-wrap">
                      <img
                        alt=""
                        className="tr-perk-img"
                        height={104}
                        loading="lazy"
                        src={perk.image}
                        width={104}
                      />
                    </div>
                    <span className="tr-perk-text">{perk.text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <TaxRefundForm form={form} source={source} />
          </div>

          <div className="tr-right-col">
            <div className="tr-image-wrapper">
              <img
                alt=""
                className="tr-hero-shadow"
                height={357}
                src={`${T}/kitchen-gift-box-shadow.webp`}
                width={636}
              />
              <Image
                alt="A new kitchen in a gift box"
                className="tr-hero-box"
                fetchPriority="high"
                height={1219}
                preload
                sizes="(min-width: 992px) 45vw, 100vw"
                src={`${T}/kitchen-gift-box.webp`}
                width={1090}
              />
            </div>
            <div className="tr-badges-container">
              <img
                alt="Price Match Guarantee"
                className="tr-badge"
                height={99}
                src={`${T}/badge_price_match_white.svg`}
                width={93}
              />
              <img
                alt="0% APR Finance"
                className="tr-badge"
                height={67}
                src={`${T}/badge_finance_white.svg`}
                width={67}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
