'use client';

import { clsx } from 'clsx';
import { EmblaCarouselType } from 'embla-carousel';
import Autoplay from 'embla-carousel-autoplay';
import Fade from 'embla-carousel-fade';
import useEmblaCarousel from 'embla-carousel-react';
import { Pause, Play } from 'lucide-react';
import { Fragment, useCallback, useEffect, useState } from 'react';

import { Image } from '~/components/image';
import { Link } from '~/components/link';

/** Button color — pick to suit the banner background (photo vs light card). */
export type HeroCtaColor = 'red' | 'black' | 'white';

export interface HeroSlide {
  /** Small uppercase line above the headline (e.g. the audience: "For contractors"). */
  kicker?: string;
  /** Headline; use "\n" for a manual line break (the wireframe headlines are two lines). */
  title: string;
  image?: { src: string; alt: string };
  /**
   * Optional photo for phones (below the 36rem container width), where the banner is 325px tall
   * and 320–576px wide. Supply about 1200×800 (3:2) with the subject in the middle; the desktop
   * photo is used when absent.
   */
  mobileImage?: { src: string; alt: string };
  /** Whole slide links here when set. */
  href?: string;
  ctaLabel?: string;
  /** Hide the button (default shown). */
  showCta?: boolean;
  /** Default red (sits on the photo). */
  ctaColor?: HeroCtaColor;
  /**
   * Where the words go. `bottom` (default): headline bottom-left, button bottom-right. `top`:
   * headline top-left with the button under it, for a photo whose subject fills the lower half.
   */
  textPosition?: 'bottom' | 'top';
  /** Which side of the photo to keep when the panel is narrower than the image (default centre). */
  imagePosition?: 'left' | 'center' | 'right';
}

export interface HeroOffer {
  kicker: string;
  headline: string;
  description?: string;
  href: string;
  ctaLabel?: string;
  /** Hide the button (default shown). */
  showCta?: boolean;
  /** Default white (sits on the light card). */
  ctaColor?: HeroCtaColor;
  /**
   * Optional photo. With one, the card becomes a photo banner: the picture fills it and the copy
   * sits over it in white with no scrim, so bake any darkening the text needs into the photo
   * (about 510×350 at 1×; double for retina).
   */
  image?: { src: string; alt: string };
  /**
   * Optional scheduled teaser. Until `until` the card shows the teaser's copy and photo with a live
   * countdown; from that moment it shows the offer itself, with no deploy in between.
   */
  teaser?: HeroOfferTeaser;
}

export interface HeroOfferTeaser {
  /** ISO time with its offset, e.g. 2027-01-04T00:00:00-05:00 (midnight Eastern). */
  until: string;
  headline: string;
  description?: string;
  image?: { src: string; alt: string };
  /** Defaults to the offer's own link, button and colour. */
  href?: string;
  ctaLabel?: string;
  showCta?: boolean;
  ctaColor?: HeroCtaColor;
}

// Slightly smaller on phones so headline + button share one row at 390px wide.
// The site's button: a pill whose fill slides in from the left on hover. Styled spans (not
// ButtonLink) because the whole slide is already the link.
const CTA_BASE =
  'relative z-0 inline-flex min-h-9 items-center justify-center overflow-hidden rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-300 after:absolute after:inset-0 after:-z-10 after:-translate-x-[105%] after:rounded-full after:transition-[opacity,transform] after:duration-300 after:[animation-timing-function:cubic-bezier(0,0.25,0,1)] hover:after:translate-x-0 @xl:min-h-10 @xl:px-5 @xl:text-sm';
const CTA_COLOR: Record<HeroCtaColor, string> = {
  // Red fills to the dark brand red (every red button on the site hovers dark red, never
  // black); black fills to white with black text; white fills to black with white text.
  red: 'border-[var(--button-primary-background,#d90716)] bg-[var(--button-primary-background,#d90716)] text-white after:bg-[var(--button-primary-background-hover,#96050f)] hover:border-[var(--button-primary-background-hover,#96050f)]',
  black: 'border-foreground bg-foreground text-white after:bg-white hover:text-foreground',
  white:
    'border-white bg-white text-foreground after:bg-foreground hover:border-foreground hover:text-white',
};

// Embla wrapper for the photo column: loop + autoplay + fade. Autoplay runs by default, pauses
// while the pointer or keyboard focus is on the banner, and the visitor can stop/start it with the
// button (WCAG 2.2.2). `playing` follows the plugin; `held` is the visitor's own choice to stop.
function useRotator(interval: number, active: boolean) {
  const [ref, api] = useEmblaCarousel({ loop: true, duration: 20 }, [
    Autoplay({ delay: interval, active }),
    Fade(),
  ]);
  const [selected, setSelected] = useState(0);
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  // Bumped whenever playback (re)starts so the progress line's animation restarts in step.
  const [playCount, setPlayCount] = useState(0);

  const onSelect = useCallback((embla: EmblaCarouselType) => {
    setSelected(embla.selectedSnap());
    setCount(embla.snapList().length);
  }, []);

  useEffect(() => {
    if (!api) return;

    onSelect(api);

    const onPlay = () => {
      setPlaying(true);
      setPlayCount((n) => n + 1);
    };
    const onStop = () => setPlaying(false);

    api
      .on('select', onSelect)
      .on('reinit', onSelect)
      .on('autoplay:play', onPlay)
      .on('autoplay:stop', onStop);

    // Embla 9 no longer starts autoplay on init — start it explicitly, and again after a reinit
    // (e.g. a resize). Only when there is something to rotate, and never under "reduce motion".
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startAutoplay = () => {
      if (!reduceMotion && api.snapList().length > 1) api.plugins().autoplay.play();
    };

    startAutoplay();
    api.on('reinit', startAutoplay);

    return () => {
      api
        .off('select', onSelect)
        .off('reinit', onSelect)
        .off('autoplay:play', onPlay)
        .off('autoplay:stop', onStop)
        .off('reinit', startAutoplay);
    };
  }, [api, onSelect]);

  const goTo = useCallback(
    (index: number) => {
      api?.goTo(index);
      // Picking a slide restarts the timer so the new slide gets its full stay.
      if (api && !held) api.plugins().autoplay.play();
    },
    [api, held],
  );

  // The visitor's stop/start button. Acts on their choice (`held`), not on the plugin's momentary
  // state — the pointer is over the banner when they click, so autoplay is already suspended.
  const toggle = useCallback(() => {
    if (!api) return;

    if (held) {
      api.plugins().autoplay.play();
      setHeld(false);
    } else {
      api.plugins().autoplay.stop();
      setHeld(true);
    }
  }, [api, held]);

  // Pointer / focus on the banner pauses it; leaving resumes unless the visitor stopped it.
  const suspend = useCallback(() => api?.plugins().autoplay.stop(), [api]);
  const resume = useCallback(() => {
    if (api && !held) api.plugins().autoplay.play();
  }, [api, held]);

  return {
    ref,
    selected,
    count,
    goTo,
    playing,
    held,
    playCount,
    toggle,
    suspend,
    resume,
    interval,
  };
}

// Slide controls, top-right of the photo: one progress line per slide (the active one fills over
// the slide's stay, so you can see when it will change) and the stop/start button.
function SlideControls({
  count,
  selected,
  playing,
  held,
  playCount,
  interval,
  onSelect,
  onToggle,
}: {
  count: number;
  selected: number;
  /** Autoplay timer currently running (false while hovered / focused / stopped). */
  playing: boolean;
  /** The visitor pressed stop; drives the button's label and icon. */
  held: boolean;
  playCount: number;
  interval: number;
  onSelect: (index: number) => void;
  onToggle: () => void;
}) {
  if (count < 2) return null;

  return (
    <div className="absolute right-2 top-2 z-[1] flex items-center gap-1 @xl:right-3 @xl:top-3">
      <div aria-label="Slides" className="flex items-center" role="group">
        {Array.from({ length: count }).map((_, index) => (
          // 24px-tall hit area (target size) around a 2px line.
          <button
            aria-current={index === selected ? 'true' : undefined}
            aria-label={`Slide ${index + 1} of ${count}`}
            className="flex h-6 items-center px-1 focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-white"
            key={index}
            onClick={() => onSelect(index)}
            type="button"
          >
            <span className="relative block h-0.5 w-7 overflow-hidden rounded-full bg-white/40 @xl:w-9">
              {index === selected && (
                <span
                  className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-white motion-reduce:animate-none"
                  key={`fill-${playCount}`}
                  style={{
                    animation: `ek-hero-progress ${interval}ms linear forwards`,
                    animationPlayState: playing ? 'running' : 'paused',
                    transform: playing ? undefined : 'scaleX(1)',
                  }}
                />
              )}
            </span>
          </button>
        ))}
      </div>
      <button
        aria-label={held ? 'Play slideshow' : 'Pause slideshow'}
        aria-pressed={held}
        className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg border border-white/50 bg-black/20 text-white backdrop-blur-sm transition-colors hover:bg-black/40 focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-white"
        onClick={onToggle}
        type="button"
      >
        {held ? (
          <Play aria-hidden size={14} strokeWidth={2} />
        ) : (
          <Pause aria-hidden size={14} strokeWidth={2} />
        )}
      </button>
    </div>
  );
}

// The 65 / 35 frame: section, page container and the two-column grid. The columns are passed in
// so the home and /pro pages can mount the slideshow and the offer card as two separately
// editable Makeswift components.
export function HeroSplitFrame({
  left,
  right,
  className,
}: {
  left: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx('@container', className)}>
      {/* The hero alone sits on the nav card's edges (not the logo gutter the rest of the page
          uses), so the banner and the floating nav read as one block. */}
      <div className="mx-auto max-w-screen-2xl px-4 pb-2 pt-3 @xl:px-6 @4xl:px-8">
        <div className="grid gap-3.5 @3xl:grid-cols-[65fr_35fr]">
          {left}
          {right}
        </div>
      </div>
    </section>
  );
}

function HeadlineLines({ text }: { text: string }) {
  return text.split('\n').map((line, lineIndex) => (
    <Fragment key={lineIndex}>
      {lineIndex > 0 && (
        <>
          {' '}
          <br />
        </>
      )}
      {line}
    </Fragment>
  ));
}

interface SlideshowProps {
  slides: HeroSlide[];
  /** Photo rotation, ms (8 s: three slides, headline and button only). */
  slideInterval?: number;
  className?: string;
}

// Left column: the rotating photo slideshow with a two-line headline bottom-left.
export function HeroSlideshow({ slides, slideInterval = 8000, className }: SlideshowProps) {
  const photos = useRotator(slideInterval, slides.length > 1);

  return (
    <div
      className={clsx(
        'relative h-[325px] overflow-hidden rounded-3xl bg-contrast-100 @xl:h-[320px] @3xl:h-[350px]',
        className,
      )}
      onBlur={photos.resume}
      onFocus={photos.suspend}
      onMouseEnter={photos.suspend}
      onMouseLeave={photos.resume}
    >
      <div className="h-full overflow-hidden" ref={photos.ref}>
        <div className="flex h-full">
          {slides.map((slide, index) => {
            // Only the first slide is the page's h1; the others are h2 so the page keeps one.
            const Heading = index === 0 ? 'h1' : 'h2';
            const content = (
              <>
                {slide.image?.src ? (
                  <>
                    <Image
                      alt={slide.image.alt}
                      className={clsx(
                        'object-cover',
                        // A phone photo, when supplied, replaces this one below @xl.
                        Boolean(slide.mobileImage?.src) && 'hidden @xl:block',
                        // On phones the anchor eases toward the centre so the subject isn't cut off at the edge.
                        slide.imagePosition === 'left' && 'object-[35%_50%] @xl:object-left',
                        slide.imagePosition === 'right' && 'object-right',
                      )}
                      fetchPriority={index === 0 ? 'high' : undefined}
                      fill
                      preload={index === 0}
                      sizes="(min-width: 56rem) 65vw, 100vw"
                      src={slide.image.src}
                    />
                    {Boolean(slide.mobileImage?.src) && slide.mobileImage != null && (
                      <Image
                        alt={slide.mobileImage.alt}
                        className="object-cover @xl:hidden"
                        fetchPriority={index === 0 ? 'high' : undefined}
                        fill
                        preload={index === 0}
                        sizes="100vw"
                        src={slide.mobileImage.src}
                      />
                    )}
                  </>
                ) : (
                  <div
                    aria-hidden
                    className="flex h-full w-full items-center justify-center bg-neutral-600 p-6 text-center text-sm text-white/70"
                  >
                    Photo: {slide.image?.alt ?? 'kitchen'}
                  </div>
                )}
                {/* Bottom row: headline left, button right. No tint here — any darkening for
                    legibility is baked into the photo itself. The button is a styled span
                    because the whole slide is already the link. */}
                <div
                  className={clsx(
                    'absolute inset-x-0 px-4 @xl:px-8',
                    slide.textPosition === 'top'
                      ? 'top-0 pb-10 pt-5 @xl:pt-7'
                      : 'bottom-0 pb-5 pt-16 @xl:pb-8',
                  )}
                >
                  <div
                    className={clsx(
                      'flex gap-x-2 gap-y-3 @xl:gap-x-6',
                      slide.textPosition === 'top'
                        ? 'flex-col items-start pr-28 @xl:pr-36'
                        : 'flex-wrap items-end justify-between',
                    )}
                  >
                    <div className="max-w-xl">
                      {Boolean(slide.kicker) && (
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-white/70 [text-shadow:0_1px_2px_rgb(0_0_0/0.35),0_2px_14px_rgb(0_0_0/0.25)] @xl:text-xs">
                          {slide.kicker}
                        </p>
                      )}
                      <Heading
                        className={clsx(
                          'm-0 font-heading text-[28px] font-bold leading-[1.05] text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.35),0_2px_14px_rgb(0_0_0/0.25)]',
                          // Top-left copy shares the frame with the photo's subject, so a step smaller.
                          slide.textPosition === 'top'
                            ? '@xl:text-2xl @4xl:text-[27px]'
                            : '@xl:text-3xl @4xl:text-[2.5rem]',
                        )}
                      >
                        <HeadlineLines text={slide.title} />
                      </Heading>
                    </div>
                    {slide.showCta !== false && Boolean(slide.ctaLabel) && Boolean(slide.href) && (
                      <span
                        className={clsx(CTA_BASE, 'shrink-0', CTA_COLOR[slide.ctaColor ?? 'red'])}
                      >
                        {slide.ctaLabel}
                      </span>
                    )}
                  </div>
                </div>
              </>
            );

            return (
              <div className="relative h-full min-w-0 shrink-0 grow-0 basis-full" key={index}>
                {slide.href ? (
                  <Link className="block h-full" href={slide.href}>
                    {content}
                  </Link>
                ) : (
                  <div className="block h-full">{content}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <SlideControls
        count={photos.count}
        held={photos.held}
        interval={photos.interval}
        onSelect={photos.goTo}
        onToggle={photos.toggle}
        playCount={photos.playCount}
        playing={photos.playing}
        selected={photos.selected}
      />
    </div>
  );
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function countdownParts(ms: number): CountdownParts {
  const left = Math.max(0, ms);

  return {
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / HOUR),
    minutes: Math.floor((left % HOUR) / MINUTE),
    seconds: Math.floor((left % MINUTE) / SECOND),
  };
}

// Time left until the teaser's reveal, ticking once a second while it is live; null once the
// moment has passed (or with no teaser). Server and client each start from their own clock, so
// only the digits can differ at hydration (suppressed on the digit spans); the home page renders
// per request, so the teaser/offer choice itself matches.
function useTeaserCountdown(teaser?: HeroOfferTeaser): CountdownParts | null {
  const until = teaser ? Date.parse(teaser.until) : Number.NaN;
  const [now, setNow] = useState(() => Date.now());
  const active = Number.isFinite(until) && now < until;

  useEffect(() => {
    if (!active) return undefined;

    const timer = window.setInterval(() => setNow(Date.now()), SECOND);

    return () => window.clearInterval(timer);
  }, [active]);

  return active ? countdownParts(until - now) : null;
}

const COUNTDOWN_UNITS: ReadonlyArray<[keyof CountdownParts, string]> = [
  ['days', 'Days'],
  ['hours', 'Hrs'],
  ['minutes', 'Min'],
  ['seconds', 'Sec'],
];

// Four small tiles (days, hours, minutes, seconds) under the teaser headline: brand red to dark
// red, white digits, so they stand out on the photo and on the light card alike. Screen readers
// get one sentence instead of four ticking numbers.
function CountdownRow({ parts }: { parts: CountdownParts }) {
  return (
    <p className="mt-3 flex gap-2 @xl:gap-2.5">
      <span className="sr-only">
        {`Revealed in ${parts.days} days, ${parts.hours} hours and ${parts.minutes} minutes.`}
      </span>
      {COUNTDOWN_UNITS.map(([key, label]) => (
        <span
          aria-hidden
          className="flex min-w-11 flex-col items-center rounded-xl bg-gradient-to-br from-[var(--button-primary-background,#d90716)] to-[var(--button-primary-background-hover,#96050f)] px-2 py-1.5 text-white shadow-md shadow-black/20"
          key={key}
        >
          <span
            className="font-heading text-xl font-bold tabular-nums leading-none @xl:text-2xl"
            suppressHydrationWarning
          >
            {String(parts[key]).padStart(2, '0')}
          </span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide opacity-90">
            {label}
          </span>
        </span>
      ))}
    </p>
  );
}

// The teaser wears the offer's kicker, link and button colour unless it brings its own.
function teaserFace(offer: HeroOffer, teaser: HeroOfferTeaser): HeroOffer {
  return {
    kicker: offer.kicker,
    headline: teaser.headline,
    description: teaser.description,
    href: teaser.href ?? offer.href,
    ctaLabel: teaser.ctaLabel ?? offer.ctaLabel,
    showCta: teaser.showCta ?? offer.showCta,
    ctaColor: teaser.ctaColor ?? offer.ctaColor,
    image: teaser.image ?? offer.image,
  };
}

// Right column: one stationary offer card, so the offer is always readable while the photos move.
// Auto height on phones (the offer copy + button set it); fixed heights from @xl.
export function HeroOfferCard({ offer, className }: { offer: HeroOffer; className?: string }) {
  const countdown = useTeaserCountdown(offer.teaser);
  const face = countdown && offer.teaser ? teaserFace(offer, offer.teaser) : offer;

  return (
    <div
      className={clsx(
        'relative h-auto overflow-hidden rounded-3xl @xl:h-[320px] @3xl:h-[350px]',
        face.image
          ? 'min-h-[240px] bg-contrast-100 text-white'
          : 'border border-contrast-100 bg-[#f9fafd]',
        className,
      )}
    >
      {face.image && (
        <Image
          alt={face.image.alt}
          className="object-cover"
          fill
          preload
          sizes="(min-width: 56rem) 35vw, 100vw"
          src={face.image.src}
        />
      )}
      {/* Eyebrow top-left; headline and line bottom-left; button bottom-right. Bottom
          padding matches the photo banner's (@xl:pb-8) so both buttons sit on one line
          across the two banners. No scrim: any darkening is baked into the photo. */}
      <div className="relative flex h-full flex-col p-6 pb-8 @xl:p-8 @xl:pb-8">
        <p className="self-start rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--button-primary-background,#d90716)] ring-1 ring-contrast-100">
          {face.kicker}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pt-6">
          <div className="max-w-[30ch]">
            <p
              className={clsx(
                'font-heading text-xl font-bold leading-[1.1] @xl:text-2xl',
                face.image && '[text-shadow:0_1px_2px_rgb(0_0_0/0.35)]',
              )}
            >
              <HeadlineLines text={face.headline} />
            </p>
            {Boolean(face.description) && (
              <p className={clsx('mt-2 text-sm', face.image ? 'text-white' : 'text-contrast-500')}>
                {face.description}
              </p>
            )}
            {countdown && <CountdownRow parts={countdown} />}
          </div>
          {face.showCta !== false && (
            <Link className={clsx(CTA_BASE, CTA_COLOR[face.ctaColor ?? 'white'])} href={face.href}>
              {face.ctaLabel ?? 'See the offer'}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

interface Props {
  slides: HeroSlide[];
  /** The offer card is stationary: the first offer is shown, so it is always on screen. */
  offers: HeroOffer[];
  slideInterval?: number;
  className?: string;
}

// Home hero, 65 / 35: a rotating photo slideshow beside one stationary offer card. One moving
// thing on the screen; the offer is always readable. (Pages mount the two halves separately via
// HeroSplitFrame so each is its own Makeswift component.)
export function HomeHeroSplit({ slides, offers, slideInterval = 8000, className }: Props) {
  const offer = offers[0];

  return (
    <HeroSplitFrame
      className={className}
      left={<HeroSlideshow slideInterval={slideInterval} slides={slides} />}
      right={offer ? <HeroOfferCard offer={offer} /> : undefined}
    />
  );
}
