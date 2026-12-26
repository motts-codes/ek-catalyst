import { clsx } from 'clsx';
import { ArrowDown, PencilRuler, Repeat, Truck, WalletMinimal } from 'lucide-react';

import { slideFill } from '@/vibes/soul/lib/slide-fill';
import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { type ProductCardAddToCartAction } from '@/vibes/soul/primitives/product-card/add-to-cart-cta';
import { FinishChips } from '@/vibes/soul/sections/cabinet-finish/chips';
import { Amount, withCommas } from '@/vibes/soul/sections/cabinet-lines';
import { Image } from '~/components/image';
import { Link } from '~/components/link';
import { shortCollectionName } from '~/lib/cabinets/collection-name';

import { Gallery } from './gallery';
import { OrderSampleButton } from './order-sample-button';
import {
  type BuildPoint,
  type CollectionOffer,
  HEADER_COPY_CLASS,
  HelpRow,
  HowBuiltRow,
  OffersRow,
  type SpecLine,
  SpecRow,
} from './spec-row';

/**
 * Collection detail header shown ABOVE the product grid on a cabinet collection category page
 * (Avon, Dover). Fifty-fifty: the gallery on the left, the decision column on the right — name and
 * program, the overview, the 10×10 price, an expandable Specification, then Shop products beside
 * Order sample. Everything comes from the category's BigCommerce metafields — see
 * lib/cabinets/cabinet-collection.ts.
 */
export interface CabinetSwatch {
  id: string;
  name: string;
  /** What shoppers read (the name minus any internal decor code); the name stays the key. */
  label?: string;
  family?: 'woodgrain' | 'solid';
  hex?: string;
  image?: string;
  /** URL slug used by ?finish= when finishes are selectable. */
  slug?: string;
  /** Swatch image from the colour master list (shown as-is). */
  swatch?: string;
  /** The finish's door photo — used zoomed-in as the swatch when there's no hex or swatch image
   *  (a whole door is two panels with a white gap, which reads as a line at 20px). */
  photo?: string;
}

export interface CabinetCollectionHeaderData {
  name: string;
  /** The page's h1 when the SEO team authored one for this program; else the name is the h1. */
  heading?: string;
  /** The name without its colour ("Avon" for "Avon Painted White"), for "Shop Avon cabinets". */
  shortName?: string;
  /** Overview HTML — the collection's long copy (replaces the native BC category description). */
  overview?: string;
  /** Gallery image URLs; images[0] is the main image. */
  images?: string[];
  /** Gallery images that are door-sample photos: shown contained with padding, not cropped. */
  doorImages?: string[];
  /** Gallery images that are kitchen photos: the only ones that fill (cover) the frame. */
  kitchenImages?: string[];
  /** Each colour's own photos by finish name (finishes.by_finish[name].kitchen_image /
   *  door_image); the gallery leads with the colour the page picker holds. */
  photosByFinish?: Record<string, { kitchen?: string; door?: string }>;
  /** Merch info: line / door style / default finish. */
  line?: string;
  doorStyle?: string;
  defaultFinish?: string;
  /** Attribute selections resolved against the master lists: product line, construction, colors. */
  productLine?: string;
  construction?: string;
  colors?: CabinetSwatch[];
  /** The selected finish name (multi-finish collections); pricing/photos above reflect it. */
  selectedFinish?: string;
  /** How a finish is chosen: 'navigate' = ?finish= links that narrow the grid (per-finish lines,
   *  Prism); 'in-page' = the page holds one colour for every card (colour is a product option). */
  finishMode?: 'navigate' | 'in-page';
  /** "Basic Kitchen Starting" pricing for the shown program. */
  price?: string;
  strikePrice?: string;
  emiText?: string;
  deliveryTime?: string;
  /** Spec-sheet PDF for the shown program. */
  specSheetUrl?: string;
  /** Order-sample link (the sample's product page, with the page's colour preselected). */
  orderSampleHref?: string;
  /** The sample to add to the cart from the header button (wins over the link when an action is
   *  given): the product on this channel and the page's colour as "optionId:valueId". */
  orderSample?: { productId: number; option?: string };
  orderSamplePrice?: string;
}

// Shop products (60%) beside Order sample (40%, black outline, price in regular weight), with the
// free-samples note beneath. Both stay single-line so the row keeps one height.
function Actions({
  data,
  productsHref,
  orderSampleAction,
}: {
  data: CabinetCollectionHeaderData;
  productsHref: string;
  orderSampleAction?: ProductCardAddToCartAction;
}) {
  const sampleHref = data.orderSampleHref ?? '';
  const samplePrice = data.orderSamplePrice ?? '';
  const cartable = orderSampleAction && data.orderSample ? data.orderSample : undefined;
  const hasSample = cartable != null || sampleHref !== '';

  return (
    <div>
      <div className={clsx('grid gap-2.5', hasSample && '@md:grid-cols-[3fr_2fr]')}>
        <ButtonLink
          className="w-full whitespace-nowrap [&>span]:w-full [&>span]:justify-center"
          href={productsHref}
          shape="pill"
          size="medium"
          variant="primary"
        >
          <span className="inline-flex items-center gap-2">
            Shop {data.shortName ?? data.name} cabinets
            <ArrowDown size={17} strokeWidth={2.25} />
          </span>
        </ButtonLink>
        {cartable && orderSampleAction && (
          <OrderSampleButton
            action={orderSampleAction}
            option={cartable.option}
            price={samplePrice}
            productId={cartable.productId}
          />
        )}
        {!cartable && hasSample && (
          <ButtonLink
            // Same outlined-black treatment as the listing cards (fills black on hover). A container
            // so the price steps aside when the column gets narrow (20 Dec 2026).
            className="w-full whitespace-nowrap !border-[0.5px] border-foreground bg-white text-foreground @container after:!bg-foreground hover:!text-white [&>span]:w-full [&>span]:justify-center"
            href={sampleHref}
            shape="pill"
            size="medium"
            variant="tertiary"
          >
            <span className="inline-flex items-baseline gap-1.5">
              Order sample
              {samplePrice !== '' && (
                <span className="hidden font-normal @[10rem]:inline">${samplePrice}</span>
              )}
            </span>
          </ButtonLink>
        )}
      </div>
      {hasSample && (
        // The price is real, but the code takes the first two off at checkout; say so here so no
        // one thinks they're being charged.
        <p className="mt-2.5 text-xs text-contrast-500">
          First two quarter-door samples free with code{' '}
          <span className="font-semibold">FREESAMPLES</span> at checkout.
        </p>
      )}
    </div>
  );
}

interface Props {
  data: CabinetCollectionHeaderData;
  program?: 'assembled' | 'rta';
  /** Specifications HTML (staff-authored) for the expandable Specification row. */
  specifications?: string;
  /** The same specifications as label/value rows; when given the row renders a table. */
  specRows?: SpecLine[];
  /** Customer-facing "How it's built" points (the row above Specifications). */
  howBuilt?: BuildPoint[];
  /** In-page link to the assembly videos section, when the collection has videos. */
  assemblyVideosHref?: string;
  /** The same collection in the other program ("Switch to RTA"). */
  switchHref?: string;
  /** When given, finish chips become links (multi-finish collections); null clears the finish. */
  finishHrefFor?: (slug: string | null) => string;
  /** Offers that apply to this collection + program (the "Offers" row; hidden when empty). */
  offers?: CollectionOffer[];
  /** Where "Shop products" scrolls to. */
  productsHref?: string;
  /** Adds the collection's sample to the cart from the header (product-card add-to-cart action);
   *  without it the button links to the sample's product page. */
  orderSampleAction?: ProductCardAddToCartAction;
  className?: string;
}

const PROGRAM_LABEL = { assembled: 'Assembled', rta: 'RTA' };

// Metafield prices arrive as plain numbers ("3289.55"); show them with thousands separators.
// Finish chips. Display-only on single-finish collections; on multi-finish ones (Prism) each chip
// is a link that sets ?finish= — the price, photos and product grid follow the selection. The
// selected chip gets the brand-red outline (plus aria-current). One finish is always selected on a
// per-finish collection (the default when the URL names none), so the chips never toggle off.
function Finishes({
  colors = [],
  selected,
  hrefFor,
}: {
  colors?: CabinetSwatch[];
  selected?: string;
  hrefFor?: (slug: string | null) => string;
}) {
  const selectable = hrefFor != null && colors.length > 1;

  // Only multi-finish collections show the chips (as the finish selector); a single finish is
  // already in the collection name and adds nothing here.
  if (!selectable) return null;

  const chipClass =
    'inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs transition-colors';
  const swatch = (c: CabinetSwatch) => {
    // Master-list values come through as '' when unset, so test truthiness, not nullishness. A
    // finish's door photo beats a measured hex (the hex shows behind it while it loads).
    const usePhoto = !c.swatch && Boolean(c.photo);
    const image = c.swatch || (usePhoto ? c.photo : undefined);

    return (
      <span
        className="inline-block size-5 rounded-full border border-contrast-100 bg-center"
        style={{
          backgroundColor: c.hex || undefined,
          backgroundImage: image ? `url(${image})` : undefined,
          // Door photo: sample a solid patch of the left panel rather than the whole door.
          backgroundSize: usePhoto ? '400%' : 'cover',
          backgroundPosition: usePhoto ? '22% 50%' : 'center',
        }}
        title={c.label ?? c.name}
      />
    );
  };

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--button-primary-background,#d90716)]">
        Choose a finish
      </p>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const active = selected != null && c.name === selected;

          if (c.slug == null) {
            return (
              <span className={clsx(chipClass, 'border-contrast-100 text-contrast-500')} key={c.id}>
                {swatch(c)}
                {c.label ?? c.name}
              </span>
            );
          }

          return (
            <Link
              aria-current={active ? 'true' : undefined}
              className={clsx(
                chipClass,
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
                // Selected: a 1px brand-red outline (the resting chips' weight, in red; the old
                // half-pixel read too faint and 2px too heavy), bold text, aria-current.
                active
                  ? 'border-[var(--button-primary-background,#d90716)] font-semibold text-foreground'
                  : 'border-contrast-100 text-contrast-500 hover:border-contrast-300 hover:text-foreground',
              )}
              href={hrefFor(c.slug)}
              key={c.id}
            >
              {swatch(c)}
              {c.label ?? c.name}
              {active && <span className="sr-only"> (selected)</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// The 10×10 "basic kitchen" price, in the kitchen card's facts-strip style (pink hairline, blush
// background): price | 10×10 badge | three fact rows (kitchen, finance, lead time). The fixed-list
// disclaimer sits under the strip.
function PriceCard({ data }: { data: CabinetCollectionHeaderData }) {
  // Phones: 12px rows beside the price (one point down), tighter padding.
  const row =
    'flex items-center gap-2 px-4 py-2.5 text-[13px] font-normal leading-snug max-sm:px-3 max-sm:py-2 max-sm:text-xs';
  const icon = 'shrink-0 text-[var(--button-primary-background,#d90716)]';

  return (
    <div>
      {/* Phones: price on the left, the three fact rows on the right, digits at 0.8x (Arun, 4 Dec 2026). */}
      <div className="grid grid-cols-1 rounded-xl border border-[#fcb6bb] bg-white text-[#404040] @md:grid-cols-[auto_1fr] max-sm:grid-cols-[auto_1fr] max-sm:rounded-lg min-[1100px]:grid-cols-[auto_auto_1fr]">
        {/* Deal price with the was-price beneath it. */}
        <div className="flex items-center px-6 py-4 @md:px-8 @md:pr-10 max-sm:px-3 max-sm:py-3 max-sm:[--amount-scale:0.8]">
          <span className="flex flex-col items-start gap-1.5">
            <span className="font-heading font-bold leading-none text-[var(--button-primary-background,#d90716)]">
              <Amount
                cents={20}
                formatted={`$${withCommas(data.price ?? '')}`}
                symbol={18}
                whole={36}
              />
            </span>
            {data.strikePrice != null && data.strikePrice !== '' && (
              <span className="leading-none text-[#6b6b6b]">
                <Amount
                  cents={12}
                  formatted={`$${withCommas(data.strikePrice)}`}
                  strike
                  symbol={12}
                  whole={18}
                />
              </span>
            )}
          </span>
        </div>
        {/* The 10×10 kitchen drawing on the card's blush background. */}
        <div className="hidden items-center justify-center border-l border-[#fcb6bb] bg-[#fdf8f8] px-6 py-3 min-[1100px]:flex">
          <Image
            alt="10×10 kitchen layout"
            className="h-auto w-[88px]"
            height={96}
            src="/images/cabinets/10x10-kitchen.svg"
            unoptimized
            width={116}
          />
        </div>
        {/* Three fact rows with full-width hairlines between them. */}
        <div className="flex flex-col justify-center divide-y divide-[#fcb6bb] border-t border-[#fcb6bb] @md:border-l @md:border-t-0 max-sm:border-l max-sm:border-t-0">
          <div className={row}>
            <PencilRuler aria-hidden className={icon} size={16} strokeWidth={1.5} />
            <span>{data.name} 10×10 kitchen</span>
          </div>
          {data.emiText != null && data.emiText !== '' && (
            <div className={row}>
              <WalletMinimal aria-hidden className={icon} size={16} strokeWidth={1.5} />
              <span>{data.emiText.replace(/\/month\b/i, '/month')}</span>
            </div>
          )}
          {data.deliveryTime != null && data.deliveryTime !== '' && (
            <div className={row}>
              <Truck aria-hidden className={icon} size={16} strokeWidth={1.5} />
              <span>Ships in {data.deliveryTime}</span>
            </div>
          )}
        </div>
      </div>
      <p className="mt-2 text-[10px] text-contrast-400">
        * Price covers a standard 10x10 layout. A designer will price your actual kitchen, free.
      </p>
    </div>
  );
}

// The name the way the collection cards write it (cabinet-lines cardTitle): on a single-colour
// collection the door style stays black and the finish follows in brand red, whether or not the
// BigCommerce name already carries it or part of it ("Avon Painted White", "Dover", "Derry
// Stratus" all become door style + red finish). Multi-colour collections keep the plain name;
// their chips carry the colours (Arun, 19 Dec 2026).
function CollectionTitle({ name, colors }: { name: string; colors?: CabinetSwatch[] }) {
  const finish = colors?.length === 1 ? (colors[0]?.label ?? colors[0]?.name ?? '').trim() : '';

  if (finish === '') return name;

  return (
    <>
      {shortCollectionName(name, [finish])}{' '}
      <span className="text-[var(--button-primary-background,#d90716)]">{finish}</span>
    </>
  );
}

export function CabinetCollectionHeader({
  data,
  program = 'assembled',
  specifications,
  specRows,
  howBuilt,
  assemblyVideosHref,
  switchHref,
  finishHrefFor,
  offers = [],
  productsHref = '#products',
  orderSampleAction,
  className,
}: Props) {
  const hasPricing = data.price != null && data.price !== '';

  const images = (data.images ?? []).filter((u) => u !== '');
  const other = program === 'rta' ? 'assembled' : 'rta';

  // Only the door style is shown as a chip (Arun, Oct 22 2026): product line and construction stay
  // in the data (listing filter, admin) but not on the collection page.
  const chips = [data.doorStyle].filter((chip): chip is string => Boolean(chip));

  return (
    <div className={clsx('bg-white @container', className)}>
      {/* Phones: half the side padding so the gallery and copy use the screen (Arun, 4 Dec 2026). */}
      <div className="mx-auto max-w-screen-2xl px-6 pb-10 pt-4 @xl:px-9 @4xl:px-14 @4xl:pb-14">
        <div className="grid grid-cols-1 gap-8 @3xl:grid-cols-2 @3xl:items-start @3xl:gap-x-14 @4xl:gap-x-20">
          {/* Left: gallery. Sticky (below the pinned header) once the columns sit side by side, so
              the photos stay in view while the longer right column — specifications, offers —
              scrolls. */}
          <div className="@3xl:self-stretch">
            <div className="@3xl:sticky @3xl:top-28">
              {images.length > 0 ? (
                <Gallery
                  doorImages={data.doorImages}
                  images={images}
                  kitchenImages={data.kitchenImages}
                  name={data.name}
                  photosByFinish={data.photosByFinish}
                  selectedFinish={data.selectedFinish}
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-3xl bg-contrast-100 p-6 text-center text-2xl font-bold tracking-tighter text-foreground/10">
                  {data.name} kitchen
                </div>
              )}
            </div>
          </div>

          {/* Right: the decision column */}
          <div className="flex flex-col gap-5">
            {/* The program tag is identification, not a highlight: a small light-grey label sitting
                on the name's baseline, bottom-right. */}
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="m-0 font-heading text-3xl font-bold leading-tight @xl:text-4xl">
                {data.heading ?? <CollectionTitle colors={data.colors} name={data.name} />}
              </h1>
              <span className="rounded-full bg-contrast-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground">
                {PROGRAM_LABEL[program]}
              </span>
            </div>

            {data.overview != null && data.overview !== '' && (
              // Staff-authored HTML (same trust boundary as the native BC category description).
              <div
                // Overview copy shares the specification body style (see spec-row.tsx).
                className={HEADER_COPY_CLASS}

                dangerouslySetInnerHTML={{ __html: data.overview }}
              />
            )}

            {(chips.length > 0 || Boolean(switchHref)) && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {chips.map((chip) => (
                    <span
                      className="rounded-full bg-[#C0EDF6]/50 px-3.5 py-1.5 text-xs font-medium text-foreground"
                      key={chip}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
                {Boolean(switchHref) && (
                  <Link
                    className={clsx(
                      slideFill,
                      'inline-flex items-center gap-1.5 rounded-full border-[0.5px] border-foreground px-3.5 py-1.5 text-xs font-semibold transition-colors duration-300 after:rounded-full after:bg-foreground hover:text-white',
                    )}
                    href={switchHref ?? '#'}
                  >
                    <Repeat size={13} strokeWidth={2.25} />
                    Switch to {PROGRAM_LABEL[other]}
                  </Link>
                )}
              </div>
            )}

            {data.finishMode === 'in-page' && (data.colors?.length ?? 0) > 1 ? (
              <FinishChips
                finishes={(data.colors ?? []).map((c) => ({
                  name: c.name,
                  label: c.label,
                  family: c.family,
                  slug: c.slug ?? c.name,
                  hex: c.hex,
                  image: c.swatch,
                  href: finishHrefFor?.(c.slug ?? null),
                }))}
              />
            ) : (
              <Finishes
                colors={data.colors}
                hrefFor={finishHrefFor}
                selected={data.selectedFinish}
              />
            )}

            {hasPricing && <PriceCard data={data} />}

            <div className="border-t border-contrast-100">
              <HowBuiltRow assemblyVideosHref={assemblyVideosHref} points={howBuilt} />
              <SpecRow
                specRows={specRows}
                specSheetUrl={data.specSheetUrl}
                specifications={specifications}
              />
              <OffersRow offers={offers} />
              <HelpRow />
            </div>

            <Actions
              data={data}
              orderSampleAction={orderSampleAction}
              productsHref={productsHref}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
