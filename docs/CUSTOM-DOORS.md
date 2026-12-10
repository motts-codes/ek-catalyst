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
- Nine modifiers in EK IT's sandbox order (sandbox product 15981 was their partial build): style,
  colour (12 Egger swatches), width 6-36, width fraction, height 4-82, height fraction, confirm-size
  text, bore (+$20 / +$50), "questions before production".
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

## Price add-ons beside option values

The storefront lists each size with its price add-on, Amazon style (`7"  +$1.00`), and the
hinge-bore pills carry theirs too. The Storefront GraphQL API does not expose modifier adjusters,
so `lib/products/option-price-adjusters.ts` reads them from the Management API
(`GET /v3/catalog/products/{id}/modifiers`, `CATALYST_ACCESS_TOKEN`), cached for an hour per
product, and the page formats them in the shopper's currency. This is generic: any product whose
modifier values carry a relative or percentage adjuster shows them in dropdowns and rectangle
options. A failed lookup just shows plain labels.
