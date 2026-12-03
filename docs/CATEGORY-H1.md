# Category page H1s

Status: proposed 3 Dec 2026, awaiting SEO team confirmation of the keyword picks.

## How it works

- Every category page's `<h1>` is the **page name**: the `seo.h1` category metafield when set,
  otherwise the BigCommerce category name.
- When the page has an authored tagline (lib/category/category-content.ts `heading`), the name sits in
  the small eyebrow pill above it as the h1, and the tagline is the big line underneath as a `<p>`.
  Styling is unchanged; only the tags swapped.
- Pages without a tagline (the deeper sink and window subcategories) show the name as the headline.
- `/doors`, `/siding` and `/sale` are code pages, not catalog categories; their H1s are set in their
  page files.
- To change an H1: edit the table in `scripts/live/set-category-h1.py` and run it (dry run, then
  `--apply`), or PUT the `seo.h1` metafield on the tree-3 category directly. Category metafields
  are API-only in the BigCommerce control panel, so the SEO team cannot edit them there yet; an
  editor in /cabinet-admin is the natural home if they need self-service.

## Proposed H1s (for SEO team confirmation)

| Page | H1 (page name) | Tagline (now a subheading) |
| --- | --- | --- |
| /appliances | Kitchen Appliances | Appliances you can take home this week |
| /appliances/accessories | Appliance Accessories | The parts that finish the install |
| /appliances/air-conditioning | Air Conditioners | Cool the room you're in |
| /appliances/dishwashers | Dishwashers | Less time at the sink |
| /appliances/fridges-freezers | Refrigerators & Freezers | Room for the whole week's groceries |
| /appliances/garbage-disposals | Garbage Disposals | No more scraping plates into the trash |
| /appliances/microwaves | Microwaves | Reheat, defrost, done |
| /appliances/range-hoods | Range Hoods | Keep the cooking smell in the kitchen |
| /appliances/ranges-cooktops | Ranges & Cooktops | Cook the way you like |
| /appliances/wall-ovens | Wall Ovens | Bake at eye level |
| /appliances/washers-dryers | Washers & Dryers | Make laundry day shorter |
| /bath | Bathroom Vanities & Fixtures | Your whole vanity in one order |
| /bath/bathroom-faucets | Bathroom Faucets | The finishing touch |
| /bath/bathroom-sinks | Bathroom Sinks | Pick your basin |
| /bath/side-splashes | Vanity Side Splashes | Finish the edge |
| /bath/vanity-tops | Bathroom Vanity Tops | The top that fits your vanity |
| /cabinet-hardware | Cabinet Hardware | Small changes, whole new kitchen |
| /cabinet-hardware/accessories | Cabinet Accessories & Organizers | Make every drawer earn its keep |
| /cabinet-hardware/handles-knobs | Cabinet Handles & Knobs | Change the handles, change the kitchen |
| /cabinet-hardware/tiles | Backsplash Tiles | Carry the color up the wall |
| /closets | Closet Systems | Build the closet you keep meaning to sort out |
| /countertops | Kitchen Countertops | The surface your kitchen is built around |
| /countertops/granite | Granite Countertops | One of a kind, like your kitchen |
| /countertops/laminate | Laminate Countertops | The look you want, for less |
| /countertops/prefabricated | Prefabricated Countertops | Stone tops, ready to go |
| /countertops/prefabricated/granite-prefabricated | Prefabricated Granite Countertops | Granite, ready to install |
| /countertops/prefabricated/quartz-prefabricated | Prefabricated Quartz Countertops | Quartz, ready to install |
| /countertops/quartz | Quartz Countertops | Good looks, no upkeep |
| /countertops/samples | Countertop Samples | See it in your own light |
| /doors | Interior Doors | Doors that fit, the first time |
| /sinks-faucets | Kitchen Sinks & Faucets | The sink that fits, the first time |
| /sinks-faucets/accessories | Sink & Faucet Accessories | Finish the sink |
| /sinks-faucets/kitchen-faucets | Kitchen Faucets | Reach every corner of the sink |
| /sinks-faucets/kitchen-sinks | Kitchen Sinks | Big enough for the roasting pan |
| /windows | Windows | New windows without the custom-order wait |
| /windows/new-construction | New Construction Windows | Windows for a brand-new opening |
| /windows/replacement | Replacement Windows | Swap old windows without reframing |
| /windows/replacement/double-hung-windows | Double Hung Replacement Windows | $179.99, almost any size |
| /windows/replacement/hopper-windows | Hopper Windows | Light and air for the basement |
| /windows/replacement/slider-windows | Slider Windows | Glide open, nothing to crank |

Rename only (no tagline on these pages):

| Page | Old H1 | New H1 |
| --- | --- | --- |
| /sinks-faucets/kitchen-sinks/accessories | Accessories | Kitchen Sink Accessories |
| /sinks-faucets/kitchen-sinks/apron-farmhouse | Apron-Farmhouse | Farmhouse Apron Sinks |
| /sinks-faucets/kitchen-sinks/double-bowls | Double Bowls | Double Bowl Kitchen Sinks |
| /sinks-faucets/kitchen-sinks/single-bowl | Single Bowl | Single Bowl Kitchen Sinks |
| /sinks-faucets/kitchen-sinks/workstation-sinks | Workstation Sinks | Workstation Kitchen Sinks |
| /windows/accessories | Accessories | Window Accessories |
| /windows/replacement/rep-vinyl-windows | REP Vinyl Windows | REP Vinyl Replacement Windows |
| /siding | Siding | Vinyl Siding |
| /sale | Sale | Kitchen Cabinet & Appliance Sale |

Not changed: cabinet collection pages (their own header), /samples (hero kept as is), and the
content pages, whose label/tagline swap is a separate change of the same shape.

## Page titles follow the same keyword

When a category has no page title set in BigCommerce (true for most tree-3 categories at the time
of writing), the `<title>` falls back to the `seo.h1` metafield before the bare category name. That
is why the five "Accessories" categories now have distinct titles ("Kitchen Sink Accessories -
Express Kitchens", "Window Accessories - Express Kitchens", ...). A page title set in BigCommerce
still wins, so the SEO team can override either independently.
