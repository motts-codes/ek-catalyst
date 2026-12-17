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

- Tree 3: Doors 896 › **Interior Doors 899** `/doors/interior-doors/` › Pre-Hung Doors 900,
  Slab Doors 901, Fire-Rated Doors 902 (same URLs as tree-1 666–669). Products carry 896 + 899 +
  their type (fire-rated ones also 902), plus the Catalyst channel. Mirrored 17 Dec 2026 with
  `scripts/live/assign-tree1-products.py --parent 666 --parent3 899 --also-parent --product …`
  (the 12 ids above).
- Hidden variants: `lib/products/hidden-variants.ts`. The PDP drops the variants and any option
  value only they used (`pruneHiddenVariants`, applied once in the product page; `sku` was added to
  the PDP variants query for it); the schema variants are filtered the same way; the product card
  prices from the variants that remain (`cardPrice` in the card transformer), so a hidden 24 in.
  door never sets the "from" price.
- Listing copy and tiles: `lib/category/category-content.ts` (`/doors/interior-doors` and the
  three children). Type tiles = BigCommerce children; style tiles on a type page go straight to the
  one product of that style, on the Interior Doors page they search the listing by style name
  (`?term=`; "Style / Design" is a custom field but not an enabled facet). Doors are pickup only
  (`PICKUP_ONLY_PREFIXES` in lib/delivery/delivery-message.ts).
- Nav: Building Materials › Doors lists Interior Doors + the three types + Custom Door
  (lib/navigation/menu-config.ts). `/doors` stays the code hub (app/[locale]/(default)/doors) with
  type and style tiles; Building Materials tiles link to the categories.
- Images: nav tiles `public/images/nav/doors-*.webp` and style tiles
  `public/images/category/tiles/doors-style-*.webp` are EK's own product renders, resized.

## Still owed (store side, EK or Arun in the control panel)

1. **Unhide the 12 products.** `is_visible` is store-wide, so they also appear on the Stencil
   site (whose door categories are hidden). Until then the Storefront API returns nothing and every
   Catalyst door page is empty.
2. **Category Access**: tick 899, 900, 901, 902 for Retail (7) and Guest (41), or the pages 404.
3. Confirm the 24 in. / 28 in. variants and the 5-Panel line are not for sale (or fix their prices
   and ask us to show them: delete the product's entry in hidden-variants.ts).
4. After both flips: check `/doors/interior-doors?term=1-Panel%20Shaker` narrows to the two
   1-Panel products only; if BigCommerce search is looser, switch the parent-page style tiles to
   product links like the type pages.
