# Collection pages: one finish for every card

Built 30 Nov 2026 for the Euro Max / Euro Value lines, first on Euro Max Manhattan HG.

## Two kinds of multi-colour collection

| Kind | Example | Colour lives in | Header chips | Grid |
| --- | --- | --- | --- | --- |
| Per-finish | Prism (7 lines) | separate products per finish, `finishes.by_finish` on the category | `?finish=` **links** (`finishMode: 'navigate'`) | narrowed to that finish via the `attr_Product Finish` facet |
| Option-finish | Euro Max, Euro Value | one `Color` swatch option on every product (same 7–52 values) | **buttons** that set the page's finish (`finishMode: 'in-page'`) | unchanged; every card prices and adds that finish's variant |

`finishMode` is set by `getCabinetCollectionHeader` in `lib/cabinets/cabinet-collection.ts`:
`by_finish` **prices** a finish (`isPerFinish`, `lib/cabinets/finish-mode.ts`) → `navigate`, else
`in-page`. Entries that only carry photos do not switch the mode (see the next section), so a
Euro line can photograph each colour without its grid being filtered by a field its products
don't have. Single-colour collections never show chips or pills (the colour is in the name).

## Kitchen photo per colour (1 Dec 2026)

A Euro line's header gallery follows the colour pick: `finishes.by_finish[<colour name>].kitchen_image`
(and `door_image`) hold each colour's photos, the same slots Prism uses. The header is built
with the selected colour's entry (the first colour when none is picked, so header and cards
agree), and the gallery (`cabinet-collection-header/gallery.tsx`) also reads the page's selection
through `useCollectionFinish` with the full `kitchenByFinish` map, so the picked colour's kitchen
leads the moment it is picked, before the server re-renders for the new `?finish=`. Other
colours' kitchens stay out of the strip; the collection's own door sample and the rest of
`media.images` follow.

- Edit in cabinet-admin → collection → **Photos by color** (shown when the collection has more
  than one colour): kitchen + door URL per colour. "Pricing by finish" now shows only where a
  finish is already priced, so a photo-only line cannot be flipped to per-finish from the panel.
- Bulk: `scripts/live/set-collection-finish-photos.py --category <id> --kitchen-dir <folder>
  --url-prefix <path>` matches `<colour-slug>.webp` files to the collection's colours.
- Euro Max Manhattan HG (821): EK's seven kitchen renders and seven door samples live in the
  repo at `public/images/cabinets/{kitchens,doors}/euro-max-manhattan-hg/` (no WebDAV access
  from here); the collection's own `media.door_image` / `kitchen_image` point at the Vanilla
  Orchid pair, so the old store photos are out. Each colour shows exactly its kitchen + its door.
  The gallery's instant swap covers both photos (`photosByFinish`).
- Euro Max Manhattan PM (822, 1 Dec 2026): same recipe, nine colours, renders in
  `public/images/cabinets/{kitchens,doors}/euro-max-manhattan-pm/`; `media.*` point at the
  Vanilla Orchid pair. Since 1 Dec 2026 every multi-colour collection opens on its
  `spec.info.default_color_id` (admin: collection → Colors → default radio), else its first
  colour; Tribeca A's is Grey-Beige Tossini Elm (EK), PM's was normalised to Vanilla Orchid (its
  stored Black had never shown). `media.*` should point at the default colour's pair. The other
  Euro lines have no per-colour photos yet.
- Tribeca A/B/C (1 Dec 2026): EK's final colour lists are Egger decors ("H1210 ST12 Grey-Beige
  Tossini Elm" …, 30/10/10, H1210 in both A and C), swatch scans + hex in the master list from
  `import-egger-decors.py`. `set-collection-colors.py` pointed Euro Max 823/824/825 and Euro Value
  831/832/833 at them (old lists kept in `scripts/live/colour-lists/*-old.txt`). The products'
  "Color" options still carry the old Euro names, so every card shows "Choose color" (a product
  link) and a faded finish dot until EK's catalog renames the option values to the Egger names;
  the Tribeca B grain-swatch folder prepared for renders is obsolete (old colours).
  Per-colour renders (1 Dec 2026): EK's kitchen (1024²) and door-sample (1500²) renders for all
  50 decors live in `public/images/cabinets/{kitchens,doors}/euro-tribeca-{a,b,c}/<name-slug>.webp`
  (one folder per line, shared by the Euro Max and Euro Value twins), written to `by_finish` on all
  six categories; `media.*` point at each line's first colour (Beige Textile / White Frozen Wood /
  White Halifax Oak).
  Shoppers never see the decor code: `lib/cabinets/finish-label.ts` strips "H1176 ST37 " for the
  chips, card dot, popover, listing-card tooltips and estimator (the master-list name stays the
  key: ?finish=, option matching, admin). Two decors that differ only by texture keep it as
  "Black (ST19)" / "Black (ST7)" until EK names them apart. The variant rename on the products
  will be a scripted, dry-run-first job once EK confirms the SKU suffix per decor.
- Swatch grid (1 Dec 2026): a line with 13+ colours (Tribeca A 30, Tribeca Shaker 52) shows
  `FinishGrid` instead of chips — 44px rounded-square swatches, no text, the hovered/selected
  name on the "Choose a finish" line and as a tooltip; Egger-decor lines split into "Woodgrains"
  (H codes) and "Solid colors" (U/W/F). Threshold `GRID_FROM` in cabinet-finish/chips.tsx. Grid swatches
  are rounded squares (20%) only when every colour has a scan image (Tribeca A); flat hex lines
  (Shaker) and the chips, card dot, popover and Prism chips are round dots (Arun, same day). Shaker keeps its 52 colours for now (client to
  confirm whether Egger decors follow); their grain squares, cropped from the Shaker door-sample
  variants into `public/images/cabinets/finishes/shaker/`, are the master-list images since 1 Dec,
  so its grid shows grain. Each master-list colour can carry `family: woodgrain | solid` (admin
  Attributes → Type; `set-cabinet-color-family.py --csv`), which the grid uses for its two groups
  where the name has no decor code; Shaker's 52 were classified from swatch texture (32 / 20). All
  swatches are round dots everywhere, grid included (Arun, 1 Dec). Shaker's per-colour kitchen +
  door renders (EK, 1 Dec) are in `public/images/cabinets/{kitchens,doors}/euro-tribeca-shaker/`,
  written to `by_finish` on 826 and 834; `media.*` point at the Black pair (its default). The
  Euro Value Manhattan HG/PM twins (829/830) share the Euro Max Manhattan renders since 1 Dec.
  Every Euro multi-colour line now has renders; the single-colour Eden and Madison (819/820, 827/828)
  still use the store's door-sample photos, which measure the same as EK's renders (1500², 12% /
  19% margins), so `doorHasOwnMargin` fills them too (`_DS_DFS` files) — nothing is padded now.
- The thumbnails also swap the big photo on mouse hover (120 ms, like the product page gallery).
- Card photos (1 Dec 2026 fix): the door-sample card's crossfade tracks the incoming photo by URL,
  not object identity — the server re-render after a pick used to reset it mid-fade and leave the
  old colour on screen, dimmed. The card fragment now fetches 50 option values and 50 variants
  (the Storefront API cap; was 8), so colours past the eighth (PM's Sunflower, all of Tribeca B's
  back half) are followed and priced. Lines with more than 50 colours would still miss the tail.

## How the in-page finish flows

```
category page.tsx
  collectionPageFinishes(header, ?finish=)      → { finishes, initial }  (null for Prism / single colour)
  <CollectionFinishScope setup=…>               → CollectionFinishProvider (client) around header + grid
      header  <FinishChips>                     → buttons (the chosen one outlined; sr-only sentence names it)
      card    CardVariantProvider finishOption  → selected value = the option value labelled X
              <FinishAddToCart>                 → "Add to Cart" with optionId:valueId  (or a PDP link
                                                   when this product is not offered in X)
              <FinishPill>  (price line, right of the price) → a bare colour dot (name = tooltip /
                                                   label); opens a grid of colour dots, the hovered
                                                   dot's name on a line beneath; a pick there
                                                   changes the whole page
```

- Files: `vibes/soul/sections/cabinet-finish/{context,chips,swatches}.tsx`,
  `vibes/soul/primitives/product-card/{finish-pill,variant-context,options}.ts(x)`.
- Matching is by **name**: the master-list colour name (`attributes.colors` on 804) must equal the
  product option value label, case/space-insensitive. Run
  `scripts/live/set-cabinet-color-hex.py --from-products <cat>` after each import so the dots have
  a colour (see docs/LIVE-MIGRATION.md).
- The default is the **first** colour in the collection's `spec.info.color_ids` (Arun, 30 Nov
  2026: "first one for now, will ask EK later"). The default is not written to the URL; a pick is
  (`router.replace`, no scroll), so pagination, size filters and the Assembled/RTA switch carry it.
- Cards outside a collection page (home tabs, search, other categories) are unchanged: a single
  swatch option with ≤6 values shows swatches on the card, more → "Choose color" to the product
  page. `colorSwatchOption` (any count) vs `cardSwatchOption` (≤6) in `options.ts`.
- Variant price/photo swap uses the card fragment's `variants(first: 8)`: fine for the 7-colour
  Euro Max lines; on a 52-colour Euro Value line the card shows the product price for colours past
  the eighth variant (the add still carries the right option value). Raise `first` if that matters.

## Known limits

- The popover is a popover on phones too, not a bottom sheet.
- The per-card dot carries no text (Arun, 30 Nov 2026: "just the pill with the color"); the name
  is its tooltip and accessible label, and the header line names it in full.
- The sidebar colour filter on the listing pages still lists only Prism and single-colour lines.
