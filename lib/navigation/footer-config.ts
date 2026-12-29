// Footer link columns, per the client's 18 Dec 2026 reference (five columns: Shop, Plan your
// kitchen, Learn & inspire, Company, Support). Developer-edited (like menu-config.ts); Makeswift
// can append links to a column (same title) or add columns via the Site Footer component.
// A link without `href` renders as a red sub-heading inside the column ("Offers", "Industries").
// `href: '#'` = page not built yet. The previous layout is parked in footer-config-legacy.ts.
// Commented out 19 Dec 2026 (Arun), coming back soon: "Download brochure" (waiting on the PDF)
// and "Factory outlet" (that domain currently redirects back here).

import { type Section } from '@/vibes/soul/sections/footer';

export const FOOTER_SECTIONS: Section[] = [
  {
    title: 'Shop',
    links: [
      { label: 'Cabinets', href: '/cabinets' },
      { label: 'Custom Doors', href: '/custom-cut-to-size-cabinet-doors-drawer-fronts' },
      { label: 'Closets', href: '/closets' },
      { label: 'Countertops', href: '/countertops' },
      { label: 'Appliances', href: '/appliances' },
      { label: 'Windows', href: '/windows' },
      { label: 'Doors', href: '/doors' },
      { label: 'Siding', href: '/siding' },
      { label: 'Bath', href: '/bath' },
      { label: 'Cabinet hardware', href: '/cabinet-hardware' },
      { label: 'Sinks & faucets', href: '/sinks-faucets' },
    ],
  },
  {
    title: 'Plan your kitchen',
    links: [
      { label: 'Free design consult', href: '/mykitchen/free-design-consult' },
      { label: 'Kitchen estimator', href: '/mykitchen/price-my-kitchen' },
      { label: 'Order samples', href: '/samples' },
      { label: 'Measuring guide', href: '/resources/measuring-guide' },
      { label: 'Financing', href: '/financing' },
      // { label: 'Download brochure', href: '#' },
      { label: 'Offers' },
      { label: 'Clearance', href: '/clearance-sale' },
      { label: 'Promotions', href: '/promotions' },
    ],
  },
  {
    title: 'Learn & inspire',
    links: [
      { label: 'Best-selling designs', href: '/inspiration/best-sellers' },
      { label: 'Kitchen gallery', href: '/inspiration/gallery' },
      { label: 'Reviews', href: '/reviews' },
      { label: 'Testimonials', href: '/testimonials' },
      { label: 'Blog', href: '/blog' },
      { label: 'How-to videos', href: '/resources/how-to-videos' },
      { label: 'What is a 10×10 kitchen', href: '/resources/ten-by-ten-kitchen' },
      { label: 'Cabinet care', href: '/resources/cabinet-care' },
      { label: 'Cabinet glossary', href: '/help/cabinet-glossary' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about-us' },
      { label: 'Why Express Kitchens', href: '/why-express-kitchens' },
      { label: 'Compare cabinet companies', href: '/compare-cabinet-companies' },
      { label: 'Showrooms', href: '/showrooms' },
      { label: 'Pro', href: '/pro' },
      { label: 'Industries' },
      { label: 'Commercial', href: '/industry/commercial' },
      { label: 'Multifamily', href: '/industry/multifamily' },
      // {
      //   label: 'Factory outlet',
      //   href: 'https://expresskitchensfactoryoutlet.com/',
      //   target: '_blank',
      // },
      { label: 'Wholesale', href: 'https://kunalkitchens.com/', target: '_blank' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Contact', href: '/contact' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Shipping & pickup', href: '/shipping-policy' },
      { label: 'Returns', href: '/returns-policy' },
      { label: 'Warranty', href: '/warranty' },
      { label: 'Price match', href: '/price-match-guarantee' },
      { label: 'Pay online', href: '/pay-online' },
      { label: 'Purchase order', href: '/purchase-order' },
      {
        label: 'Find an installer',
        href: 'https://www.contractors.com/g/contractor-search/?category=Additions+and+Remodels&subcategory=Remodel%20-%20Multiple%20Rooms',
        target: '_blank',
      },
    ],
  },
];

export const FOOTER_CONTACT = {
  // One small line above the number band.
  title: 'Have a question? Call or text us 24/7',
  phone: { label: '860-247-1000', href: 'tel:+18602471000' },
  hoursTitle: 'Working hours',
  // The small note beside the hours title.
  hoursNote: 'Vary by showroom',
  hours: ['Mon – Sat: 9 AM to 6 PM (Eastern)', 'Sunday: Closed'],
  showroomsTitle: 'Find a showroom',
};

export const FOOTER_LEGAL_LINKS = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Accessibility', href: '/accessibility' },
  { label: 'Sitemap', href: '/sitemap' },
];

export const FOOTER_NEWSLETTER = {
  title: 'Subscribe to our newsletter',
  description:
    'Design trends, new collections, showroom events and offers, once a month, in one email.',
  placeholder: 'Your email',
  submitLabel: 'Subscribe',
};

export const FOOTER_BRAND_DESCRIPTION =
  'Affordable kitchen remodeling solutions for residential and commercial clients.';
