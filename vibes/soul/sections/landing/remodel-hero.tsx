import { Image } from '~/components/image';

import { RemodelForm } from './remodel-form';

const GALLERY = Array.from({ length: 18 }, (_, i) => `/images/landing/remodel/${i + 1}.webp`);

// One column of the kitchen gallery: its six photos twice over, so the slow CSS scroll loops
// without a seam. The second set is lazy.
function GalleryColumn({ images }: { images: string[] }) {
  return (
    <div className="tr-gallery-column">
      {[...images, ...images].map((src, i) => (
        <img
          alt=""
          className="tr-gallery-image"
          height={255}
          key={`${src}-${i}`}
          loading={i >= images.length ? 'lazy' : undefined}
          src={src}
          width={198}
        />
      ))}
    </div>
  );
}

// The kitchen-remodeling page is one red screen: logo, photo, headline, designers strip, copy
// and the booking form on the left; three slowly scrolling columns of kitchens on the right.
export function RemodelHero({
  form,
  source,
  next,
  logoHref = '/cabinets/assembled-cabinets',
}: {
  form: string;
  source: string;
  next: string;
  logoHref?: string;
}) {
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
            <Image
              alt="Kitchen design consultation"
              className="tr-consultation-image"
              fetchPriority="high"
              height={275}
              preload
              sizes="360px"
              src="/images/landing/consult/consultation.webp"
              width={584}
            />
            <h1 className="tr-headline">
              Plan your remodel with a real designer. Free, no obligation.
            </h1>
            <img
              alt="Expert designers"
              className="tr-designers-image"
              height={34}
              src="/images/landing/remodel/designers.png"
              width={390}
            />
            <p className="tr-subheadline">
              Sit down with an Express Kitchens designer — at home or virtually — and plan around
              your space, your style, and your budget.
            </p>
            <RemodelForm form={form} next={next} source={source} />
          </div>
        </div>

        <div aria-hidden className="tr-right-col">
          <div className="tr-gallery-container">
            <GalleryColumn images={GALLERY.slice(0, 6)} />
            <GalleryColumn images={GALLERY.slice(6, 12)} />
            <GalleryColumn images={GALLERY.slice(12, 18)} />
          </div>
        </div>
      </div>
    </section>
  );
}
