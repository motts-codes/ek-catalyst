# Kitchen estimator — how the number is calculated

The estimator at `/mykitchen/price-my-kitchen` shows the price of a **standard 10×10 kitchen** in the
cabinet line, door style and color the visitor picks. Version 1 (client brief, 25 Oct 2026) prices
nothing larger than the 10×10 and nothing but cabinets. The visitor sees three figures: the 10×10
price, the price per linear foot, and an "as low as $X/month" GreenSky payment, then a button to
book a free design.

Since 7 Dec 2026 the 10×10 price is **summed live from the BigCommerce catalog**: change a cabinet's
price in BigCommerce and the estimator, the cabinet line cards (home, /pro, /cabinets), the
collection page header and the "what is a 10×10" explainer all follow, within the hour or at once
after "Recalculate now" in the cabinet admin. Nothing is typed in by hand any more.

## The bill of materials

A 10×10 is 13 cabinets (12 codes, W2130 twice), identical for every door style:

`B12, B15, B18, SB36B, BLB42/45-L, BF3, W1230, W2130 ×2, W3630B, WDC2430, W3012B, W3315B`

(16 Dec 2026: EK swapped the 39" wall cabinet W3930 for the 36" W3630B across every door style;
the workbook `EK_10x10_Pricing_AllPrograms_W3630B.xlsx` carries the re-pulled SalesPrice.)

Every cabinet collection sells these under the same codes; the live SKU reads `<CODE> - <SUFFIX>`
and the suffix names the program, door and colour (`B18 - AVON`, `B18 - AVON WHITE RTA`,
`B12 - PRISM-AVON STRATUS`, `B12 - EM EDEN`, `B12 - EM EDEN RTA`, `B12 - EV Eden`).

`scripts/build-ten-by-ten-bom.py` reads the live catalog (`scripts/live/product-catalog-cache.json`,
`--refresh` re-pulls it) and writes **`lib/estimator/ten-by-ten-bom.ts`** (+ `.json`): one set per
program × door × colour with the 13 product ids, the collection slug and any missing codes. Rules:
RTA sets have no BF3 product, so the assembled door's BF3 stands in ("BF3 stays plain" in EK's
workbook); `…-FS` face-frame samples and `QUICK SHIP` sets are skipped; Prism's Charcoal, Hurricane
and Midnight are the premium tier. Re-run it when EK adds or renames cabinet products (118 sets on
7 Dec 2026, 116 complete: Edinburgh RTA and Rochelle RTA have no SB36B product).

## The live price table (`lib/estimator/live-prices.ts`)

`getTenByTenTable()` (server only) prices every set:

- Storefront GraphQL `products(entityIds, first: 50)` with `prices(includeTax: false)`, in batches of
  50, three in flight, each batch cached by Next's data cache for **3600 s** under the tag
  `estimator-prices` (`ESTIMATOR_PRICE_REVALIDATE_SECONDS` overrides the hour, minimum 60). Hidden products (`is_visible: false`, which the Storefront API omits) are
  priced through the management API (`live-prices-rest.ts`) with the same cache settings.
- Two sums per set: `regular` = Σ qty × basePrice, `current` = Σ qty × price (the sale price when
  one is active). The strike-through everywhere is `regular` when `current` is lower.
- Euro colours never change the price (verified 7 Dec 2026 across every variant), so a Euro set is
  one sum offered under the workbook's colour names for that door.
- Fallbacks, all flagged `live: false` / status `static`: Euro Max Custom (no products in the
  catalog), any set that cannot be priced, and the whole table if the catalog lookup fails outright.
  A row with no price and no workbook figure is `incomplete` and never shown to visitors.
- The table is also memoised per request (React `cache`), so one page computes it once.

Freshness: a visitor is never made to wait. After the hour the next request still gets the cached
sums and Next refreshes them in the background; a failed refresh keeps serving the previous ones.
The cabinet admin's **10×10 prices** tab lists every row (regular, today, workbook, delta, status)
and its **Recalculate now** button calls `updateTag('estimator-prices')`, so the very next render
sums afresh. The press is recorded in the `estimator.status` metafield on the Cabinets parent.

Consumers:

- Estimator page: `estimatorRows(table)` (program, door, colour, tier, regular, current, live) is
  streamed to the client with the pictures; the client only looks rows up.
- Line cards (`lib/cabinets/cabinet-lines-data.ts`) and the collection header
  (`lib/cabinets/cabinet-collection.ts`): `fromPricesByCollection` / `rowForCollection` give the
  lowest `current` per collection and program (per finish for Prism), with `strikePrice` and
  `emiText` ("As low as $31.50/month") derived. A collection is "sold in" a program when the catalog
  has its 13-cabinet set for that program.
- `/resources/ten-by-ten-kitchen`: the worked Avon example and the lines table.

## The workbook table (`lib/estimator/ten-by-ten-prices.ts`)

EK's workbook `EK_10x10_Pricing_AllPrograms_W3630B.xlsx` (Dec 2026) is still generated into this file by
`scripts/build-ten-by-ten-prices.py` and kept for three reasons: the Euro Max Custom prices, the
fallback above, and the "workbook" column on the admin tab. `scripts/verify-ten-by-ten-live.py`
sums the live catalog per set (read-only REST) and compares it with the workbook row by row;
on 16 Dec 2026 (W3630B workbook) every active set matched to the cent except Dover Caramel RTA,
whose hidden SB36B is priced 407.62 live against 370.57 in the workbook. Run it after a catalog
change to see what moved. The generator reads either workbook layout (Oct 2026 quantity row, or
Dec 2026 with W2130 doubled inside the SUM formula) and normalises the Dec naming back to the
site's: Star rows keep the single standard finish, Prism doors drop the "Prism " prefix.

## The picks

| Step | Pick                                                    | Effect on price                                                                                       |
| ---- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1    | Shape: L, U, galley, single wall                        | **None.** Swaps the kitchen render only; every shape uses the same 13-cabinet mix.                    |
| 2    | Line: Star, Prism, Euro, then a build or tier inside it | Sets the program (see below).                                                                         |
| 3    | Door style                                              | Sets the price, with the program.                                                                     |
| 4    | Color                                                   | **None** within a door style, except Prism, where three premium colors are the Prism Premium program. |

Line → program:

- **Star** → `Framed Star Assembled` or `Framed Star RTA`.
- **Prism** → `Framed Prism` for the standard colors, `Framed Prism Premium` for Charcoal, Hurricane
  and Midnight (one product per colour on the live store).
- **Euro** → `Frameless Euro Value`, `Frameless Euro Max`, `Frameless Euro Max Custom` (workbook only)
  or `Frameless Euro Max RTA` (Eden and Madison on the live store).

The page is a multi-step form: one pick on screen at a time (shape renders, a kitchen per line,
door-sample photos, color swatches), then the price card. The pictures come from the live cabinet
collections at request time (`lib/estimator/ten-by-ten-visuals.ts` maps door names to collections:
"Avon" → the Avon collection, "Prism Avon", "Euro Max Tribeca A"), so a new door photo in
BigCommerce shows up here without a deploy. A door with a single finish (all Star doors, Euro Eden)
arrives with its colour chosen; a Euro laminate door lists its collection's current finishes as
chips (one price for all of them); Prism shows its painted colours as swatches.

## The maths (`lib/estimator/ten-by-ten.ts`)

```
price    = row.current                                   # live sum, or the workbook figure when not live
perFoot  = price / 20                                    # TEN_BY_TEN_LINEAR_FEET
r        = 11.99 / 1200                                  # TEN_BY_TEN_APR, monthly rate
monthly  = price · r(1+r)^180 / ((1+r)^180 − 1)          # TEN_BY_TEN_TERM_MONTHS, GreenSky plan 1519
```

APR, term and linear feet live in `lib/estimator/ten-by-ten-constants.ts`. Both derived figures are
rounded to the cent; the 10×10 price is shown in whole dollars with the regular total struck through
when a sale lowers it. The "from $X" badge on each line card is the lowest `current` in that line.

## What the 10×10 is

13 cabinets, about 20 linear feet: three base cabinets (12", 15", 18"), a 36" sink base, a blind
corner base, four wall cabinets (12", two 21", 36"), a diagonal corner wall, two bridge cabinets
(over the hood and the fridge) and a 3" filler. `TEN_BY_TEN_CABINETS` lists these on the page.

## Fine print

`TEN_BY_TEN_FINE_PRINT`: cabinets only, no countertops / appliances / hardware / delivery /
installation; GreenSky at 11.99% APR for 180 months, subject to credit approval, showrooms only;
final pricing after a free design consultation; prices follow the current catalog.

## Not in v1 (parked)

Room measurements, ceiling height, islands, countertops and the old low/high range. The previous
linear-foot estimator (`lib/estimator/config.ts`, `estimate.ts`, `kitchen-estimator` section) was
removed in Oct 2026; its approach is in git history if a bigger-than-10×10 mode is ever wanted.
