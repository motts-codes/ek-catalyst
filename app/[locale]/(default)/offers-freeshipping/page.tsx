import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { CabinetFaq } from '@/vibes/soul/sections/cabinet-faq';
import { CardsRow } from '@/vibes/soul/sections/cards-row';
import { CategoryPoints } from '@/vibes/soul/sections/category-hero';
import { PageHero, Prose } from '@/vibes/soul/sections/page-kit';
import { PageBreadcrumbs } from '@/vibes/soul/sections/page-kit/page-breadcrumbs';
import { pageMeta } from '~/lib/seo/page-meta';

export const metadata: Metadata = pageMeta('/offers-freeshipping');

// Offer page for the free-shipping promotion. Linked from the "Offers" row on every cabinet
// collection page via the offers registry in /cabinet-admin.
export default async function FreeShippingOffer({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <>
      <PageBreadcrumbs
        breadcrumbs={[
          { label: 'Offers', href: '/promotions' },
          { label: 'Free shipping', href: '/offers-freeshipping' },
        ]}
      />
      <PageHero
        actions={[
          { label: 'Shop assembled', href: '/cabinets/assembled-cabinets', primary: true },
          { label: 'Shop RTA', href: '/cabinets/rta-cabinets', style: 'outline' },
        ]}
        description="Cabinets are heavy, and shipping them is not cheap. On any cabinet order above $2,500 we cover it: assembled or ready-to-assemble, every collection, delivered to your door. The discount applies itself at checkout once your cart passes the threshold."
        image={{
          src: '/images/pages/offers/ek-truck-liftgate.webp',
          alt: 'A delivery driver wheeling a pallet of wrapped cabinets down the liftgate of an Express Kitchens truck',
        }}
        imageLabel="An Express Kitchens truck, cabinets coming off the liftgate"
        imageStyle="plain"
        kicker="Current offer"
        title="Free shipping above $2,500."
      />
      <CategoryPoints
        fine="Applied automatically at checkout. Cabinet orders only; details below."
        points={[
          { icon: 'stock', label: 'Every collection' },
          { icon: 'zap', label: 'Assembled or RTA' },
          { icon: 'returns', label: 'Ground-floor delivery' },
          { icon: 'price', label: 'No code needed' },
        ]}
      />
      <CardsRow
        cards={[
          {
            title: 'Build your order',
            description:
              'Add your cabinets, trim and accessories. The threshold is the cabinet subtotal before tax, so a 10×10 kitchen clears it on every collection.',
            image: {
              src: '/images/home/ways/estimator.webp',
              alt: 'A couple at their kitchen island, building an order on a phone',
            },
            imageLabel: 'Step 1',
          },
          {
            title: 'Shipping drops to $0',
            description:
              'Once the subtotal passes $2,500 the delivery line in your cart shows free. No code, nothing to remember.',
            image: {
              src: '/images/pages/shipping/free-shipping-truck-wide.jpg',
              alt: 'An Express Kitchens truck outside the showroom at dusk',
            },
            imageLabel: 'Step 2',
          },
          {
            title: 'We call to book',
            description:
              'Before delivery we call to agree a day, and again the night before. See our shipping page for how ground-floor delivery works.',
            image: {
              src: '/images/pages/shipping/delivery-day-phone-2.jpg',
              alt: 'A phone showing a kitchen delivery notification: your kitchen is arriving today',
            },
            imageLabel: 'Step 3',
          },
        ]}
        className="bg-[#fdf3f5]"
        imageStyle="plain"
        kicker="How it works"
        title="Nothing to enter, nothing to claim"
      />
      <div id="terms" />
      <Prose
        actions={[{ label: 'Shipping, delivery and pickup', href: '/shipping-policy' }]}
        body={[
          'Free shipping applies to cabinet orders with a subtotal of $2,500 or more before tax, shipped to one address in the continental United States. Assembled and ready-to-assemble cabinets from every collection qualify, including trim, panels and cabinet accessories on the same order.',
          'Countertops, appliances, windows, doors and samples-only orders are excluded; their delivery is priced separately. Showroom pickup orders are unaffected, since there is nothing to ship.',
          "Delivery is to the ground floor. Getting items to another floor, assembly and installation aren't included.",
          'If part of an order is returned and the remaining subtotal falls below $2,500, the standard shipping charge may be deducted from the refund. Express Kitchens may change or end the offer at any time; orders already placed are honored.',
        ]}
        kicker="The terms, in plain words"
        tint
        title="What the offer covers"
      />
      <CabinetFaq
        data={{
          headline: 'Questions about free shipping',
          items: [
            {
              q: 'Does the $2,500 include tax or accessories?',
              a: 'It is the cabinet subtotal before tax. Trim, panels and cabinet accessories on the same order count toward it.',
            },
            {
              q: 'Does it apply to countertops or appliances?',
              a: 'No. Countertops are quoted to your kitchen and appliances ship on their own terms, so both are priced separately.',
            },
            {
              q: 'Is delivery inside the house?',
              a: "Delivery is to the ground floor, at your driveway or the building entrance. Getting items to another floor isn't included, so have a helper ready for the heavier boxes.",
            },
          ],
        }}
      />
    </>
  );
}
