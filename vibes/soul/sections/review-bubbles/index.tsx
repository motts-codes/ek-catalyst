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
  /** One line under the headline ("5,000+ reviews across Google, BBB, Houzz and more"). */
  rating?: string;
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

// Reviews on the light red band (the client's reference, 18 Dec 2026): a centred two-line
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
    <HomeSection className={clsx('bg-[#fdf3f5]', className)}>
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="font-heading text-3xl leading-tight text-foreground @xl:text-4xl @4xl:text-[44px]">
          <span className="block font-medium">{headline[0]}</span>
          <span className="block font-bold">{headline[1]}</span>
        </h2>
        {Boolean(rating) && (
          <p className="mt-5 inline-flex items-center justify-center gap-2 text-sm text-contrast-500 @xl:text-base">
            <Star aria-hidden className="fill-current text-[#f5a623]" size={18} />
            {rating}
          </p>
        )}
      </div>

      {/* Overflow is clipped on the cards' own column, so a slide never crosses into the left
          column over the title. */}
      <Carousel className="mt-12 @4xl:mt-16" hideOverflow={false}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] @3xl:gap-10">
          <div className="flex flex-col @3xl:justify-between">
            <div>
              <Quote
                aria-hidden
                className="fill-[var(--button-primary-background,#d90716)] text-[var(--button-primary-background,#d90716)]"
                size={56}
                strokeWidth={0}
              />
              <h3 className="mt-6 max-w-xs font-heading text-2xl font-medium leading-tight text-foreground @xl:text-3xl">
                {title}
              </h3>
            </div>
            <div className="mt-8 flex items-center gap-4 @3xl:mt-10">
              <CarouselScrollbar
                className="max-w-[12rem]"
                colorScheme="light"
                label={scrollbarLabel}
              />
              <CarouselButtons
                colorScheme="light"
                nextLabel={nextLabel}
                previousLabel={previousLabel}
              />
            </div>
          </div>

          <div className="min-w-0 overflow-hidden">
            <CarouselContent className="-ml-4 pb-2">
              {reviews.map((review, index) => (
                <CarouselItem
                  className="basis-[88%] pl-4 @lg:basis-[52%] @4xl:basis-[44%]"
                  key={index}
                >
                  <figure className="flex h-full flex-col">
                    <div className="relative flex flex-1 flex-col rounded-2xl border border-[#d90716]/15 bg-white p-6 text-foreground shadow-[0_12px_32px_-24px_rgb(0_0_0/0.25)] @xl:p-7">
                      <blockquote className="line-clamp-6 flex-1 text-[15px] leading-relaxed @xl:text-base">
                        {review.quote}
                      </blockquote>
                      <div className="mt-5">
                        <Stars count={review.stars} />
                      </div>
                      {/* The bubble's tail, pointing at the reviewer. */}
                      <span
                        aria-hidden
                        className="absolute -bottom-2.5 left-8 h-5 w-5 rotate-45 rounded-sm border-b border-r border-[#d90716]/15 bg-white"
                      />
                    </div>
                    <figcaption className="mt-6 flex items-center gap-3 pl-1">
                      <span
                        aria-hidden
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eea3a8] font-heading text-sm font-bold text-white"
                      >
                        {initials(review.name)}
                      </span>
                      <span className="flex flex-col">
                        <span className="font-semibold leading-tight text-foreground">
                          {review.name}
                        </span>
                        {(Boolean(review.location) || Boolean(review.source)) && (
                          <span className="mt-0.5 text-xs text-contrast-500">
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
        </div>
      </Carousel>

      {action && (
        <Actions
          actions={[{ label: action.label, href: action.href }]}
          className="mt-10 justify-center"
        />
      )}
    </HomeSection>
  );
}
