import { clsx } from 'clsx';
import { Play, Quote, Star } from 'lucide-react';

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

import { ReviewQuote } from './review-quote';
import { type VideoTestimonial, VimeoCard } from './vimeo-card';

export type { VideoTestimonial } from './vimeo-card';

/** A written review, or a video testimonial card between them. */
export type ReviewItem = CustomerReview | VideoTestimonial;

const isVideo = (item: ReviewItem): item is VideoTestimonial => 'kind' in item;

interface Props {
  /** The red eyebrow ("Read the reviews"), as on the other home bands. */
  kicker?: string;
  /** The headline ("Remodel with confidence."). */
  title: string;
  /** The grey line under it ("5,000+ reviews across Google, BBB, Houzz and more"). */
  description?: string;
  /** The left column's title beside the cards. */
  sideTitle?: string;
  reviews: ReviewItem[];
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

function ReviewBubble({ review }: { review: CustomerReview }) {
  return (
    <figure className="flex h-full flex-col">
      <div className="relative flex flex-1 flex-col rounded-2xl border border-[#d90716]/15 bg-white p-6 text-foreground shadow-[0_12px_32px_-24px_rgb(0_0_0/0.25)] @xl:p-7">
        <ReviewQuote name={review.name} quote={review.quote} stars={review.stars} />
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
          <span className="font-semibold leading-tight text-foreground">{review.name}</span>
          {(Boolean(review.location) || Boolean(review.source)) && (
            <span className="mt-0.5 text-xs text-contrast-500">
              {[review.location, review.source].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

// The video testimonial in the row: the player fills a card the height of its neighbours.
function VideoBubble({ video }: { video: VideoTestimonial }) {
  return (
    <figure className="flex h-full flex-col">
      <div className="relative min-h-[15rem] flex-1 overflow-hidden rounded-2xl border border-[#d90716]/15 bg-black shadow-[0_12px_32px_-24px_rgb(0_0_0/0.25)]">
        <VimeoCard className="absolute inset-0" video={video} />
      </div>
      <figcaption className="mt-6 flex items-center gap-3 pl-1">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--button-primary-background,#d90716)] text-white"
        >
          <Play className="ml-0.5" fill="currentColor" size={16} strokeWidth={2} />
        </span>
        <span className="flex flex-col">
          <span className="font-semibold leading-tight text-foreground">{video.title}</span>
          <span className="mt-0.5 text-xs text-contrast-500">
            Video testimonial{video.duration != null ? ` · ${video.duration}` : ''}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

// Reviews on the light red band (the client's reference, 18 Dec 2026): the home band heading
// (red eyebrow, headline, grey line), then "What our customers are saying" with the carousel
// controls on the left and white speech-bubble cards (quote, stars, a tail to the reviewer's
// initials and name) sliding on the right. Long quotes are clamped; the action leads to the
// full reviews page. The previous home reviews band (ReviewMarquee) is kept for
// HOME_REVIEWS_VARIANT=legacy.
export function ReviewBubbles({
  kicker,
  title,
  description,
  sideTitle = 'What our customers are saying',
  reviews,
  action,
  className,
  previousLabel = 'Previous',
  nextLabel = 'Next',
  scrollbarLabel = 'Scroll reviews',
}: Props) {
  return (
    <HomeSection
      className={clsx('bg-[#fdf3f5]', className)}
      description={description}
      kicker={kicker}
      title={title}
    >
      <Carousel className="mt-2 @4xl:mt-4" hideOverflow={false}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] @3xl:gap-10">
          {/* Phones skip the quote mark and side title and get the controls under the cards
              instead (Arun, 20 Dec 2026); desktop keeps the left column. */}
          <div className="hidden flex-col @3xl:flex @3xl:justify-between">
            <div>
              <Quote
                aria-hidden
                className="fill-[var(--button-primary-background,#d90716)] text-[var(--button-primary-background,#d90716)]"
                size={56}
                strokeWidth={0}
              />
              <h3 className="mt-6 max-w-xs font-heading text-2xl font-medium leading-tight text-foreground @xl:text-3xl">
                {sideTitle}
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

          <div className="min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
            <CarouselContent className="-ml-4 pb-2">
              {reviews.map((item, index) => (
                <CarouselItem
                  className="basis-[88%] pl-4 @lg:basis-[52%] @4xl:basis-[44%]"
                  key={index}
                >
                  {isVideo(item) ? <VideoBubble video={item} /> : <ReviewBubble review={item} />}
                </CarouselItem>
              ))}
            </CarouselContent>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-4 @3xl:hidden">
          <CarouselScrollbar className="max-w-[12rem]" colorScheme="light" label={scrollbarLabel} />
          <CarouselButtons
            colorScheme="light"
            nextLabel={nextLabel}
            previousLabel={previousLabel}
          />
        </div>
      </Carousel>

      {action && (
        <Actions
          actions={[{ label: action.label, href: action.href }]}
          className="mt-8 justify-center @3xl:mt-10"
        />
      )}
    </HomeSection>
  );
}
