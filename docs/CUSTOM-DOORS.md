# Custom cut-to-size cabinet doors

EK's Amazon product (B0HKJKDBRB) sold on the Catalyst store, 9 Dec 2026.

## Live product

- **Product 75051**, SKU `EK-Door`, `/custom-cut-to-size-cabinet-doors-drawer-fronts/`, Catalyst channel only.
- Categories: **895 Custom Door** under the new tree-3 top-level **896 Doors** (`/doors/custom-door/`,
  moved from Cabinet Hardware 10 Dec 2026; Category Access ticked and 803 removed the same day, so the
  product is in 895 only). `/doors` remains the code page (CODE_OWNED_PATHS), so category 896 is never
  rendered. Breadcrumb: Home > Doors > Custom Door > product.
- Nav: Building Materials > Doors > "Custom Door" links straight to the product, not the category.
- Price = base $20.26 + width adjuster + height adjuster + bore adjuster (modifier price adjusters,
  identical to the Amazon listing). Fractions, colour and door-vs-drawer add nothing.
- Fourteen modifiers (EK's field list, 11 Dec 2026; `scripts/live/update-custom-door-modifiers.py`,
  dry run then `--apply`, re-runnable): style, colour (12 Egger swatches), width 6-36, width fraction,
  height 4-82 (opens on 6"), height fraction, confirm-size text (required), bore (+$20 / +$50),
  **Hinge side** (Left / Right, optional in BC, required on the storefront while a bore is chosen),
  "questions before production", **Have you ordered from us before?** (Yes / No, no default: the
  shopper must answer), **Your contact details** and **Delivery contact for the freight carrier**
  (multi-line, 1,000 chars, required; renamed from "Best contact" / "Freight shipping contact" the
  same day), and the **custom-order acknowledgment** checkbox (required, unchecked). Custom field
  `__price_unit = door` makes the price read "$20.26 / door". Every modifier value rides the cart
  line into the order record.
- Created by `scripts/live/create-custom-door-product.py` (dry run by default, `--apply` to write),
  numbers taken from `lib/custom-doors/pricing.ts`. The write guard's `allow_new_product` opt-in
  covers exactly this: a new product in tree 3, then its images / modifiers, Catalyst channel only.
- Shipping fields copied from EK IT's sandbox product on 9 Dec 2026: weight 50 lb, box
  30 × 30 × 30 in, no fixed shipping price, not free shipping. EK's live shipping rules price it.
- PDP layout: `product-detail-form.tsx` keeps the modifier order and shows width + width fraction
  and height + height fraction side by side (any product with both "fraction" options).

## Changing prices

Edit the modifier adjusters in the BigCommerce control panel (Products → 75051 → Modifier options).
If `lib/custom-doors/pricing.ts` is still used anywhere, keep it in step.

## Code configurator (`/custom-doors`)

Built the same day before the modifier route was chosen: a Catalyst page that prices the spec in
code and adds a BigCommerce *custom cart item* through the Carts management API
(`lib/custom-doors/carts-api.ts`, cart page renders `customItems`). Superseded by the product above;
either retire it or point the configurator UI at product 75051's modifiers.

## Rules between the options

BigCommerce has no "show this modifier only when…", so `lib/products/option-rules.ts` keeps the
rules by option name and value label; `productOptionsTransformer` resolves them to field names
and value ids (`field.rule`) and `product-detail-form.tsx` applies them with the pure helpers in
`vibes/soul/sections/product-detail/option-rules.ts`:

- **Bore for concealed hinges** shows only for Flat Door. Hidden, it submits its default ("No
  bore") through a hidden input and any bore left in the URL is dropped, so the price falls back.
- **Hinge side** shows only once a bore is chosen, and is required then (`requiredWhenShown`);
  hidden, nothing is submitted (BigCommerce keeps it optional).
- **Flat Door is disabled** while the chosen height plus fraction is under 5 1/2"; the selection
  moves to Flat Drawer and a note says why. The rule waits for a chosen height (defaults alone
  never grey the tile out) and the schema refuses a too-short door on submit regardless.
- The page no longer pre-selects a first value for a required *modifier* without a BigCommerce
  default (variant options still open on their first value), so "Have you ordered from us
  before?" starts unanswered and blocks Add to cart with a named message.
- Every validation message names its field ("Hinge side is required", "Please confirm: I
  understand…").

Not built: automatically holding an order whose "questions before production" answer is Yes (the
answer is on the order line; a status change needs an order webhook), and a selection summary in
the purchase panel (tried and removed the same day: the price already updates).

## Price add-ons beside option values

The storefront lists each size with its price add-on, Amazon style (`7"  +$1.00`), and the
hinge-bore pills carry theirs too. The Storefront GraphQL API does not expose modifier adjusters,
so `lib/products/option-price-adjusters.ts` reads them from the Management API
(`GET /v3/catalog/products/{id}/modifiers`, `CATALYST_ACCESS_TOKEN`), cached for an hour per
product, and the page formats them in the shopper's currency. This is generic: any product whose
modifier values carry a relative or percentage adjuster shows them in dropdowns and rectangle
options. A failed lookup just shows plain labels.

## Picture tiles for "Door or drawer front style"

BigCommerce keeps the door/drawer modifier (179657, type `rectangles`) as plain text. The PDP shows
its two values as picture tiles (image on top, name below, red check when chosen) because
`lib/products/option-value-images.ts` lists a picture for every value of that option on product
75051. The transformer (`data-transformers/product-options-transformer.ts`, `rectangleBoxesField`)
emits a `picture-radio-group` field when every value of a rectangles option has a picture, and the
usual text pills otherwise; the field is wired in `product-detail-form.tsx` and the add-to-cart
action like any multiple-choice option. Pictures: EK renders (10 Dec 2026) padded to 4:3 on white
at `public/images/custom-doors/option-flat-door.webp` / `option-flat-drawer.webp` (originals in
`design-assets/`). To give another product's rectangles option pictures, add it to the same map.

## Large swatch preview (hover card + touch tile)

The 12 Egger colours are swatch values with texture images (BigCommerce stores them at
150 px, requested at that size in `page-data.ts`). Chips are too small to read a grain, so
`SwatchRadioGroup` with `preview` shows each swatch large: on pointer devices a hover card
above the chip (swatch + name, keyboard focus too); on touch devices a 96 px tile beside the
chips showing the selected one. The flag comes from `productOptionsTransformer` and is on for
every product except those under the Cabinets category trail (cabinets and door samples), where
choosing a colour already swaps the kitchen photo and the bare hex chips stay (11 Dec 2026).
Flat hex swatches (closets, appliances) get the same card with a solid colour block.

## Feature rows and "How to order" steps

The PDP section under Product Information comes from the `features/grid` metafield on product
75051 (`scripts/live/set-custom-door-features.py`, dry-run then `--apply`; metafield 73766).
Three picture tiles in the usual 3-across card style (`layout: 'tiles'`, the "Highlights"
heading, picture on top, text and bullets below) and the four numbered "How to Order" steps under
them with full-column square pictures (`vibes/soul/sections/features-grid`, `Steps`). The same
metafield also supports `layout: 'rows'` (Amazon-style alternating text / picture rows under the
authored headline, `FeatureRows`), tried and set aside on 10 Dec 2026. Pictures in `public/images/custom-doors`
(`card-*.webp`, `step-*.webp`; EK's renders of 10 Dec 2026: slab stack / factory cart / laundry
room for the three cards, centre-cropped to 4:3; originals in `design-assets/custom-door-cards`).
The default `tiles` layout (3-column "Highlights") is unchanged for every other product.
