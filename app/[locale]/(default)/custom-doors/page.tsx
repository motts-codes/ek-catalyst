import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { StarCheck } from '@/vibes/soul/primitives/icons/star-check';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { CustomDoorConfigurator } from '@/vibes/soul/sections/custom-door-configurator';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { ProductGallery } from '@/vibes/soul/sections/product-detail/product-gallery';
import { CUSTOM_DOOR_COLOR_INFO } from '~/lib/custom-doors/colors';
import { CUSTOM_DOOR_BASE_CENTS, formatDollars } from '~/lib/custom-doors/pricing';
import { SHOWROOMS } from '~/lib/home/home-content';
import { pageMeta } from '~/lib/seo/page-meta';

import { addCustomDoor } from './_actions/add-custom-door';

export const metadata: Metadata = pageMeta('/custom-doors');

const GALLERY = '/images/custom-doors';

// EK's listing images, kitchen photos first, the how-it-works graphics after.
const IMAGES = [
  {
    src: `${GALLERY}/gallery-6-slab-kitchen-island.webp`,
    alt: 'A white kitchen with flat slab doors, black bar pulls and a wood island top',
  },
  {
    src: `${GALLERY}/gallery-2-white-slab-kitchen.webp`,
    alt: 'White slab base cabinets under a marble countertop with a black faucet, made in the USA',
  },
  { src: `${GALLERY}/gallery-7-oak-slab-door.webp`, alt: 'A flat slab cabinet door in light oak' },
  {
    src: `${GALLERY}/gallery-1-custom-size-white.webp`,
    alt: 'A custom-size flat slab door in white',
  },
  {
    src: `${GALLERY}/gallery-4-hinge-boring-option.webp`,
    alt: 'Hinge boring option: precision-drilled 35 mm cups for concealed hinges, or no boring for a blank slab',
  },
  {
    src: `${GALLERY}/gallery-3-bore-concealed-hinges.webp`,
    alt: 'Bore for concealed hinges: the plastic screw inserts are not included; email info@expresskitchens.com for help choosing hinges',
  },
  {
    src: `${GALLERY}/gallery-5-before-after.webp`,
    alt: 'The same kitchen before, with honey oak raised-panel doors, and after, with white slab doors',
  },
];

const PROMISES = [
  'Any size to 1/16 inch',
  '12 colors',
  'Hinge boring available',
  'Made in the USA',
];

const SPECS: Array<[string, string]> = [
  ['Sizes', '6" to 36" wide, 4" to 82" tall, in 1/16" steps'],
  ['Styles', 'Flat slab door or flat slab drawer front'],
  ['Material', '3/4" slab, laminate face, matching edge banding on all four sides'],
  ['Hinge bore', 'None, 35 mm cups for concealed hinges, or cups with soft-close hinges included'],
  ['Returns', 'Made to your measurements, so not returnable'],
];

const FAQ = [
  {
    q: 'How do I measure?',
    a: 'Measure the door or drawer front you are replacing, width then height, to the nearest 1/16 inch. If you are covering an opening, add the overlay your hinges need.',
  },
  {
    q: 'Which bore do I need?',
    a: 'Most frameless cabinets use 35 mm concealed hinges. Pick "Bore for concealed hinges" if you have hinges (the plastic screw inserts are not included; new hinges usually come with them), or "Bore with hinges included" and we supply soft-close hinges to match. Pick "No bore" for drawer fronts or if you will drill on site.',
  },
  {
    q: 'Can I replace just the doors?',
    a: 'Yes. If the boxes are sound, new slab doors and drawer fronts in a fresh color turn dated cabinets into a modern kitchen without demolition. Measure each one and order the set.',
  },
  {
    q: 'Can I return a custom door?',
    a: 'No. Each one is cut to your measurements, so custom doors and drawer fronts are made to order and cannot be returned. Check the size twice before you add it to the cart.',
  },
];

// The custom door configurator (option 2 of the 9 Dec 2026 brief): the price is computed in code
// from EK's Amazon rate table and the line goes in the cart as a BigCommerce custom item. Laid out
// like a product page: gallery left, the pitch right, the configurator below.
export default async function CustomDoors({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs breadcrumbs={[{ label: 'Custom doors', href: '/custom-doors' }]} />
      <section className="@container">
        <div className="mx-auto max-w-screen-2xl px-4 pb-10 pt-2 @xl:px-6 @4xl:px-8 @4xl:pb-14">
          <div className="grid grid-cols-1 gap-x-8 gap-y-8 @2xl:grid-cols-[minmax(0,8fr)_minmax(0,17fr)] @5xl:gap-x-12">
            <div className="group/product-gallery">
              <ProductGallery aspectRatio="1:1" fit="contain" images={IMAGES} />
            </div>
            <div className="@2xl:border-l @2xl:border-contrast-100 @2xl:pl-8 @5xl:pl-12">
              <h1 className="ek-eyebrow-heading mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--button-primary-background,#d90716)]">
                Custom doors
              </h1>
              <p className="font-heading text-3xl font-bold leading-tight @xl:text-4xl">
                Slab doors and drawer fronts, cut to your size
              </p>
              <p className="mt-3 font-heading text-2xl font-bold">
                From {formatDollars(CUSTOM_DOOR_BASE_CENTS)}{' '}
                <span className="text-base font-normal text-contrast-500">
                  each, priced by size
                </span>
              </p>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-contrast-500 @xl:text-base">
                Replace a damaged door, refresh a tired kitchen or finish a built-in. Pick a color,
                enter the exact size, choose the hinge bore and add it to your cart. We cut it to
                order and ship it to you.
              </p>
              <ul className="mt-5 grid w-fit max-w-full gap-x-10 gap-y-2.5 @lg:grid-cols-[max-content_max-content]">
                {PROMISES.map((chip) => (
                  <li className="inline-flex items-center gap-2 text-sm font-medium" key={chip}>
                    <StarCheck
                      aria-hidden
                      className="shrink-0 text-[var(--button-primary-background,#d90716)]"
                      size={18}
                    />
                    {chip}
                  </li>
                ))}
              </ul>
              <dl className="mt-7 divide-y divide-contrast-100 border-y border-contrast-100 text-sm">
                {SPECS.map(([label, value]) => (
                  <div className="grid grid-cols-[7rem_1fr] gap-4 py-2.5" key={label}>
                    <dt className="font-semibold">{label}</dt>
                    <dd className="text-contrast-500">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-sm text-contrast-500">
                Build yours below. Not sure what to order? Email a photo of your door or hinge to{' '}
                <a
                  className="font-medium text-foreground underline underline-offset-2"
                  href="mailto:info@expresskitchens.com"
                >
                  info@expresskitchens.com
                </a>{' '}
                and we'll confirm the size and bore before it goes into production.
              </p>
            </div>
          </div>
        </div>
      </section>
      <HomeSection
        className="bg-[#fdf3f5]"
        description="Four choices and the price updates as you go."
        id="configure"
        kicker="Build your door"
        title="Configure and add to cart"
      >
        <CustomDoorConfigurator
          action={addCustomDoor}
          colors={CUSTOM_DOOR_COLOR_INFO}
          doorImage={{
            src: `${GALLERY}/oak-slab-door.webp`,
            alt: 'A flat slab cabinet door in light oak',
          }}
        />
      </HomeSection>
      <HomeSection kicker="Good to know" title="Questions about custom doors">
        <dl className="grid gap-8 @2xl:grid-cols-2">
          {FAQ.map((item) => (
            <div key={item.q}>
              <dt className="font-heading text-lg font-bold">{item.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-contrast-500">{item.a}</dd>
            </div>
          ))}
        </dl>
      </HomeSection>
      <ClosingBand
        description="Send a photo of your door or hinge to info@expresskitchens.com and we'll confirm the size and bore before it goes into production."
        primary={{ label: 'Email us', href: 'mailto:info@expresskitchens.com' }}
        showrooms={SHOWROOMS}
        title="Not sure what to order?"
      />
    </>
  );
}
