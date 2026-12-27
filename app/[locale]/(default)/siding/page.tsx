import { Metadata } from 'next';
import { getFormatter, setRequestLocale } from 'next-intl/server';

import { type Field } from '@/vibes/soul/form/dynamic-form/schema';
import { CardsRow, type RowCard } from '@/vibes/soul/sections/cards-row';
import { CategoryHero, CategoryPoints } from '@/vibes/soul/sections/category-hero';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { MinimalTable } from '@/vibes/soul/sections/delivery-ladder';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { LeadFormCard } from '@/vibes/soul/sections/lead-form-card';
import { FinePrint, StepsRow } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import {
  type GridColor,
  type GridGroup,
  SidingColorGrid,
} from '@/vibes/soul/sections/siding-color-grid';
import { CODE_PAGE_HERO_IMAGES } from '~/lib/category/category-content';
import { ZIP_MESSAGE, ZIP_PATTERN } from '~/lib/forms/fields';
import { submitSidingQuoteLead } from '~/lib/forms/submit-lead';
import { OUTLET_HREF } from '~/lib/pages/building-materials-content';
import { codePageMeta } from '~/lib/seo/social';
import {
  COLOR_TIERS,
  HOW_MUCH_FORMULA,
  HOW_MUCH_STEPS,
  LEAD_LABELS,
  QUOTE_LINE_OPTIONS,
  quoteHref,
  SIDING_COLORS,
  SIDING_FINE_PRINT,
  SIDING_LINES,
  SIDING_PHONE,
  STOCK_PRODUCT,
  STONE_COLORS,
  STONE_NOTE,
  STONE_STYLES,
} from '~/lib/siding/siding-content';
import { getStockSidingPrice } from '~/lib/siding/stock-price';

export const metadata: Metadata = codePageMeta('/siding', {
  title: 'Vinyl Siding: Clapboard, Dutch Lap, Board & Batten, Shake',
  description:
    'Get a vinyl siding quote for clapboard, Dutch lap, board and batten or shake siding in 6 colors. Send us the size of your house and we price it by the square.',
});

const IMAGE = (file: string, alt: string) => ({ src: `/images/pages/siding/${file}.webp`, alt });

function fields(line: string | undefined, color: string | undefined): Array<Field | Field[]> {
  return [
    [
      { type: 'text', name: 'name', label: 'Your name', required: true },
      { type: 'email', name: 'email', label: 'Email', required: true },
    ],
    [
      { type: 'tel', name: 'phone', label: 'Phone', required: true },
      {
        type: 'text',
        name: 'zip',
        label: 'ZIP code',
        pattern: ZIP_PATTERN,
        patternMessage: ZIP_MESSAGE,
        required: true,
      },
    ],
    [
      {
        type: 'select',
        name: 'line',
        label: 'Siding line or stone style',
        options: QUOTE_LINE_OPTIONS,
        required: true,
        defaultValue: line,
      },
      { type: 'text', name: 'color', label: 'Color', defaultValue: color },
    ],
    {
      type: 'text',
      name: 'squares',
      label: 'Approximate squares, or the house size',
      // Free text ("20 squares", "2,000 sq ft"), but it has to carry a number.
      pattern: String.raw`^[^-]*\d[^-]*$`,
      patternMessage: 'Please include a number, like 20 squares or 2,000 sq ft',
    },
    { type: 'textarea', name: 'notes', label: 'Timing, trim, anything else' },
  ];
}

// The flyer grid, with every cell linking to the pre-filled quote form.
function colorGroups(): GridGroup[] {
  const toColor = (color: (typeof SIDING_COLORS)[number]): GridColor => ({
    name: color.name,
    hex: color.hex,
    cells: color.cells.map((cell, index) => {
      const line = SIDING_LINES[index];

      if (cell == null || line == null) return null;

      return {
        lead: LEAD_LABELS[cell.lead],
        onWall: cell.onWall,
        href: quoteHref(line.name, color.name),
        label: `Request a quote for ${color.name} ${line.name}`,
      };
    }),
  });

  return COLOR_TIERS.map(({ tier, label }) => ({
    label,
    colors: SIDING_COLORS.filter((color) => color.tier === tier).map(toColor),
  }));
}

export default async function Siding({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ line?: string; color?: string }>;
}) {
  const { locale } = await params;
  const { line, color } = await searchParams;

  setRequestLocale(locale);

  const format = await getFormatter();
  const live = await getStockSidingPrice(STOCK_PRODUCT.entityId);
  const price = format.number(live?.value ?? STOCK_PRODUCT.price, {
    style: 'currency',
    currency: live?.currencyCode ?? 'USD',
  });
  const productPath = live?.path ?? STOCK_PRODUCT.path;

  const chosenLine = QUOTE_LINE_OPTIONS.some((o) => o.value === line) ? line : undefined;
  const chosenColor = color?.trim() ? color.trim().slice(0, 60) : undefined;
  const linked = [chosenLine && 'line', chosenColor && 'color'].filter(
    (name): name is string => typeof name === 'string',
  );

  const stockCards: RowCard[] = STOCK_PRODUCT.colors.map((item) => ({
    title: item.name,
    meta: `SKU ${item.sku}`,
    description: `${STOCK_PRODUCT.coverage}. ${STOCK_PRODUCT.packaging}.`,
    price: `${price} / ${STOCK_PRODUCT.unit}`,
    ctaLabel: `Shop ${item.name}`,
    primary: true,
    href: `${productPath}?${STOCK_PRODUCT.colorOptionId}=${item.valueId}`,
    image: IMAGE(item.image, `${STOCK_PRODUCT.name} in ${item.name}, close up`),
    badge: 'In stock',
  }));

  const stoneCards: RowCard[] = STONE_STYLES.map((style) => ({
    title: style.name,
    meta: style.sizes,
    description: `${LEAD_LABELS[style.lead]} lead time${style.specialOrder ? ', special-order style' : ''}. ${style.colors.length === STONE_COLORS.length ? 'All five colors.' : 'Four colors, not Winter Valley.'}`,
    ctaLabel: 'Request a quote',
    href: quoteHref(style.name),
    image: IMAGE(style.image, `${style.name} Evolve stone veneer, close up`),
  }));

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Building materials', href: '/building-materials' },
          { label: 'Siding', href: '/siding' },
        ]}
      />
      {/* Page name in the eyebrow as the h1, the headline a promise (the Interior Doors format). */}
      <CategoryHero
        description='Double 4" vinyl lap siding in stock in Snow White, Dover Gray and Sage, $99.99 per square, ready to pick up in Bristol within 48 hours. Six more lines in 26 colors and Evolve stone veneer to order.'
        eyebrow="Vinyl Siding, Quoted by the Square"
        eyebrowIsHeading
        image={CODE_PAGE_HERO_IMAGES.siding}
        imageLabel="Clapboard siding on a house, close"
        title="Siding you can pick up this week"
      />
      <CategoryPoints
        points={[
          { icon: 'stock', label: 'Concord D4 in stock in Bristol' },
          { icon: 'price', label: `${price} per square` },
          { icon: 'clock', label: 'Pick up within 48 hours' },
          { icon: 'tag', label: 'Special order quoted by email' },
        ]}
      />
      <CardsRow
        cards={stockCards}
        description={`${STOCK_PRODUCT.pickup}. Double 4" lap, .042" thick, light roughsawn texture. Sold by the square (100 sq ft).`}
        id="in-stock"
        imagePriority
        kicker="In stock now"
        title="Concord D4 lap siding, pick up this week"
      />
      <SidingColorGrid
        description="Every line and color we can order, with the usual lead time. Tap a cell and we'll quote it; the eye marks colors you can see on the wall in Bristol."
        groups={colorGroups()}
        id="special-order"
        kicker="Special order"
        legend={`${LEAD_LABELS['2-4']} and ${LEAD_LABELS['4-6']} are typical lead times in weeks. Ask: we confirm availability on your quote. No price online; special-order siding is not returnable.`}
        lines={SIDING_LINES.map((item) => ({
          name: item.name,
          detail: `${item.profile} · ${item.thickness}`,
        }))}
        title="Six lines, 26 colors, to order"
      />
      <HomeSection compact kicker="The lines" tint title="Profile, thickness and texture">
        <MinimalTable
          columns={['Line', 'Profile', 'Thickness', 'Texture']}
          fit
          highlight="white"
          narrow={false}
          rows={SIDING_LINES.map((item) => [
            item.name,
            item.profile,
            item.thickness,
            item.texture || '—',
          ])}
        />
      </HomeSection>
      {/* The flyer's order: the heading and the five colors first, then the styles. The cards
          sit in a section with no top padding so the two read as one block. */}
      <HomeSection
        compact
        description={STONE_NOTE}
        id="stone"
        kicker="Evolve stone veneer"
        title="Stone for the foundation line, the porch, the chimney"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-contrast-500">
          Available in five colors
        </p>
        <ul aria-label="Stone veneer colors" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
          {STONE_COLORS.map((item) => (
            <li className="inline-flex items-center gap-2.5 font-medium" key={item.name}>
              <span
                aria-hidden
                className="inline-block size-6 rounded-full border border-black/10"
                style={{ backgroundColor: item.hex }}
              />
              {item.name}
            </li>
          ))}
        </ul>
      </HomeSection>
      <CardsRow cards={stoneCards} className="[&>div]:pt-0" columns={5} />
      <StepsRow
        kicker="How much do you need"
        layout="timeline"
        note={HOW_MUCH_FORMULA}
        steps={HOW_MUCH_STEPS}
        tint
        title="Four steps to the number of squares"
      />
      {/* Keyed on the chosen line and color: a grid cell is a soft navigation on this same page,
          and the form only reads its defaults on mount, so a new query has to remount it. */}
      <LeadFormCard
        action={submitSidingQuoteLead}
        description="Tell us the line, the color and roughly how much, and we'll email a quote. Bring your measurements to Bristol and we'll check the math with you."
        fields={fields(chosenLine, chosenColor)}
        id="quote"
        image={CODE_PAGE_HERO_IMAGES.siding}
        imageSplit="40/60"
        key={`${chosenLine ?? ''}|${chosenColor ?? ''}`}
        kicker="Request a quote"
        linkedDefaults={linked.length > 0 ? linked : undefined}
        points={['Emailed quote, no obligation', 'Special order in 2 to 6 weeks']}
        submitLabel="Request my quote"
        title="Special-order siding and stone veneer"
      />
      <ClosingBand
        description="See the colors on the wall, bring your measurements, and we'll check the math and quote it while you're there."
        kicker="Rather talk it through?"
        phone={null}
        primary={{ label: SIDING_PHONE.label, href: SIDING_PHONE.href }}
        secondary={{ label: 'Get directions', href: OUTLET_HREF }}
        title="Visit our factory outlet"
      />
      <FinePrint variant="plain">{SIDING_FINE_PRINT}</FinePrint>
    </>
  );
}
