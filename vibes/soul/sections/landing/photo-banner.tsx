import { type ReactNode } from 'react';

import { Image } from '~/components/image';

// Full-width kitchen photo with an eyebrow line and a headline sitting at its foot.
export function PhotoBanner({
  image,
  subheadline,
  headline,
}: {
  image: string;
  subheadline: ReactNode;
  headline: ReactNode;
}) {
  return (
    <section className="tr-banner-section">
      <div aria-hidden className="tr-banner-bg">
        <Image alt="" fill sizes="100vw" src={image} />
      </div>
      <div className="tr-banner-content container">
        <p className="tr-banner-subheadline">{subheadline}</p>
        <h2 className="tr-banner-headline">{headline}</h2>
      </div>
    </section>
  );
}
