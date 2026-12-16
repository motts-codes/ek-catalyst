import { clsx } from 'clsx';

import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { StarCheck } from '@/vibes/soul/primitives/icons/star-check';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { OUTLINE_BUTTON } from '@/vibes/soul/sections/page-kit';

import { ImageSlideshow, type SlidePhoto } from './image-slideshow';

export interface ClearanceSetCard {
  title: string;
  images: SlidePhoto[];
  paragraphs: string[];
  bullets?: string[];
  price: string;
  priceNote?: string;
  /** Where "Ask about this set" goes (the enquiry form, pre-filled with this set). */
  askHref?: string;
}

interface Props {
  id?: string;
  kicker?: string;
  title?: string;
  description?: string;
  sets: ClearanceSetCard[];
  /** The small print under every price. */
  disclaimer: string;
  phone: string;
  phoneHref: string;
  tint?: boolean;
}

// The clearance sets as alternating rows: the photos (a slideshow when there are several) on one
// side, EK's description and the price on the other, swapping sides down the page so a long
// list stays easy to scan. Each row ends with the two ways to buy: call, or ask by form.
export function ClearanceSets({
  id,
  kicker,
  title,
  description,
  sets,
  disclaimer,
  phone,
  phoneHref,
  tint = false,
}: Props) {
  return (
    <HomeSection description={description} id={id} kicker={kicker} tint={tint} title={title}>
      <ol className="divide-y divide-contrast-100">
        {sets.map((set, i) => (
          <li
            className={clsx(
              'grid items-center gap-7 py-10 first:pt-0 last:pb-0 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @3xl:gap-12 @3xl:py-12',
              // Even rows put the photo on the right.
              i % 2 === 1 && '@3xl:[&>*:first-child]:order-2',
            )}
            key={set.title}
          >
            <ImageSlideshow label={set.title} photos={set.images} priority={i === 0} />
            <div>
              <h3 className="font-heading text-xl font-bold leading-snug @xl:text-2xl">
                {set.title}
              </h3>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-contrast-500">
                {set.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {set.bullets != null && (
                  <ul className="space-y-2">
                    {set.bullets.map((b) => (
                      <li className="flex gap-2.5" key={b}>
                        <StarCheck
                          aria-hidden
                          className="mt-0.5 shrink-0 text-[var(--button-primary-background,#d90716)]"
                          size={16}
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <p className="mt-5 flex flex-wrap items-baseline gap-x-2.5">
                <span className="font-heading text-2xl font-bold tracking-tight @xl:text-3xl">
                  {set.price}
                </span>
                {set.priceNote != null && (
                  <span className="text-sm text-contrast-500">{set.priceNote}</span>
                )}
              </p>
              <p className="mt-1.5 text-xs text-contrast-400">{disclaimer}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink href={phoneHref} shape="pill" size="small" variant="primary">
                  Call {phone}
                </ButtonLink>
                {set.askHref != null && (
                  <ButtonLink
                    className={OUTLINE_BUTTON}
                    href={set.askHref}
                    shape="pill"
                    size="small"
                    variant="ghost"
                  >
                    Ask about this set
                  </ButtonLink>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </HomeSection>
  );
}
