// Main navigation menu — ONE shared tree for both audience modes (Homeowner / Pro).
//
// Source of truth: the interactive wireframe (CatalystSandbox/wireframe-mockup.html, `MENU`,
// Sept 2026 client menu flow). Same L1/L2 structure for both audiences; the only per-audience
// differences are (a) links tagged `audience` (e.g. the homeowner-only "All Cabinets" guided
// link) and (b) the header CTA label (AUDIENCE_CTA below). RTA and Assembled go STRAIGHT to
// their listing pages for everyone — no guided-first routing.
//
// This is a DEVELOPER-EDITED config, intentionally decoupled from the BigCommerce category tree;
// it does not auto-populate. `href: '#'` marks a page that does not exist yet — swap it for the
// real category/page path as each page comes online.
//
// Shape matches the Navigation primitive's `Link` type:
//   { label, href, group, groups?: [{ label?, href?, links: [{ label, href }] }] }
//   L1 item ───────────┘         └─ dropdown column header    └─ dropdown link
// `group: 'shop' | 'content'` splits the nav row into two clusters (the "│" in the wireframe).

export type AudienceMode = 'homeowner' | 'pro';

// Mega-menu tile photos: 320×320 webp files in public/images/nav (originals in design-assets/).
const nav = (file: string, alt: string) => ({ src: `/images/nav/${file}.webp`, alt });

export interface MenuLink {
  label: string;
  href: string;
  /** Show this link to ONE audience only. Omit for both. */
  audience?: AudienceMode;
  /** Extra space before this link — starts a new cluster inside the row. */
  spaceBefore?: boolean;
  /** Square tile photo in the desktop mega menu (a soft placeholder shows until set). */
  image?: { src: string; alt: string };
}

export interface MenuGroup {
  label?: string;
  href?: string;
  /** Take the whole line in the mega menu (both columns) — for groups with many tiles. */
  fullRow?: boolean;
  links: MenuLink[];
}

// Visual grouping in the nav bar: 'shop' items (categories) and 'content' items (Inspiration,
// Resources) render as separate clusters with space between them.
export type MenuItemGroup = 'shop' | 'content';

export interface MenuItem {
  label: string;
  href: string;
  group: MenuItemGroup;
  groups?: MenuGroup[];
  /** A link row at the foot of the mega menu ("All resources"), for a hub page the tiles don't cover. */
  panelLink?: { label: string; href: string };
}

// Pages that exist today (used more than once below).
const CABINETS = '/cabinets';
const RTA_LISTING = '/cabinets/rta-cabinets';
const ASSEMBLED_LISTING = '/cabinets/assembled-cabinets';

const menu: MenuItem[] = [
  // ── Kitchen: exactly three columns. Cabinets is the hero — it carries the two programs,
  //    hardware, tiles and clearance. ─────────────────────────────────────────────────────────
  {
    label: 'Kitchen',
    // The label itself opens the whole-kitchen hub; the mega menu holds the shop columns.
    href: '/mykitchen',
    group: 'shop',
    groups: [
      {
        label: 'Cabinets',
        href: CABINETS,
        links: [
          // The column heading links to the Cabinets hub (/cabinets); no separate "All" row.
          {
            label: 'Assembled',
            href: ASSEMBLED_LISTING,
            image: nav('assembled', 'Assembled kitchen cabinets'),
          },
          { label: 'RTA', href: RTA_LISTING, image: nav('rta', 'Ready-to-assemble cabinets') },
          // Quick Ship (/quick-ship-cabinets) is hidden at the client's request (27 Oct 2026).
        ],
      },
      {
        label: 'Cabinet Hardware',
        href: '/cabinet-hardware',
        links: [
          {
            label: 'Handles',
            href: '/cabinet-hardware/handles-knobs',
            image: nav('handles', 'Cabinet door with a handle'),
          },
          {
            label: 'Tiles',
            href: '/cabinet-hardware/tiles',
            image: nav('tiles', 'Backsplash tiles'),
          },
          {
            label: 'Accessories',
            href: '/cabinet-hardware/accessories',
            image: nav('accessories', 'Drawer organizer'),
          },
        ],
      },
      {
        // Cut-to-size cabinet doors and drawer fronts (live product 75051): its own box under
        // Cabinet Hardware so it sits above Sale in the Kitchen menu (Arun, 17 Dec 2026). The
        // same link stays under Building Materials > Doors.
        label: 'Custom Door',
        href: '/custom-cut-to-size-cabinet-doors-drawer-fronts',
        links: [
          {
            label: 'Cut-to-Size Doors & Drawer Fronts',
            href: '/custom-cut-to-size-cabinet-doors-drawer-fronts',
            image: nav(
              'custom-door-3',
              'A tall oak slab door beside two oak drawer fronts with black pulls and a tape measure',
            ),
          },
        ],
      },
      {
        // Countertops: no Add to Cart — customers request a quote (form) or phone to order.
        // EK supplies only; it does not fit or install.
        label: 'Countertops',
        href: '/countertops',
        links: [
          {
            label: 'Granite',
            href: '/countertops/granite',
            image: nav('granite', 'Granite countertop'),
          },
          {
            label: 'Laminate',
            href: '/countertops/laminate',
            image: nav('laminate', 'Laminate countertop'),
          },
          {
            label: 'Quartz',
            href: '/countertops/quartz',
            image: nav('quartz', 'Quartz countertop'),
          },
          {
            label: 'Prefabricated',
            href: '/countertops/prefabricated',
            image: nav('prefabricated', 'Prefabricated countertop'),
          },
        ],
      },
      {
        label: 'Sale',
        // No href: a plain heading box (no link, no hover) in the menu; the /sale page stays
        // reachable by URL and from the sitemap only (Arun, 26 Nov 2026).
        links: [
          {
            label: 'Clearance',
            href: '/clearance-sale',
            image: nav('clearance', 'Clearance cabinets'),
          },
          { label: 'Promotions', href: '/promotions', image: nav('promo', 'Current promotions') },
        ],
      },
      {
        label: 'Sinks & Faucets',
        href: '/sinks-faucets',
        links: [
          {
            label: 'Kitchen Sinks',
            href: '/sinks-faucets/kitchen-sinks',
            image: nav('kitchen-sinks', 'Kitchen sink'),
          },
          {
            label: 'Kitchen Faucets',
            href: '/sinks-faucets/kitchen-faucets',
            image: nav('kitchen-faucets', 'Kitchen faucet'),
          },
          {
            label: 'Accessories',
            href: '/sinks-faucets/accessories',
            image: nav('sink-faucet-accessories', 'Sink and faucet accessories'),
          },
        ],
      },
    ],
  },
  {
    label: 'Bath',
    href: '/bath',
    group: 'shop',
    groups: [
      {
        // Heading tile kept even on a single-group menu, for consistency with Kitchen.
        label: 'Bath',
        href: '/bath',
        links: [
          {
            label: 'Vanity Tops',
            href: '/bath/vanity-tops',
            image: nav('vanity-tops', 'Bathroom vanity top'),
          },
          {
            label: 'Bathroom Sinks',
            href: '/bath/bathroom-sinks',
            image: nav('bathroom-sinks', 'Bathroom sink'),
          },
          {
            label: 'Bathroom Faucets',
            href: '/bath/bathroom-faucets',
            image: nav('bathroom-faucets', 'Bathroom faucet'),
          },
          {
            label: 'Side Splashes',
            href: '/bath/side-splashes',
            image: nav('side-splashes', 'Vanity side splash'),
          },
          // Drains & Accessories (/bath/drains-accessories, category 868) is hidden since 2 Dec
          // 2026: all 54 of its products are hidden on the live store. Restore the link below when
          // EK makes them visible.
          // { label: 'Drains & Accessories', href: '/bath/drains-accessories',
          //   image: nav('drains-accessories', 'Drain and accessories') },
        ],
      },
    ],
  },
  {
    label: 'Closets',
    href: '/closets',
    group: 'shop',
    groups: [
      {
        // The two RTA closet systems (live 897 / 898, 10 Dec 2026): Couture in 12 designer
        // finishes, Viva in white only.
        label: 'Closets',
        href: '/closets',
        links: [
          {
            label: 'Couture RTA',
            href: '/closets/couture-rta',
            image: nav(
              'closets-couture-rta',
              'Couture RTA closet unit in light oak with a hanging rod and shelves',
            ),
          },
          {
            label: 'Viva RTA',
            href: '/closets/viva-rta',
            image: nav(
              'closets-viva-rta',
              'Viva RTA closet unit in white with a hanging rod and shelves',
            ),
          },
        ],
      },
    ],
  },
  {
    // Ordered by turnover. Pickup-only category — stated on the landing, not at checkout.
    label: 'Appliances',
    href: '/appliances',
    group: 'shop',
    groups: [
      {
        // Heading tile on the first row only; the second row's slot stays empty so tiles align.
        label: 'Appliances',
        href: '/appliances',
        fullRow: true,
        links: [
          {
            label: 'Fridges & Freezers',
            href: '/appliances/fridges-freezers',
            image: nav('fridges-freezers', 'Refrigerator'),
          },
          {
            label: 'Ranges & Cooktops',
            href: '/appliances/ranges-cooktops',
            image: nav('ranges-cooktops', 'Range'),
          },
          {
            label: 'Dishwashers',
            href: '/appliances/dishwashers',
            image: nav('dishwashers', 'Dishwasher'),
          },
          {
            label: 'Microwaves',
            href: '/appliances/microwaves',
            image: nav('microwaves', 'Microwave'),
          },
          {
            label: 'Wall Ovens',
            href: '/appliances/wall-ovens',
            image: nav('wall-ovens', 'Wall oven'),
          },
        ],
      },
      {
        // No heading on the second row — the slot stays empty so the tiles line up.
        fullRow: true,
        links: [
          {
            label: 'Range Hoods',
            href: '/appliances/range-hoods',
            image: nav('range-hoods', 'Range hood'),
          },
          {
            label: 'Washers & Dryers',
            href: '/appliances/washers-dryers',
            image: nav('washers-dryers', 'Washer and dryer'),
          },
          {
            label: 'Garbage Disposals',
            href: '/appliances/garbage-disposals',
            image: nav('garbage-disposals', 'Garbage disposal'),
          },
          {
            label: 'Air Conditioning',
            href: '/appliances/air-conditioning',
            image: nav('air-conditioning', 'Air conditioner'),
          },
          {
            label: 'Accessories',
            href: '/appliances/accessories',
            image: nav('appliance-accessories', 'Appliance accessories'),
          },
        ],
      },
    ],
  },
  {
    // "Building Materials" for both audiences, per the client. Siding and Doors are new lines,
    // live from site launch. Windows carries the $179.99 / 101 united-inch offer.
    label: 'Building Materials',
    href: '/building-materials',
    group: 'shop',
    groups: [
      // Replacement windows are the volume line, so the three types lead; new construction and
      // accessories sit beside them as "All Windows" (client, 15 Nov 2026; renamed from "Other Windows" 4 Dec 2026).
      {
        label: 'Replacement Windows',
        href: '/windows/replacement',
        links: [
          {
            label: 'Double Hung',
            href: '/windows/replacement/double-hung-windows',
            image: nav('windows-double-hung', 'White vinyl double-hung window'),
          },
          {
            label: 'Hopper',
            href: '/windows/replacement/hopper-windows',
            image: nav('windows-hopper', 'White vinyl hopper window, tilted open'),
          },
          {
            label: 'Slider',
            href: '/windows/replacement/slider-windows',
            image: nav('windows-slider', 'White vinyl slider window'),
          },
          {
            label: 'REP Vinyl',
            href: '/windows/replacement/rep-vinyl-windows',
            image: nav('windows-rep-vinyl', 'White REP vinyl replacement window'),
          },
        ],
      },
      {
        label: 'All Windows',
        href: '/windows',
        links: [
          {
            label: 'New Construction',
            href: '/windows/new-construction',
            image: nav('windows-new-construction', 'New-construction window in a framed wall'),
          },
          {
            // Mirrors the live store's Windows > Sliding Patio Door (Arun, 29 Nov 2026).
            label: 'Sliding Patio Door',
            href: '/windows/sliding-patio-door',
            image: nav(
              'windows-sliding-patio-door-2',
              'A white two-panel sliding patio door with a slim handle, seen straight on',
            ),
          },
          {
            label: 'Accessories',
            href: '/windows/accessories',
            image: nav('windows-accessories', 'Window accessories'),
          },
        ],
      },
      {
        label: 'Siding',
        href: '/siding',
        links: [{ label: 'All Siding', href: '/siding', image: nav('siding', 'House siding') }],
      },
      {
        label: 'Doors',
        href: '/doors',
        links: [
          { label: 'All Doors', href: '/doors', image: nav('doors', 'Entry door') },
          // Interior doors = tree-3 899 and its three children (docs/INTERIOR-DOORS.md).
          {
            label: 'Interior Doors',
            href: '/doors/interior-doors',
            image: nav('doors-interior', 'A white two-panel shaker interior door'),
          },
          {
            label: 'Pre-Hung Doors',
            href: '/doors/interior-doors/pre-hung-doors',
            image: nav('doors-pre-hung', 'A white six-panel interior door'),
          },
          {
            label: 'Slab Doors',
            href: '/doors/interior-doors/slab-doors',
            image: nav('doors-slab', 'A white one-panel shaker door slab'),
          },
          {
            label: 'Fire-Rated Doors',
            href: '/doors/interior-doors/fire-rated-doors',
            image: nav('doors-fire-rated', 'A white six-panel fire-rated door'),
          },
          // Straight to the cut-to-size product (75051), not its one-product category.
          {
            label: 'Custom Door',
            href: '/custom-cut-to-size-cabinet-doors-drawer-fronts',
            image: nav(
              'custom-door-3',
              'A tall oak slab door beside two oak drawer fronts with black pulls and a tape measure',
            ),
          },
        ],
      },
    ],
  },
  // ── Content cluster (rendered after the "│" divider) ─────────────────────────────────────
  {
    label: 'Inspiration',
    // The finished-kitchens hub (/inspiration) is hidden at the client's request (27 Oct 2026);
    // the heading goes to the best sellers instead.
    href: '/inspiration/best-sellers',
    group: 'content',
    groups: [
      {
        label: 'See it',
        links: [
          {
            label: 'Best-Selling Designs',
            href: '/inspiration/best-sellers',
            image: nav('best-selling-designs', 'The most-ordered kitchen, Avon in white'),
          },
        ],
      },
      {
        label: 'Hear it',
        links: [
          {
            label: 'Reviews',
            href: '/reviews',
            image: nav('reviews', 'A customer in their new kitchen'),
          },
          {
            label: 'Video Testimonials',
            href: '/testimonials',
            image: nav('video-testimonials', 'A customer on camera in their kitchen'),
          },
        ],
      },
    ],
  },
  {
    // Every guide is also linked from the page where the question comes up — this menu is the
    // index, not the only door.
    label: 'Resources',
    href: '/resources',
    group: 'content',
    panelLink: { label: 'All resources', href: '/resources' },
    groups: [
      {
        label: 'Getting Started',
        fullRow: true,
        links: [
          {
            label: 'Kitchen Estimator',
            href: '/mykitchen/price-my-kitchen',
            image: nav('kitchen-estimator', 'The estimator on a phone'),
          },
          {
            label: 'Kitchen Visualizer',
            href: '/mykitchen/visualize-my-kitchen',
            image: nav('kitchen-visualizer', 'A kitchen on a tablet with color swatches'),
          },
          {
            label: 'Order Samples',
            href: '/samples',
            image: nav('order-samples', 'Quarter-door samples'),
          },
          {
            label: 'What Is a 10×10 Kitchen',
            href: '/resources/ten-by-ten-kitchen',
            image: nav('ten-by-ten-kitchen', 'A 10×10 kitchen drawn in plan'),
          },
        ],
      },
      {
        label: 'Guides',
        fullRow: true,
        links: [
          { label: 'Blog', href: '/blog', image: nav('blog', 'An open notebook on a countertop') },
          {
            label: 'How-To Videos',
            href: '/resources/how-to-videos',
            image: nav('how-to-videos', 'An installer fitting a cabinet'),
          },
          {
            label: 'Cabinet Care',
            href: '/resources/cabinet-care',
            image: nav('cabinet-care', 'Wiping a cabinet door'),
          },
          {
            label: 'Measuring Guide',
            href: '/resources/measuring-guide',
            image: nav('measuring-guide', 'A tape measure on a kitchen plan'),
          },
        ],
      },
      {
        label: 'Downloads & Policies',
        fullRow: true,
        links: [
          {
            label: 'Download Brochure',
            href: '#',
            image: nav('brochure', 'The Express Kitchens brochure'),
          },
          {
            label: 'Financing',
            href: '/financing',
            image: nav('financing', 'A monthly payment plan'),
          },
          {
            label: 'Warranty',
            href: '/warranty',
            image: nav('warranty', 'A cabinet door with a warranty seal'),
          },
          { label: 'FAQ', href: '/faq', image: nav('faq', 'Questions and answers') },
        ],
      },
    ],
  },
  // Pro Program is NOT a nav item — the /pro homepage carries the details and the join button.
  // Company (About / Showrooms / Contact) lives in the footer.
];

/** The persistent header CTA differs per audience (label only; both share the brand-blue style). */
export const AUDIENCE_CTA: Record<AudienceMode, { label: string; href: string }> = {
  homeowner: { label: 'Free Design Consult', href: '/mykitchen/free-design-consult' },
  pro: { label: 'Free Design & Quote', href: '/mykitchen/free-design-consult' },
};

// The menu for one audience: the shared tree with audience-tagged links filtered to `mode`
// (read from the ek_audience cookie), and the `audience` tag stripped so the result matches the
// Navigation primitive's `Link` shape. Groups left with no links are dropped.
export function getMenu(mode: AudienceMode): MenuItem[] {
  return menu.map((item) => {
    if (!item.groups) {
      return item;
    }

    const groups = item.groups
      .map((group) => ({
        ...group,
        links: group.links
          .filter((link) => link.audience === undefined || link.audience === mode)
          .map(({ label, href, spaceBefore, image }) => ({ label, href, spaceBefore, image })),
      }))
      .filter((group) => group.links.length > 0);

    return { ...item, groups };
  });
}

const key = (name: string) =>
  name
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/[^a-z0-9]+/g, '');

// Every mega-menu tile photo, keyed by its label ("granite", "rangehoods"…). Category pages use
// this as the fallback for subcategory tiles that have no image of their own in BigCommerce, so
// the same photo serves the menu and the "shop by" row until the category gets its own.
const NAV_IMAGES = new Map(
  menu
    .flatMap((item) => item.groups ?? [])
    .flatMap((group) => group.links)
    .filter((link) => link.image != null)
    .map((link) => [key(link.label), link.image] as const),
);

// The nav tile photo whose label matches `name` (case/punctuation-insensitive), if any.
export const navImageFor = (name: string) => NAV_IMAGES.get(key(name));
