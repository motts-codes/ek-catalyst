import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { type Field } from '@/vibes/soul/form/dynamic-form/schema';
import { CabinetFaq } from '@/vibes/soul/sections/cabinet-faq';
import { ClearanceSets } from '@/vibes/soul/sections/clearance-sets';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { HomeSection } from '@/vibes/soul/sections/home-section';
import { LeadFormCard } from '@/vibes/soul/sections/lead-form-card';
import { Actions, PageHero, RedBox } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { submitClearanceLead } from '~/lib/forms/submit-lead';
import { SHOWROOMS } from '~/lib/home/home-content';
import {
  CLEARANCE_DISCLAIMER,
  CLEARANCE_PHONE,
  CLEARANCE_PHONE_HREF,
  CLEARANCE_SETS,
} from '~/lib/pages/clearance-sale';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/clearance-sale');

// The form's "Which set?" options: one per set, keyed by position so the link from a row
// ("Ask about this set") can pre-select it.
const SET_OPTIONS = CLEARANCE_SETS.map((set, i) => ({ label: set.title, value: String(i + 1) }));

const askHref = (i: number) => `/clearance-sale?set=${i + 1}#ask`;

function fields(chosenSet: string | undefined): Array<Field | Field[]> {
  return [
    {
      type: 'select',
      name: 'set',
      label: 'Which set are you asking about?',
      options: SET_OPTIONS,
      required: true,
      defaultValue: chosenSet,
    },
    [
      { type: 'text', name: 'firstName', label: 'First name', required: true },
      { type: 'text', name: 'lastName', label: 'Last name', required: true },
    ],
    [
      { type: 'email', name: 'email', label: 'Email', required: true },
      { type: 'tel', name: 'phone', label: 'Phone', required: true },
    ],
    { type: 'textarea', name: 'message', label: 'Anything else we should know?' },
  ];
}

export default async function Clearance({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ set?: string }>;
}) {
  const { locale } = await params;
  const { set } = await searchParams;

  setRequestLocale(locale);

  const chosenSet = SET_OPTIONS.some((o) => o.value === set) ? set : undefined;

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Cabinets', href: '/cabinets' },
          { label: 'Clearance sale', href: '/clearance-sale' },
        ]}
      />
      <PageHero
        actions={[
          { label: `Call ${CLEARANCE_PHONE}`, href: CLEARANCE_PHONE_HREF, primary: true },
          { label: 'Ask about a set', href: '#ask', style: 'outline' },
        ]}
        description={`Floor-model and overstock kitchen and bath sets at deeply discounted prices. Limited stock, sold as is, no returns or refunds. Call ${CLEARANCE_PHONE} to confirm a set is still available before you come in.`}
        image={{
          src: '/images/pages/clearance/09-warm-maple-b.webp',
          alt: 'A warm maple kitchen cabinet set on the clearance floor',
        }}
        kicker="Clearance Sale"
        kickerIsHeading
        title="Floor-model and overstock sets, up to 70% off"
      />
      <HomeSection compact>
        <RedBox
          kicker="Limited stock"
          title="Save up to 70% off display kitchens, vanities and cabinet sets"
        >
          <p className="max-w-2xl text-sm leading-relaxed text-white/90 @xl:text-base">
            While supplies last. Every set here is one of a kind, so once it sells it is gone. Call
            first to check it is still on the floor, then come and see it at the Bristol factory
            outlet.
          </p>
          <Actions
            actions={[
              { label: `Call ${CLEARANCE_PHONE}`, href: CLEARANCE_PHONE_HREF, primary: true },
              {
                label: 'Visit the factory outlet',
                href: 'https://expresskitchensfactoryoutlet.com/',
              },
            ]}
            className="mt-6"
            onRed
          />
        </RedBox>
      </HomeSection>
      <ClearanceSets
        description={`${CLEARANCE_SETS.length} sets, each one of a kind. Prices are for the cabinets shown unless the listing says otherwise.`}
        disclaimer={CLEARANCE_DISCLAIMER}
        id="sets"
        kicker="What's on the floor"
        phone={CLEARANCE_PHONE}
        phoneHref={CLEARANCE_PHONE_HREF}
        sets={CLEARANCE_SETS.map((s, i) => ({ ...s, askHref: askHref(i) }))}
        title="Sets available now"
      />
      {/* Keyed on the chosen set: "Ask about this set" is a soft navigation on this same page, and
          the form only reads its defaults on mount, so a new ?set= has to remount it. */}
      <LeadFormCard
        action={submitClearanceLead}
        description="Tell us which set caught your eye and we'll call you back within 24 hours to confirm it is still available and agree the final price."
        fields={fields(chosenSet)}
        id="ask"
        image={{
          src: '/images/pages/clearance/26-mocha-shaker-7ft.webp',
          alt: 'A 7-foot mocha shaker cabinet set on the clearance floor',
        }}
        key={chosenSet ?? 'none'}
        kicker="Ask about a set"
        linkedDefaults={chosenSet ? ['set'] : undefined}
        points={['One call back, no sales follow-up', 'Sold as is, so ask us anything first']}
        submitLabel="Send"
        title="Check a set is still available"
      />
      <CabinetFaq
        data={{
          headline: 'Questions about clearance',
          items: [
            {
              q: 'Can I buy a clearance set online?',
              a: `No. Each set is one of a kind and sold in person, so call ${CLEARANCE_PHONE} or send the form above to check it is still available and agree the price.`,
            },
            {
              q: 'Do the prices include countertops or appliances?',
              a: 'Appliances are never included. Countertops are included only where the listing says so, such as the double-tone kitchen.',
            },
            {
              q: 'Do you deliver clearance sets?',
              a: 'Clearance sets are collected from the factory outlet. Ask when you call if delivery is possible for your set.',
            },
            {
              q: 'Is there a warranty?',
              a: 'Clearance sets are sold as is, with no returns or refunds.',
            },
          ],
        }}
      />
      <ClosingBand
        phone={null}
        primary={{ label: `Call ${CLEARANCE_PHONE}`, href: CLEARANCE_PHONE_HREF }}
        showrooms={SHOWROOMS}
        tint
        title="Seen a set you like?"
      />
    </>
  );
}
