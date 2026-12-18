import { clsx } from 'clsx';
import { Quote, Star } from 'lucide-react';

import {
  Carousel,
  CarouselButtons,
  CarouselContent,
  CarouselItem,
  CarouselScrollbar,
} from '@/vibes/soul/primitives/carousel';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { Actions } from '@/vibes/soul/sections/page-kit';
import { type CustomerReview } from '@/vibes/soul/sections/review-carousel';

interface Props {
  /** Two lines, the second in bold ("Read the reviews." / "Remodel with confidence."). */
  headline: [string, string];
  /** The rating line under the headline: "4.5/5 · Google · Based on 360+ reviews". */
  rating?: { score: string; source: string; basedOn: string };
  /** The left column's title beside the cards. */
  title?: string;
  reviews: CustomerReview[];
  action?: { label: string; href: string };
  className?: string;
  previousLabel?: string;
  nextLabel?: string;
  scrollbarLabel?: string;
}

// Initials avatar from "Scott B." → "SB".
function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) =>
      part
        .replace(/[^A-Za-z]/g, '')
        .charAt(0)
        .toUpperCase(),
    )
    .filter(Boolean)
    .slice(0, 2)
    .join('');
}

function Stars({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <div aria-label={`${count} out of 5 stars`} className="flex gap-0.5 text-[#f5a623]" role="img">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          aria-hidden
          className={index < count ? 'fill-current' : 'opacity-25'}
          key={index}
          size={size}
        />
      ))}
    </div>
  );
}

// Reviews on the brand-red band (the client's reference, 18 Dec 2026): a centred two-line
// headline with the rating line, then "What our customers are saying" with the carousel
// controls on the left and white speech-bubble cards (quote, stars, a tail to the reviewer's
// initials and name) sliding on the right. Long quotes are clamped; the action leads to the
// full reviews page. The previous home reviews band (ReviewMarquee) is kept for
// HOME_REVIEWS_VARIANT=legacy.
export function ReviewBubbles({
  headline,
  rating,
  title = 'What our customers are saying',
  reviews,
  action,
  className,
  previousLabel = 'Previous',
  nextLabel = 'Next',
  scrollbarLabel = 'Scroll reviews',
}: Props) {
  return (
    <HomeSection className={className} tone="red">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="font-heading text-3xl leading-tight @xl:text-4xl @4xl:text-[44px]">
          <span className="block font-medium">{headline[0]}</span>
          <span className="block font-bold">{headline[1]}</span>
        </h2>
        {rating && (
          <p className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-white/90 @xl:text-base">
            <span className="font-semibold text-white">{rating.score}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Star aria-hidden className="fill-current text-[#f5a623]" size={18} />
              {rating.source}
            </span>
            <span>{rating.basedOn}</span>
          </p>
        )}
      </div>

      <Carousel className="mt-12 @4xl:mt-16">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] @3xl:gap-10">
          <div className="flex flex-col @3xl:justify-between">
            <div>
              <Quote
                aria-hidden
                className="fill-white/35 text-white/35"
                size={56}
                strokeWidth={0}
              />
              <h3 className="mt-6 max-w-xs font-heading text-2xl font-medium leading-tight @xl:text-3xl">
                {title}
              </h3>
            </div>
            <div className="mt-8 flex items-center gap-4 @3xl:mt-10">
              <CarouselScrollbar
                className="max-w-[12rem]"
                colorScheme="dark"
                label={scrollbarLabel}
              />
              <CarouselButtons
                colorScheme="dark"
                nextLabel={nextLabel}
                previousLabel={previousLabel}
              />
            </div>
          </div>

          <CarouselContent className="-ml-4 min-w-0 pb-2">
            {reviews.map((review, index) => (
              <CarouselItem
                className="basis-[88%] pl-4 @lg:basis-[52%] @4xl:basis-[44%]"
                key={index}
              >
                <figure className="flex h-full flex-col">
                  <div className="relative flex flex-1 flex-col rounded-2xl bg-white p-6 text-foreground shadow-[0_12px_32px_-20px_rgb(0_0_0/0.4)] @xl:p-7">
                    <blockquote className="line-clamp-6 flex-1 text-[15px] leading-relaxed @xl:text-base">
                      {review.quote}
                    </blockquote>
                    <div className="mt-5">
                      <Stars count={review.stars} />
                    </div>
                    {/* The bubble's tail, pointing at the reviewer. */}
                    <span
                      aria-hidden
                      className="absolute -bottom-2.5 left-8 h-5 w-5 rotate-45 rounded-sm bg-white"
                    />
                  </div>
                  <figcaption className="mt-6 flex items-center gap-3 pl-1">
                    <span
                      aria-hidden
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 font-heading text-sm font-bold text-white ring-1 ring-white/30"
                    >
                      {initials(review.name)}
                    </span>
                    <span className="flex flex-col">
                      <span className="font-semibold leading-tight">{review.name}</span>
                      {(Boolean(review.location) || Boolean(review.source)) && (
                        <span className="mt-0.5 text-xs text-white/80">
                          {[review.location, review.source].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </span>
                  </figcaption>
                </figure>
              </CarouselItem>
            ))}
          </CarouselContent>
        </div>
      </Carousel>

      {action && (
        <Actions
          actions={[{ label: action.label, href: action.href }]}
          className={clsx('mt-10 justify-center')}
          onRed
        />
      )}
    </HomeSection>
  );
}
