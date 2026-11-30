# Collection pages: one finish for every card

Built 30 Nov 2026 for the Euro Max / Euro Value lines, first on Euro Max Manhattan HG.

## Two kinds of multi-colour collection

| Kind | Example | Colour lives in | Header chips | Grid |
| --- | --- | --- | --- | --- |
| Per-finish | Prism (7 lines) | separate products per finish, `finishes.by_finish` on the category | `?finish=` **links** (`finishMode: 'navigate'`) | narrowed to that finish via the `attr_Product Finish` facet |
| Option-finish | Euro Max, Euro Value | one `Color` swatch option on every product (same 7–52 values) | **buttons** that set the page's finish (`finishMode: 'in-page'`) | unchanged; every card prices and adds that finish's variant |

`finishMode` is set by `getCabinetCollectionHeader` in `lib/cabinets/cabinet-collection.ts`:
`by_finish` has entries → `navigate`, else `in-page`. Single-colour collections never show
chips or pills (the colour is in the name).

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
