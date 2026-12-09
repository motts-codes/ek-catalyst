import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { CustomDoorConfigurator } from '@/vibes/soul/sections/custom-door-configurator';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { Image } from '~/components/image';
import { CUSTOM_DOOR_COLOR_INFO } from '~/lib/custom-doors/colors';
import { SHOWROOMS } from '~/lib/home/home-content';
import { pageMeta } from '~/lib/seo/page-meta';

import { addCustomDoor } from './_actions/add-custom-door';

export const metadata: Metadata = pageMeta('/custom-doors');

const FAQ = [
  {
    q: 'How do I measure?',
    a: 'Measure the door or drawer front you are replacing, width then height, to the nearest 1/16 inch. If you are covering an opening, add the overlay your hinges need.',
  },
  {
    q: 'What is the door made of?',
    a: 'A 3/4-inch slab with a laminate face and matching edge banding on all four sides, the same material as our Euro cabinet doors.',
  },
  {
    q: 'Which bore do I need?',
    a: 'Most frameless cabinets use 35 mm concealed hinges. Pick "Bore for concealed hinges" if you have hinges (the plastic screw inserts are not included; new hinges usually come with them), or "Bore with hinges included" and we supply soft-close hinges to match. Pick "No bore" for drawer fronts or if you will drill on site.',
  },
  {
    q: 'Can I return a custom door?',
    a: 'No. Each one is cut to your measurements, so custom doors and drawer fronts are made to order and cannot be returned. Check the size twice before you add it to the cart.',
  },
];

const WHY_POINTS = [
  {
    title: 'Keep the boxes, change the look',
    body: 'Slab doors in a fresh color turn dated raised-panel cabinets into a modern kitchen without demolition.',
  },
  {
    title: 'Cut to the 1/16 inch',
    body: 'Every door and drawer front is made to the size you enter, so it fits the opening you have.',
  },
  {
    title: 'Hinge-ready when you want it',
    body: 'Order the bore for concealed hinges, or the bore with soft-close hinges included, and hang them straight away.',
  },
];

// The custom door configurator (option 2 of the 9 Dec 2026 brief): the price is computed in code
// from EK's Amazon rate table and the line goes in the cart as a BigCommerce custom item.
export default async function CustomDoors({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs breadcrumbs={[{ label: 'Custom doors', href: '/custom-doors' }]} />
      <PageHero
        chipStyle="checks"
        chips={['Any size to 1/16 inch', '12 colors', 'Hinge boring available', 'Made in the USA']}
        description="Replace a damaged door, refresh a tired kitchen or finish a built-in. Pick a color, enter the exact size, choose the hinge bore and add it to your cart. We cut it to order."
        image={{
          src: '/images/custom-doors/hero-slab-kitchen.webp',
          alt: 'A white kitchen with flat slab cabinet doors, black bar pulls and a wood floor',
        }}
        imageStyle="soft"
        kicker="Custom doors"
        kickerIsHeading
        title="Slab doors and drawer fronts, cut to your size"
      />
      <HomeSection className="bg-[#fdf3f5]">
        <CustomDoorConfigurator
          action={addCustomDoor}
          colors={CUSTOM_DOOR_COLOR_INFO}
          doorImage={{
            src: '/images/custom-doors/oak-slab-door.webp',
            alt: 'A flat slab cabinet door in light oak',
          }}
        />
      </HomeSection>
      <HomeSection
        description="If the boxes are sound, new doors and drawer fronts are the quickest way to a new kitchen. Measure each one, order the set, and swap them over in an afternoon."
        kicker="Why replace the doors"
        title="Same cabinets, new kitchen"
      >
        <div className="grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-14">
          <Image
            alt="The same kitchen before, with honey oak raised-panel doors, and after, with white slab doors and black pulls"
            className="h-auto w-full rounded-3xl"
            height={1400}
            sizes="(min-width: 64rem) 50vw, 100vw"
            src="/images/custom-doors/before-after.webp"
            width={1400}
          />
          <ul className="space-y-5">
            {WHY_POINTS.map((point) => (
              <li className="flex gap-4" key={point.title}>
                <span className="mt-1 size-2.5 shrink-0 rounded-full bg-[var(--button-primary-background,#d90716)]" />
                <span>
                  <span className="block font-heading text-lg font-bold">{point.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-contrast-500">
                    {point.body}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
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
