import type { Metadata } from 'next';

import { canonicalPath, socialMeta } from './social';

/**
 * The SEO team's title and description for every code-defined page, keyed by URL path. Source:
 * the "Meta tags for new pages" tab of EK's "Final version - Meta tags" sheet (28 Nov 2026).
 *
 * Titles are used verbatim (`title.absolute`), so the layout's " - Express Kitchens" template is
 * not appended: the team decided per page whether the brand belongs in the title. Keep the copy
 * in step with the sheet; the sheet is the record of what the SEO team signed off.
 */
export const PAGE_META = {
  '/': {
    title: 'Best Kitchen Cabinets Remodelling & Bathroom Vanities | Express Kitchens',
    description:
      'Upgrade your home with best kitchen remodeling, premium kitchen cabinets, & stylish bathroom vanities. Smart designs, quality craftsmanship, and affordable solutions.',
  },

  // Education & resources
  '/help/cabinet-glossary': {
    title: 'Kitchen Cabinet Glossary: Parts, Finishes & Hardware Terms',
    description:
      'Understand kitchen cabinet terms covering construction, materials, door styles, finishes, layouts and hardware before planning your kitchen.',
  },
  // Building materials hub: Arun's brief (29 Nov 2026), not yet on the SEO team's sheet.
  '/building-materials': {
    title: 'Windows, Siding and Doors | Express Kitchens',
    description:
      'Replacement windows, siding and interior doors, in stock in Bristol. Double hung windows $179.99 in almost any size, ready in 2 days.',
  },
  // Brand index (the old site's /brands grid), rebuilt 3 Dec 2026; not on the SEO team's sheet yet.
  '/brands': {
    title: 'Shop by Brand | Express Kitchens',
    description:
      'Every brand we stock in one place: GE, Whirlpool, Samsung, Frigidaire, Bosch, Richelieu, Amerock, Rev-A-Shelf and more. Pick a brand to see all of its products.',
  },
  '/mykitchen': {
    title: 'Shop Kitchen Cabinets, Countertops & Appliances',
    description:
      'Shop cabinets, countertops, appliances, sinks and faucets from one supplier. Estimate your kitchen costs or work with a designer for free.',
  },
  '/mykitchen/free-design-consult': {
    title: 'Free Kitchen Design Consultation & Itemized Cabinet Quote',
    description:
      'Work with a kitchen designer for free. Get a personalized cabinet layout, explore finishes and receive an itemized quote with no obligation.',
  },
  '/mykitchen/price-my-kitchen': {
    title: 'Kitchen Cabinet Cost Calculator: Compare 10x10 Prices',
    description:
      'Compare kitchen cabinet prices across collections using a standard 10x10 layout. Estimate your cabinet budget in four simple steps.',
  },
  '/mykitchen/visualize-my-kitchen': {
    title: 'Kitchen Cabinet Visualizer | Coming Soon',
    description:
      'Preview our upcoming kitchen visualizer, designed to help you explore cabinet styles, colors and finishes before making your purchase.',
  },
  '/mykitchen/what-are-assembled-cabinets': {
    title: 'What Are Assembled Kitchen Cabinets? Costs & Benefits',
    description:
      'Learn how factory-assembled cabinets are built, what they cost and how they reduce installation time. Compare assembled cabinets with RTA options.',
  },
  '/mykitchen/what-are-rta-cabinets': {
    title: 'What Are RTA Kitchen Cabinets? Assembly, Cost & Benefits',
    description:
      "Find out what's included with ready-to-assemble cabinets, how assembly works, what they cost and whether they're right for your kitchen remodel.",
  },
  '/resources': {
    title: 'Kitchen Cabinet Buying, Measuring & Installation Guides',
    description:
      'Find cabinet buying advice, kitchen measuring instructions, assembly videos, pricing guides and maintenance tips for every stage of your remodel.',
  },
  '/resources/cabinet-care': {
    title: 'Kitchen Cabinet Care: Cleaning, Maintenance & Adjustments',
    description:
      'Learn how to clean painted and wood cabinets, protect finishes, adjust hinges and maintain doors and drawers for years of everyday use.',
  },
  '/resources/how-to-videos': {
    title: 'Cabinet Assembly & Installation: Step-by-Step Videos',
    description:
      'Watch step-by-step videos for assembling kitchen cabinets, corner units and closet systems, adjusting hardware and installing roll-out trays.',
  },
  '/resources/measuring-guide': {
    title: 'How to Measure Your Kitchen for Cabinets in 6 Steps',
    description:
      'Measure walls, ceiling heights, windows, doors and appliance locations correctly to prepare an accurate floor plan for your new kitchen cabinets.',
  },
  '/resources/ten-by-ten-kitchen': {
    title: 'What Is a 10x10 Kitchen? Layout, Cabinets & Pricing',
    description:
      "Discover the 13-cabinet layout behind standard 10x10 kitchen pricing. See what's included and how to compare costs across cabinet collections.",
  },

  // Offers & merchandising
  '/clearance-sale': {
    title: 'Kitchen Cabinet Clearance Sale: Floor Models & Overstock',
    description:
      'Shop discounted floor models, overstock cabinets and clearance inventory at our Bristol, CT factory outlet. Find savings while supplies last.',
  },
  '/financing': {
    title: 'Kitchen Cabinet Financing | Flexible Monthly Payments',
    description:
      'Explore GreenSky kitchen financing with repayment terms of up to 180 months. Ask about available monthly payment plans at a Connecticut showroom.',
  },
  '/offers-countertop': {
    title: 'Get Up to $500 Toward Countertops With Star Cabinets',
    description:
      'Receive up to $500 toward your countertop purchase when you buy qualifying Star Cabinets. Explore eligible collections and offer requirements.',
  },
  '/offers-freesamples': {
    title: 'Get 2 Free Cabinet Door Samples | Code FREESAMPLES',
    description:
      'Use code FREESAMPLES to order two free cabinet door samples. Compare actual colors, finishes and door styles in your own kitchen lighting.',
  },
  '/offers-freeshipping': {
    title: 'Free Shipping on Kitchen Cabinet Orders of $2,500+',
    description:
      'Save on delivery with free curbside shipping on qualifying kitchen cabinet orders across the contiguous US. Check eligibility and shipping terms.',
  },
  '/price-match-guarantee': {
    title: 'Kitchen Cabinet Price Match: Beat Your Quote or Get $500 Credit',
    description:
      "Bring a qualifying competitor cabinet quote of $3,000 or more to a Connecticut showroom. We'll beat the price or provide a $500 credit, subject to terms.",
  },
  '/custom-doors': {
    title: 'Custom Slab Cabinet Doors & Drawer Fronts, Cut to Size',
    description:
      'Order replacement slab cabinet doors and drawer fronts cut to your exact size, to 1/16 inch, in 12 colors, with optional hinge boring. Priced instantly.',
  },
  '/promotions': {
    title: 'Get the Best Deals & Special Offers on Cabinets and Countertops',
    description:
      'Save on your kitchen remodel with current cabinet discounts, countertop credits, free door samples and other exclusive kitchen offers.',
  },
  '/quick-ship-cabinets': {
    title: 'Quick Ship Kitchen Cabinets | Ships Next Business Day',
    description:
      'Shop in-stock kitchen cabinet collections that ship the next business day. Keep your remodeling project moving without long manufacturing lead times.',
  },
  '/sale': {
    title: 'Kitchen Cabinet, Appliance & Home Improvement Sale',
    description:
      'Explore available discounts on kitchen cabinets, appliances and home improvement products to reduce the cost of your next remodeling project.',
  },
  '/samples': {
    title: 'Order Kitchen Cabinet Door Samples | First 2 Free',
    description:
      'See cabinet colors, textures and finishes in your own home before ordering. Choose door samples from your favorite collections and get your first two free.',
  },

  // Pro & commercial
  '/find-a-pro': {
    title: 'Kitchen Cabinet Installation | Find a Local Installer',
    description:
      'Get help finding kitchen cabinet installation services. Explore installation options for Connecticut showroom purchases and online cabinet orders.',
  },
  '/industry': {
    title: 'Commercial, Multifamily & Wholesale Cabinet Supply',
    description:
      'Source cabinets for commercial developments, multifamily properties and wholesale distribution. Explore project-based, unit-based and bulk purchasing.',
  },
  '/industry/commercial': {
    title: 'Commercial Cabinet Supplier | Project Pricing in 48 Hours',
    description:
      'Get project pricing within 48 hours from a WBE/MBE-certified cabinet supplier with 50,000+ cabinets in stock for commercial construction projects.',
  },
  '/industry/multifamily': {
    title: 'Multifamily Kitchen Cabinet Supplier | 5-Day Delivery',
    description:
      'Reduce apartment vacancy time with five-day kitchen delivery, repeatable cabinet specifications, portfolio pricing and installation services.',
  },
  '/pro': {
    title: 'Cabinet Trade Program for Contractors, Builders & Designers',
    description:
      'Access professional cabinet pricing, inventory availability and shipping information through our trade program for contractors, builders and designers.',
  },

  // Company
  '/about-us': {
    title: 'About Express Kitchens | Cabinet Manufacturer',
    description:
      'Discover the history of Express Kitchens, our Connecticut manufacturing facility and how we supply factory-direct cabinetry to homeowners and professionals.',
  },
  '/compare-cabinet-companies': {
    title: 'Express Kitchens vs. Other Cabinet Companies: Price, Quality & Value',
    description:
      'Compare Express Kitchens with big-box retailers, custom cabinet shops and online sellers across cabinet construction, pricing, service and delivery.',
  },
  '/why-express-kitchens': {
    title: 'Why Express Kitchens? Factory-Direct Cabinets & Fast Ship',
    description:
      'Discover the benefits of factory-direct pricing, plywood cabinet construction, soft-close hardware, fast shipping and free kitchen design services.',
  },

  // Inspiration & content
  '/blog': {
    title: 'Kitchen Remodeling Blog: Cabinet Advice & Design Ideas',
    description:
      'Explore kitchen remodeling advice, cabinet buying guides, layout ideas, material comparisons and practical tips for planning your next renovation.',
  },
  '/inspiration': {
    title: 'Real Kitchen Remodel Ideas & Cabinet Design Inspiration',
    description:
      'Explore completed kitchen remodels in Connecticut homes. Discover cabinet styles, color combinations, countertop pairings and layouts for your own kitchen.',
  },
  '/inspiration/best-sellers': {
    title: 'Best-Selling Kitchen Designs & Cabinet Collections',
    description:
      'Explore our most popular kitchen designs and cabinet collections. Compare door styles, finishes and color combinations favored by homeowners.',
  },
  '/reviews': {
    title: 'Express Kitchens Reviews | 5,000+ Customer Reviews',
    description:
      'Read feedback from Express Kitchens customers about cabinet quality, pricing, design consultations, delivery and their kitchen remodeling experience.',
  },
  '/testimonials': {
    title: 'Express Kitchens Video Testimonials | Real Kitchen Stories',
    description:
      'Watch real Express Kitchens customers share their kitchen transformations, design experiences and feedback on cabinet quality and service.',
  },

  // Support, policies & contact
  '/accessibility': {
    title: 'Accessibility Statement | Express Kitchens',
    description:
      'Learn how Express Kitchens works to make its website accessible and how to request assistance when browsing products or using online services.',
  },
  '/book': {
    title: 'Book a Free Kitchen Design Appointment On Online & Showroom',
    description:
      'Schedule a free kitchen design appointment with an Express Kitchens designer. Discuss cabinet styles, kitchen layouts, finishes and your remodeling budget.',
  },
  '/contact': {
    title: 'Contact Express Kitchens | Sales, Design & Order Support',
    description:
      'Contact Express Kitchens for product questions, kitchen design consultations, cabinet pricing or existing order assistance. Call or text 860-247-1000.',
  },
  '/faq': {
    title: 'Express Kitchens FAQs | Cabinet Buying, Delivery & Orders',
    description:
      'Find answers to 76 frequently asked questions about cabinet construction, ordering, design services, shipping, installation, returns and warranties.',
  },
  '/privacy': {
    title: 'Privacy Policy | Express Kitchens',
    description:
      'Learn how Express Kitchens collects, uses and protects your personal information when you browse, create an account or make a purchase online.',
  },
  '/returns-policy': {
    title: 'Express Kitchens Return Policy | 30-Day Return Eligibility',
    description:
      'Review our 30-day return policy, including product eligibility, return conditions, exclusions and how to request a return for your cabinet order.',
  },
  '/secure-shopping': {
    title: 'Secure Shopping & Online Payments | Express Kitchens',
    description:
      'Learn how Express Kitchens protects your payment information and personal details when purchasing cabinets and other products through our online checkout.',
  },
  '/shipping-policy': {
    title: 'Express Kitchens Shipping Policy | Delivery & Pickup',
    description:
      'Review cabinet shipping options, curbside delivery requirements, order handling, pickup at our Bristol facility and delivery-related policies.',
  },
  '/showrooms': {
    title: 'Kitchen Cabinet Showrooms in Connecticut | 6 Locations',
    description:
      'Visit one of six Express Kitchens showrooms in Connecticut. Compare cabinet styles and countertop materials in person and book a free design consultation.',
  },
  '/showrooms/bristol': {
    title: 'Kitchen Cabinets Showroom in Bristol, CT | Express Kitchens',
    description:
      'Visit our Bristol, CT factory showroom to explore kitchen cabinets, compare door styles and finishes, and get free kitchen design assistance.',
  },
  '/showrooms/brookfield': {
    title: 'Kitchen Cabinets Showroom in Brookfield, CT | Express Kitchens',
    description:
      'Explore kitchen cabinet collections and countertop options at our Brookfield, CT showroom. Work with a designer to plan your kitchen layout for free.',
  },
  '/showrooms/new-london': {
    title: 'Kitchen Cabinets Showroom in New London, CT | Express Kitchens',
    description:
      'Shop kitchen cabinets and countertops at our New London, CT showroom. Compare materials in person and get expert help planning your kitchen remodel.',
  },
  '/showrooms/newington': {
    title: 'Kitchen Cabinets Showroom in Newington, CT | Express Kitchens',
    description:
      'Visit our Newington, CT kitchen showroom to compare cabinet designs, finishes and countertop options. Schedule a free personalized design consultation.',
  },
  '/showrooms/orange': {
    title: 'Kitchen Cabinets Showroom in Orange, CT | Express Kitchens',
    description:
      'Discover kitchen cabinet styles, door finishes and countertop materials at our Orange, CT showroom. Walk in or book a free kitchen design appointment.',
  },
  '/showrooms/stamford': {
    title: 'Kitchen Cabinets Showroom in Stamford, CT | Express Kitchens',
    description:
      'Explore kitchen cabinets and countertop displays at our Stamford, CT showroom. Get personalized design assistance and cabinet pricing for your remodel.',
  },
  '/support': {
    title: 'Express Kitchens Customer Support | Orders & Delivery',
    description:
      'Get help tracking your cabinet order, arranging delivery or pickup, reporting product issues and requesting returns from Express Kitchens.',
  },
  '/terms': {
    title: 'Terms & Conditions | Express Kitchens',
    description:
      'Review the terms governing purchases, payments, product orders and use of the Express Kitchens website before placing your order.',
  },
  '/warranty': {
    title: 'Express Kitchens Cabinet Warranty | 1-Year Coverage',
    description:
      'Understand your one-year cabinet warranty, including coverage for material and workmanship defects, warranty exclusions and how to submit a claim.',
  },

  // Account, cart & utility
  '/account/addresses': {
    title: 'Manage Saved Shipping Addresses | Express Kitchens',
    description:
      'View, add or update saved shipping addresses in your Express Kitchens account to manage delivery details for future cabinet orders.',
  },
  '/account/orders': {
    title: 'My Orders & Order History | Express Kitchens',
    description:
      'Access your Express Kitchens order history, review purchased products and check the details of your previous and current orders.',
  },
  '/account/settings': {
    title: 'My Account Settings | Express Kitchens',
    description:
      'Manage your Express Kitchens account information, update personal details and change your account preferences from one place.',
  },
  '/account/wishlists': {
    title: 'My Cabinet Wish Lists | Express Kitchens',
    description:
      'View and manage your saved kitchen cabinets, door styles and favorite products as you plan your next kitchen remodeling project.',
  },
  '/cart': {
    title: 'Shopping Cart | Express Kitchens',
    description:
      'Review selected kitchen cabinets and other products, update quantities and check your order subtotal before proceeding to checkout.',
  },
  '/gift-certificates': {
    title: 'Gift Certificates | Express Kitchens',
    description:
      'Give someone the flexibility to choose cabinets and kitchen products for their next home improvement project with an Express Kitchens gift certificate.',
  },
  '/gift-certificates/balance': {
    title: 'Check Gift Certificate Balance | Express Kitchens',
    description:
      'Check the remaining value of your Express Kitchens gift certificate before using it toward kitchen cabinets or other eligible products.',
  },
  '/gift-certificates/purchase': {
    title: 'Buy a Gift Certificate | Express Kitchens',
    description:
      'Purchase an Express Kitchens gift certificate for someone planning a kitchen remodel or home improvement project.',
  },
  '/login': {
    title: 'Sign In | Express Kitchens',
    description:
      'Sign in to your Express Kitchens account to access order history, saved products, shipping addresses and account settings.',
  },
  '/login/forgot-password': {
    title: 'Reset Your Password | Express Kitchens',
    description:
      'Recover access to your Express Kitchens account by requesting a password reset using your registered email address.',
  },
  '/register': {
    title: 'Create an Account | Express Kitchens',
    description:
      'Create an Express Kitchens account to save favorite cabinet collections, manage shipping addresses and access your order history.',
  },
  '/search': {
    title: 'Search Kitchen Cabinets & Products | Express Kitchens',
    description:
      'Search Express Kitchens for cabinet collections, door styles, countertops, accessories and other products for your kitchen remodeling project.',
  },
  '/sitemap': {
    title: 'Website Sitemap | Express Kitchens',
    description:
      'Find kitchen cabinet collections, shopping pages, design resources, showroom locations and customer support pages across the Express Kitchens website.',
  },

  // Confirmation pages (noindex; the title still shows in the tab and history)
  '/mykitchen/free-design-consult/confirmed': {
    title: 'Free Kitchen Design Request Received | Express Kitchens',
    description:
      'Your free kitchen design consultation request has been received. Our design team will contact you to discuss your kitchen remodeling requirements.',
  },
  '/book/confirmed': {
    title: 'Showroom Appointment Request Received | Express Kitchens',
    description:
      'Your Express Kitchens showroom appointment request has been received. Our team will contact you regarding your requested visit.',
  },
  '/contact/confirmed': {
    title: 'Contact Request Received | Express Kitchens',
    description:
      'Thank you for contacting Express Kitchens. Your message has been received, and our team will follow up regarding your inquiry.',
  },
  '/quote/confirmed': {
    title: 'Quote Request Received | Express Kitchens',
    description:
      'Your Express Kitchens quote request has been received. Our team will review your project requirements and follow up with pricing information.',
  },
} as const satisfies Record<string, { title: string; description: string }>;

export type PageMetaPath = keyof typeof PAGE_META;

export const isPageMetaPath = (path: string): path is PageMetaPath => path in PAGE_META;

/**
 * Next.js metadata for a path in the table.
 *
 * @param {PageMetaPath} path - A URL path listed in PAGE_META.
 * @param {Metadata} extra - Page-specific additions (`robots`, `alternates`, ...).
 * @returns {Metadata} The SEO team's title verbatim (no layout suffix) and description, merged with `extra`.
 */
export function pageMeta(path: PageMetaPath, extra: Metadata = {}): Metadata {
  const { title, description } = PAGE_META[path];

  return {
    title: { absolute: title },
    description,
    // Canonical and share tags relative to the layout's metadataBase (see lib/seo/social.ts).
    alternates: { canonical: canonicalPath(path) },
    ...socialMeta({ path }),
    ...extra,
  };
}
