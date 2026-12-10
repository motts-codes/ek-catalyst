import { clsx } from 'clsx';
import { Truck, WalletMinimal } from 'lucide-react';
import { type ReactNode } from 'react';

import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { Image } from '~/components/image';
import { Link } from '~/components/link';
import { finishLabel } from '~/lib/cabinets/finish-label';

import { ListingFiltersAside } from './filters-visibility';

// Dots shown on a card before the "Choose from N colors" count takes over.
const MAX_CARD_SWATCHES = 8;

/**
 * One cabinet line/finish card (e.g. Avon, Dover). Data comes from the child category's BigCommerce
 * metafields (pricing_10x10 / fulfillment / sample) for the selected program (Assembled or RTA) —
 * see the category page's cabinet-lines data path.
 */
export interface CabinetLine {
  entityId: number;
  name: string;
  /** The door style for the card title ("Beacon Hill"); the name without its colour. */
  doorStyle?: string;
  /** A single-colour collection's finish ("Painted White"), shown in red after the door style. */
  finish?: string;
  /** Category page URL, e.g. /cabinets/avon/ */
  href: string;
  image?: { src: string; alt: string };
  /** Fit the cover with object-contain instead of object-cover (used for the contractor door-sample
   *  cover, which shouldn't be cropped). */
  containCover?: boolean;
  /** Second gallery image (e.g. door sample) — revealed on hover, bottom-right, sliding up. */
  hoverImage?: { src: string; alt: string };
  /** The door sample and the kitchen photo as such, whichever way the audience-aware card uses
   *  them (contractor cards drop the kitchen; the estimator still needs it). */
  photos?: { door?: string; kitchen?: string };
  /** "Basic Kitchen Starting" price for the selected program. */
  price?: string;
  /** Strikethrough / was-price. */
  strikePrice?: string;
  /** e.g. "As Low As $46.16/Month". */
  emiText?: string;
  /** Delivery promise for the program, e.g. "3 Weeks". */
  deliveryTime?: string;
  /** Order-sample link (falls back to the category page when absent). */
  orderSampleHref?: string;
  /** Product line name from the Cabinets master list, e.g. "Star", "Prism", "Euro Max". */
  productLine?: string;
  /** Multi-colour collections: each finish's kitchen photo by finish name. */
  finishKitchens?: Record<string, string>;
  /** Multi-colour collections: each finish's door render by finish name. */
  finishDoors?: Record<string, string>;
  /** Multi-colour collections: the colours, for the swatch row beside the name. */
  finishSwatches?: Array<{ name: string; hex: string }>;
  /** What the listing's filter panel can narrow by (lib/cabinets/cabinet-lines-data). */
  facets?: {
    colors: string[];
    construction?: string;
    style?: string;
    finishTypes: string[];
  };
}

interface Props {
  title?: string;
  description?: string;
  /** Which program these prices/delivery represent — drives the heading and lets the RTA page reuse
   *  this section with the same shape. */
  program?: 'assembled' | 'rta';
  lines: CabinetLine[];
  /** "New to RTA? Watch the explainer" — the guided page for this program. */
  explainerHref?: string;
  /** A filters sidebar beside the cards (the listings' "Show all filters" panel), inside a
   *  ListingFiltersProvider that slides it open and shut. On phones it stacks above the cards. */
  aside?: ReactNode;
  className?: string;
}

export function CabinetLines({
  title,
  description,
  program = 'assembled',
  lines,
  explainerHref,
  aside,
  className,
}: Props) {
  return (
    <div className={clsx('bg-[#f9fafd] @container', className)}>
      <div className="mx-auto max-w-screen-2xl px-6 pb-12 pt-6 @xl:px-9 @4xl:px-14">
        {(Boolean(title) || Boolean(description) || Boolean(explainerHref)) && (
          <div className="mb-8 flex flex-wrap items-end justify-end gap-x-8 gap-y-4">
            <div className="mr-auto max-w-3xl empty:hidden">
              {Boolean(title) && (
                <h1 className="font-heading text-3xl font-medium leading-tight @lg:text-4xl @2xl:text-5xl">
                  {title}
                </h1>
              )}
              {Boolean(description) && (
                <p className="mt-3 text-sm leading-relaxed text-contrast-500 @xl:text-base">
                  {description}
                </p>
              )}
            </div>
            {Boolean(explainerHref) && (
              <Link
                className="inline-flex items-center gap-1.5 rounded-full border border-contrast-200 bg-white px-4 py-2 text-sm text-contrast-500 transition-colors hover:border-foreground hover:text-foreground"
                href={explainerHref ?? '#'}
              >
                New to {program === 'rta' ? 'RTA' : 'assembled'}?
                <span className="font-semibold text-foreground">Watch the explainer ▶</span>
              </Link>
            )}
          </div>
        )}

        <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-start @4xl:gap-10">
          {aside != null && <ListingFiltersAside>{aside}</ListingFiltersAside>}
          {lines.length === 0 ? (
            <p className="flex-1 text-contrast-500">No collections match these filters.</p>
          ) : (
            // The grid sizes its columns by its own width, so they adapt as the sidebar slides.
            <div className="min-w-0 flex-1 @container">
              {/* Phones: the product grid's two-up, edge to edge (trial, Arun 4 Dec 2026). */}
              <div className="grid grid-cols-1 gap-6 @xl:grid-cols-2 @4xl:grid-cols-3 max-sm:-mx-1.5 max-sm:grid-cols-2 max-sm:gap-x-2 max-sm:gap-y-4">
                {lines.map((line) => (
                  <CabinetLineCard key={line.entityId} line={line} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Exported so other sections (e.g. the home page's best-sellers grid) can reuse the exact card.
export function CabinetLineCard({ line }: { line: CabinetLine }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-contrast-100 bg-white transition-[transform,box-shadow] duration-300 ease-out @container hover:-translate-y-1 hover:shadow-[0_24px_48px_-28px_rgb(0_0_0/0.3)] max-sm:rounded-lg">
      {/* Image (whole card links to the category page). Neutral placeholder when the category has no
          image (Avon/Dover currently don't). */}
      <Link
        aria-label={line.name}
        className="relative block aspect-[16/11] overflow-hidden bg-contrast-100 max-sm:aspect-[4/3]"
        href={line.href}
      >
        {line.image ? (
          <Image
            alt={line.image.alt}
            className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-105 ${
              line.containCover ? 'object-contain p-4' : 'object-cover'
            }`}
            fill
            sizes="(min-width: 56rem) 33vw, (min-width: 36rem) 50vw, 100vw"
            src={line.image.src}
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="px-4 text-center text-2xl font-bold leading-snug tracking-tighter text-contrast-400 @xs:text-4xl">
              {line.name}
            </span>
          </div>
        )}

        {/* Door-sample reveal: hidden bottom-right, slides up + fades in on card hover. */}
        {line.hoverImage && (
          <div className="pointer-events-none absolute bottom-3 right-3 w-[42%] max-w-[10rem] translate-y-[130%] overflow-hidden rounded-lg border-2 border-white opacity-0 shadow-lg transition-all duration-500 ease-out group-hover:translate-y-0 group-hover:opacity-100">
            <div className="relative aspect-square">
              <Image
                alt={line.hoverImage.alt}
                className="h-full w-full object-cover"
                fill
                sizes="128px"
                src={line.hoverImage.src}
                unoptimized
              />
            </div>
          </div>
        )}
      </Link>

      {/* Phones: half the side padding (Arun, 4 Dec 2026). */}
      <div className="flex flex-1 flex-col p-6 max-sm:px-3 max-sm:py-3">
        {/* Door style in black, the single finish in brand red, all caps; no red on multi-colour
            collections (their dots and count carry the colours). */}
        {/* Name on the left; on a per-finish (Prism) collection the finishes sit on the right as a
            row of dots with the count beneath. The row keeps one height on every card so the price
            strips line up across a row. */}
        {/* Phones (narrow two-up cards): the finish dots + count drop under the name instead of
            fighting it for the width (Arun, 4 Dec 2026). */}
        <div className="flex min-h-[2.25rem] items-start justify-between gap-3 max-sm:min-h-0 max-sm:flex-col max-sm:gap-1">
          <h2 className="font-heading text-[23px] font-bold uppercase leading-tight max-sm:text-[15px]">
            <Link className="transition-colors hover:text-contrast-500" href={line.href}>
              <LineName doorStyle={line.doorStyle ?? line.name} finish={line.finish} />
            </Link>
          </h2>
          {line.finishSwatches != null && line.finishSwatches.length > 1 && (
            <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5 max-sm:flex-row max-sm:items-center max-sm:gap-2 max-sm:pt-0">
              {/* At most eight dots (the Euro Value lines run to 52 colours); the count below
                  carries the real number. */}
              <span aria-hidden className="flex items-center -space-x-1">
                {line.finishSwatches.slice(0, MAX_CARD_SWATCHES).map((swatch) => (
                  <span
                    className="inline-block size-3.5 rounded-full border border-white shadow-[0_0_0_1px_rgb(0_0_0/0.08)]"
                    key={swatch.name}
                    style={{ backgroundColor: swatch.hex || '#e5e5e5' }}
                    title={finishLabel(swatch.name)}
                  />
                ))}
              </span>
              <span className="whitespace-nowrap text-[11px] font-semibold tracking-wide text-[#6b6b6b]">
                {/* Phones: just "9 colors" beside the dots. */}
                <span className="max-sm:hidden">Choose from </span>
                {line.finishSwatches.length} colors
              </span>
            </div>
          )}
        </div>

        {/* The facts strip, sized from the live landing page's price grid: current price, was-price,
            finance and lead time in one bordered row. Two of its colours failed WCAG on the pink
            (was-price #d4d4d4, finance #f9858d) and are replaced with #6b6b6b and brand red. */}
        {hasFacts(line) && (
          <>
            {/* A quiet eyebrow, 9px on purpose: it repeats on every card and only labels the price
                (Arun's call, 26 Nov 2026, after EK's audit flagged the size; the finance line beside
                it is smaller still and was not raised). */}
            <p className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-[#6b6b6b] max-sm:mt-1.5 max-sm:text-[8px]">
              10x10 Kitchen starting
            </p>
            {/* Two cells: the price (and was-price) on the left; on the right the finance line and
                the ship line, stacked and left-aligned. Stacks top/bottom on narrow screens. */}
            <div className="mt-1.5 grid grid-cols-1 rounded-xl border border-[#fcb6bb] bg-[#fdf8f8] text-[#404040] @[26rem]:grid-cols-[1fr_auto] max-sm:mt-1 max-sm:rounded-lg max-sm:[--amount-cents-scale:0.85] max-sm:[--amount-scale:0.75]">
              {line.price != null && line.price !== '' && (
                <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 px-[13px] py-3 max-sm:px-1.5 max-sm:py-2">
                  <span className="font-heading font-bold leading-none text-[var(--button-primary-background,#d90716)]">
                    <Amount
                      cents={17}
                      formatted={`$${withCommas(line.price)}`}
                      symbol={15}
                      whole={28}
                    />
                  </span>
                  {line.strikePrice != null && line.strikePrice !== '' && (
                    <span className="leading-none text-[#6b6b6b]">
                      <Amount
                        cents={12}
                        formatted={`$${withCommas(line.strikePrice)}`}
                        strike
                        symbol={12}
                        whole={18}
                      />
                    </span>
                  )}
                </div>
              )}
              {/* Phones (two-up cards): stacked and compact; labels may wrap. */}
              <div className="flex flex-col justify-center gap-1.5 border-t border-[#fcb6bb] px-[13px] py-2.5 @[26rem]:border-l @[26rem]:border-t-0 @[26rem]:px-4 max-sm:gap-1 max-sm:px-1.5 max-sm:py-2">
                {line.emiText != null && line.emiText !== '' && (
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium leading-none max-sm:whitespace-normal max-sm:leading-snug">
                    <WalletMinimal
                      aria-hidden
                      className="shrink-0 text-[var(--button-primary-background,#d90716)]"
                      size={16}
                      strokeWidth={1.5}
                    />
                    <Finance text={line.emiText} />
                  </div>
                )}
                {line.deliveryTime != null && line.deliveryTime !== '' && (
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium leading-none max-sm:whitespace-normal max-sm:leading-snug">
                    <Truck
                      aria-hidden
                      className="shrink-0 text-[var(--button-primary-background,#d90716)]"
                      size={16}
                      strokeWidth={1.5}
                    />
                    <span>Ships {line.deliveryTime}</span>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* CTAs pinned to the card bottom so they align across the row. Shop is the brand red;
            Order sample is outlined black and fills black on hover (the same slide as every button). */}
        <div className="mt-auto flex flex-wrap gap-2 pt-5 max-sm:gap-1.5 max-sm:pt-3 max-sm:[&>a]:w-full max-sm:[&>a]:justify-center">
          <ButtonLink href={line.href} shape="pill" size="small" variant="primary">
            Shop Now
          </ButtonLink>
          <ButtonLink
            className="!border-[0.5px] border-foreground bg-white text-foreground after:!bg-foreground hover:!text-white"
            href={line.orderSampleHref ?? line.href}
            shape="pill"
            size="small"
            variant="tertiary"
          >
            Order Sample
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

function hasFacts(line: CabinetLine): boolean {
  return [line.price, line.emiText, line.deliveryTime].some((v) => v != null && v !== '');
}

// A price as the landing page sets it: small symbol, big dollars, raised cents, each at its own
// pixel size. Falls back to the raw string when it isn't <symbol><whole>.<cents>.
export function Amount({
  formatted,
  symbol,
  whole,
  cents,
  strike = false,
}: {
  formatted: string;
  symbol: number;
  whole: number;
  cents: number;
  /** Strike each piece (a decoration on the wrapper doesn't reach into an inline-flex). */
  strike?: boolean;
}) {
  const match = /^(\D*)(\d[\d,]*)(?:[.,](\d+))?(\D*)$/.exec(formatted);

  if (!match) return formatted;

  const [, sym, dollars, cent, suffix] = match;
  const piece = clsx('leading-none', strike && 'line-through');
  // A wrapper may set --amount-scale (the phone price box uses 0.75) and, for the raised cents,
  // --amount-cents-scale on top of it; both default to 1.
  const scaled = (px: number, extra = '') => `calc(${px}px * var(--amount-scale, 1)${extra})`;
  const centsScaled = (px: number) => scaled(px, ' * var(--amount-cents-scale, 1)');

  return (
    <span aria-label={formatted} className="inline-flex items-start">
      {Boolean(sym) && (
        <span className={piece} style={{ fontSize: scaled(symbol) }}>
          {sym}
        </span>
      )}
      <span className={piece} style={{ fontSize: scaled(whole) }}>
        {dollars}
      </span>
      {Boolean(cent) && (
        <span className={piece} style={{ fontSize: centsScaled(cents) }}>
          {cent}
        </span>
      )}
      {suffix || null}
    </span>
  );
}

// "Avon" → AVON; "Derry Stratus" → DERRY + STRATUS in red. The first word is the collection, the
// rest the finish.
function LineName({ doorStyle, finish }: { doorStyle: string; finish?: string }) {
  return (
    <>
      {doorStyle}
      {finish != null && finish !== '' && (
        <>
          {' '}
          <span className="text-[var(--button-primary-background,#d90716)]">{finish}</span>
        </>
      )}
    </>
  );
}

// "As Low As $50.73/Month" → the words on one line, the amount and its suffix on the next, at the
// landing page's sizes. Anything that doesn't fit that shape renders as given.
// "As Low As $78.10/Month": only the dollar sign is raised; the amount, cents and "/Month" run
// on as ordinary text.
export function Finance({
  text,
  symbol = 8,
  whole = 11,
}: {
  text: string;
  /** Pixel sizes for the raised dollar sign and the amount. */
  symbol?: number;
  whole?: number;
}) {
  const match = /^(.*?)\s*\$([\d,]+(?:\.\d+)?)(.*)$/.exec(text);

  if (!match) return text;

  const [, label, amount, rawSuffix = ''] = match;
  // "/Month" in the stored text reads as "/month".
  const suffix = rawSuffix.replace(/\/month\b/i, '/month');

  return (
    <span className="inline-flex flex-wrap items-baseline gap-1">
      {/* Phones (two-up cards): the wallet icon carries the meaning, so just the amount. */}
      {Boolean(label) && <span className="whitespace-nowrap max-sm:hidden">{label}</span>}
      {/* Baseline-aligned with the label; only the dollar sign sits up at the top. */}
      <span aria-label={`$${amount ?? ''}${suffix}`} className="inline-flex items-baseline">
        {/* Raised small dollar sign on desktop; on phones it runs inline at the amount's size. */}
        <span className="self-start leading-none max-sm:hidden" style={{ fontSize: symbol }}>
          $
        </span>
        <span className="leading-none" style={{ fontSize: whole }}>
          <span className="sm:hidden">$</span>
          {amount}
          {suffix}
        </span>
      </span>
    </span>
  );
}

// Add thousands separators to a raw price string ("3289.55" -> "3,289.55"). Preserves the cents and
// is a no-op if the value already has commas.
export function withCommas(value: string): string {
  const [whole = '', cents] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return cents != null ? `${grouped}.${cents}` : grouped;
}
