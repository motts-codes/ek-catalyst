import { type ReactNode } from 'react';

import { Image } from '~/components/image';

export interface ServiceCard {
  image: string;
  title: string;
  desc: string;
}

const C = '/images/landing/consult';

export const CONSULT_SERVICES: ServiceCard[] = [
  {
    image: `${C}/services-cabinets.webp`,
    title: 'Assembled cabinets',
    desc: 'Fully built, soft-close, 3/4" all-plywood boxes — our signature product, ready to install.',
  },
  {
    image: `${C}/services-appliances.webp`,
    title: 'Appliances',
    desc: 'Pair your cabinets with the right range, hood and refrigerator — sized and specced to fit.',
  },
  {
    image: `${C}/services-hardware.webp`,
    title: 'Hardware & organizers',
    desc: 'Pulls, pull-outs, and drawer organizers to finish the look and make everything easier to use.',
  },
];

// "What we will help with": three photo cards.
export function ServicesGrid({
  tag = 'WHAT WE WILL HELP WITH',
  title = (
    <>
      One consult covers <span className="highlight">your whole kitchen.</span>
    </>
  ),
  cards = CONSULT_SERVICES,
}: {
  tag?: string;
  title?: ReactNode;
  cards?: ServiceCard[];
}) {
  return (
    <section className="tr-services-section">
      <div className="tr-services-container">
        <div className="tr-services-header">
          <span className="tr-services-tag">{tag}</span>
          <h2 className="tr-services-title">{title}</h2>
        </div>
        <div className="tr-services-grid">
          {cards.map((card) => (
            <div className="tr-services-card" key={card.title}>
              <div className="tr-services-img-wrapper">
                <Image
                  alt={card.title}
                  height={564}
                  sizes="(min-width: 992px) 33vw, (min-width: 768px) 50vw, 100vw"
                  src={card.image}
                  width={830}
                />
              </div>
              <h3 className="tr-services-card-title">{card.title}</h3>
              <p className="tr-services-card-desc">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
