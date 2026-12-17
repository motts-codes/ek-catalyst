# Interior doors (KBP) on the Catalyst storefront

EK's IT team built the interior door range on the live store in Sept 2026 (hidden, Stencil tree 1
only). The Catalyst site shows the subset EK's sheet and lookbook list (Dec 2026: *Doors sku list
simple arun.xlsx*, *Interior Door Lookbook 10-27.pdf*). Nothing was created or edited on the
products themselves; the Guard forbids it (docs/LIVE-MIGRATION.md).

## What is shown

| Product | SKU | Build | Styles / cores | Sheet variants |
|---|---|---|---|---|
| 74949 / 74950 | KBP-1S-SH / -PH | Slab / Pre-hung | 1-Panel Shaker, hollow + solid core | 12 + 12 |
| 74951 / 74952 | KBP-2Q-SH / -PH | Slab / Pre-hung | 2-Panel Square, hollow core | 6 + 6 |
| 74953 / 74954 | KBP-2S-SH / -PH | Slab / Pre-hung | 2-Panel Shaker, hollow + solid core | 16 + 16 |
| 74955 / 74956 | KBP-3C-SH / -PH | Slab / Pre-hung | 3-Panel Craftsman, solid core | 6 + 6 |
| 74959 / 74960 | KBP-6P-SH / -PH | Slab / Pre-hung | 6-Panel, hollow + solid core | 24 + 24 |
| 74961 / 74962 | KBP-FR6P-SH / -PH | Slab / Pre-hung | 6-Panel, 20-minute fire-rated | 4 + 4 |

136 variant SKUs = the sheet, each at the lookbook price (hollow core $59 / $99, solid core
$89 / $139, fire-rated $219 / $399; slab / pre-hung). Options on every product: Choose Your Core,
Choose Size, Swing/Handing. The sheet's SKUs are the **variant** SKUs (`IHC1S3080LS` = Interior,
Hollow Core, 1-panel Shaker, 30×80, Left, Slab); the product SKUs are EK's short codes.

Not shown (exist on the live store, left out on purpose): 5-Panel Shaker 74957 / 74958, jamb kit
74965, hinges 74968 / 74963, lockset 74964, and 24 variants on the eight products above (24 in.
widths on 1S / 2Q / 2S / 3C, 28 in. hollow-core 2S) that carry off-list prices ($53 / $93 hollow,
$91 / $131 solid).

## Where

- Tree 3 (Arun, 17 Dec 2026: "Slab vs Prehung, and under each Hollow core, Solid core and
  Fire-rated"):

  ```
  Doors 896
  └─ Interior Doors 899            /doors/interior-doors/
     ├─ Slab Doors 901             /doors/interior-doors/slab-doors/
     │  ├─ Hollow Core 903         …/slab-doors/hollow-core/      74949 74951 74953 74959
     │  ├─ Solid Core 904          …/slab-doors/solid-core/       74949 74953 74955 74959
     │  └─ Fire-Rated 902          …/slab-doors/fire-rated/       74961
     └─ Pre-Hung Doors 900         /doors/interior-doors/pre-hung-doors/
        ├─ Hollow Core 905         …/pre-hung-doors/hollow-core/  74950 74952 74954 74960
        ├─ Solid Core 906          …/pre-hung-doors/solid-core/   74950 74954 74956 74960
        └─ Fire-Rated 907          …/pre-hung-doors/fire-rated/   74962
  ```

  A product made in both cores sits in both core categories. Every product also carries 896, 899
  and its build category, plus the Catalyst channel. 902 started life as Interior Doors ›
  Fire-Rated Doors (`/doors/interior-doors/fire-rated-doors/`, both FR products); it was moved
  under Slab and the old URL redirects to the new one (Catalyst site 1012). Scripts:
  `scripts/live/assign-tree1-products.py --parent 666 --parent3 899 --also-parent --product …`
  (the 12 ids) for the first mirror, then `scripts/live/assign-door-cores.py` for the core filing,
  the 902 move and its redirect (dry-run default, re-runnable).
- Hidden variants: `lib/products/hidden-variants.ts`. The PDP drops the variants and any option
  value only they used (`pruneHiddenVariants`, applied once in the product page; `sku` was added to
  the PDP variants query for it); the schema variants are filtered the same way; the product card
  prices from the variants that remain (`cardPrice` in the card transformer), so a hidden 24 in.
  door never sets the "from" price.
- Core pages: `lib/products/variant-scope.ts` maps a core page path to the option value it stands
  for ("Choose Your Core" = Hollow Core / Solid Core). The category page passes that scope to the
  card transformer, which then prices each card from that core's variants, preselects the core in
  the card's option picker and links to the PDP with `?<optionId>=<valueId>` so it opens on that
  core. Fire-rated pages need no scope (separate products).
- Listing copy and tiles: `lib/category/category-content.ts`. Interior Doors: Slab / Pre-Hung tiles
  + "Shop by style" tiles that search the listing by style name (`?term=`). Build pages: core tiles
  (BC children) + style tiles to the products. Core pages: style tiles to the products with the core
  preselected (option and value ids are listed in `DOOR_STYLES`). Doors are pickup only
  (`PICKUP_ONLY_PREFIXES` in lib/delivery/delivery-message.ts).
- Nav: Building Materials › Doors lists Slab Doors and Pre-Hung Doors only; Custom Door sits in the
  Kitchen menu above Sale (lib/navigation/menu-config.ts). `/doors` is the Doors category page
  (896; `/doors` left `CODE_OWNED_PATHS` on 17 Dec 2026 and the code hub was deleted): hero, build
  tiles, style tiles and the 12 products. Building Materials tiles link to the categories.
- Images: nav tiles `public/images/nav/doors-*.webp` and style tiles
  `public/images/category/tiles/doors-style-*.webp` are EK's own product renders, resized; core
  tiles reuse `public/images/pages/doors/*.jpg`.

## Still owed (store side, EK or Arun in the control panel)

1. ~~Unhide the 12 products~~ done by EK 17 Dec 2026. The same day, on Arun's word, the 12 products
   were set to availability **available** and inventory tracking **none**
   (`scripts/live/set-door-availability.py`, Guard opt-in `allow_availability_on`): EK's variant-level
   stock sat at zero and four products were Disabled, so cards read "Call to order". Store-wide
   fields; the Stencil side never listed these doors.
2. **Category Access**: tick 899, 900, 901, 902 (done 17 Dec) and the core categories 903, 904, 905, 906, 907 for Retail (7) and Guest (41), or those pages 404.
3. Confirm the 24 in. / 28 in. variants and the 5-Panel line are not for sale (or fix their prices
   and ask us to show them: delete the product's entry in hidden-variants.ts).
4. After both flips: check `/doors/interior-doors?term=1-Panel%20Shaker` narrows to the two
   1-Panel products only (if BigCommerce search is looser, switch the parent-page style tiles to
   product links like the build pages), and that a Solid Core card opens the PDP on Solid Core at
   the solid-core price.

## Custom Door

Custom Door 895 (product 75051) left Doors on 17 Dec 2026 and is a top-level tree-3 category at
`/custom-door/` (old `/doors/custom-door/` redirects on site 1012). The product is reached from the
Kitchen menu (Custom Door box above Sale) and its own URL; the PDP breadcrumb reads Home › Custom
Door. docs/CUSTOM-DOORS.md.
