# scripts/

Seed/migration scripts for the cabinet feature. Both read `BIGCOMMERCE_STORE_HASH` +
`CATALYST_ACCESS_TOKEN` from the repo `.env.local` (or the environment) and write metafields with
`permission_set: "write_and_sf_access"` (required for Storefront GraphQL read).

See [docs/CABINET-METAFIELDS.md](../docs/CABINET-METAFIELDS.md) for the field schema and
[docs/CABINET-REPLICATION.md](../docs/CABINET-REPLICATION.md) for the live-channel rebuild order.

| Script | Scope | Parameterized? |
|---|---|---|
| [seed-cabinet-metafields.py](seed-cabinet-metafields.py) | **Category** metafields (newer): attribute master-lists + program FAQ on the parent; pricing/delivery/spec/FAQ/content/gallery on a collection | Yes — `--category <id>`, idempotent, `--dry-run` |
| [cabinets_pilot.py](cabinets_pilot.py) | **Original bootstrap**: category basics **by name** (Avon/Dover) + **product** metafields (`merch.program_sibling`, `pdp.features`) with real pilot data | Partly — collections looked up by name; edit the `LARAVEL` block for a new catalog |
| [import-laravel-collections.py](import-laravel-collections.py) | Per-collection **real data** from the Laravel harvest → category metafields (pricing, delivery, spec sheets, specs, images, colours, sample link, product line / construction). Merges Prism's one-record-per-colour into one collection and writes `finishes.by_finish` (price + door photos per finish). `--fields <ns,…>` rewrites only those namespaces. | Yes — `--category <id>` (repeatable), `--only`, `--alias`, `--product-line`, `--construction`, `--fields`, `--dry-run` |
| [harvest-collection-descriptions.py](harvest-collection-descriptions.py) | Fills each collection's `content.overview` (the header copy) from the live site's collection page `og:description` — the harvest never captured it. Same name matching / `--alias` as the importer. | Yes — `--category <id>`, `--alias`, `--force`, `--dry-run`; writes only empty overviews unless `--force` |
| [create-cabinet-collections.py](create-cabinet-collections.py) | Creates the harvest's **collection categories** under Cabinets 863 (Star / Prism / Euro Max / Euro Value table inside; `/cabinets/<slug>/` URLs) and prints the matching `import-laravel-collections.py` command per collection. | Yes — idempotent by name, `--dry-run`, `--print-import-commands` |
| [finish-import.py](finish-import.py) | **Post-import finishing pass** for non-cabinet catalog imports (handles, tiles, accessories, sinks…): `brand_id` from the "Brand" custom field (creates missing brands), `__delivery` ("Ships Next Day" when the import's Shipping field says so, else "Ships in 2 days"), and Finish/Color options → swatch type with a hex per value (map inside the script). | Yes — `--category <ids…>` or `--id-min/--id-max [--only-categories]`, idempotent, `--dry-run` |
| [build-category-facets.py](build-category-facets.py) | **Read-only.** Mines the live store for the brands and `Product Finish` values each non-cabinet category carries (bath, sinks & faucets, windows, countertops, closets) → `lib/category/category-facets.json`, rendered as the "Shop by finish" / "Shop by brand" rows on those category pages. Mines the Stencil tree-1 source categories until the Catalyst tree holds the products (`--tree 3` then). Appliances have their own miner in `appliances/`. | Yes — `--tree 1\|3`, `--dry-run` |
| [set-program-custom-field.py](set-program-custom-field.py) | SANDBOX-era: sets the **`Program` product CUSTOM FIELD** from each product's name. On the live store use `live/set-cabinet-program.py` below (program read off tree-1 category membership, through the write guard). | superseded on live |
| [live/set-cabinet-program.py](live/set-cabinet-program.py) | LIVE: adds `Program = Assembled` / `RTA` to a collection's products from the tree-1 categories they sit in (`--assembled 430 --rta 290` for Avon; a product in both gets both). Additive, idempotent, `--product` to pilot one, `--apply` to write. The only sanctioned custom-field write (Arun, 29 Nov 2026). | Yes |
| [live/enable-channel-facets.py](live/enable-channel-facets.py) | LIVE: switch faceted-search filters on/off for the Catalyst channel (`--enable Program --disable __sale_text`). BigCommerce allows **12 enabled filters per channel**; a filter can be enabled only once a product carries the field. | Yes |
| [live/set-featured.py](live/set-featured.py) | LIVE: tick/untick a product's **Featured** box by SKU (`--sku X [--off] --apply`, `--list`). Feeds the home page's Trending tab (site.featuredProducts, 12 max) and the Featured sort on listings. Guard: allow_featured permits `{is_featured: bool}` only. | Yes |

**Which to use when**
- New channel / fresh rebuild: run `seed-cabinet-metafields.py` for the category-level structure
  (parameterized by id), then author real values in `/cabinet-admin`. Use `cabinets_pilot.py` (with
  its `LARAVEL` block edited) if you also need the product-level `program_sibling` / `pdp.features`
  seeded in bulk rather than by hand.
- The two together cover the full metafield surface (category + product).

**Examples**
```bash
# category-level (newer seeder)
python scripts/seed-cabinet-metafields.py parent --category <cabinets-parent-id> --dry-run
python scripts/seed-cabinet-metafields.py collection --category <avon-id> --preset avon

# original bootstrap (category-by-name + product metafields) — edit LARAVEL/collection names first
python scripts/cabinets_pilot.py
```

## measure-finish-colors.py

Gives each per-finish (Prism) colour in the 863 `attributes.colors` master list a measured `hex`
(median of the centre of the finish's door photo). The storefront sorts a Prism collection's
"Choose a finish" chips light → dark by it. Dry run by default; `--apply` writes, `--force`
re-measures colours that already have a hex.


## live/import-egger-decors.py

Adds EK's Egger laminate decors (`scripts/live/egger-decors.txt`, the client's Tribeca A/B/C list,
29 Nov 2026) to the cabinet colour master list with a swatch image and a hex. For each decor it
reads Egger's decor page (`/en/furniture-interior-design/decors/<CODE>_<TEX>`), takes the first
PIM image (the board scan), cuts the centre square to `public/images/cabinets/finishes/egger/
<code>-st<tex>.webp` (480², commit them) and measures the median colour. New names get a fresh
uuid; existing names keep their id and get image/hex filled. Dry run by default, `--apply` writes;
`--only H1210` for one decor. The master-list `image` is the root-relative path, which the admin's
URL check and every swatch render accept.

## live/set-cabinet-color-images.py

Attaches swatch images to master-list colours: `--dir <folder> --url-prefix <path> [--force]
[--apply]` matches `<colour-slug>.<ext>` files to colour names and fills `image` (rows that have
one are kept unless `--force`). Used 1 Dec 2026 for Tribeca Shaker's 52 colours: grain squares
from the Shaker door-sample product's variant images, cropped to the material, committed under
`public/images/cabinets/finishes/shaker/`.

## live/set-cabinet-color-family.py

Sets `family` (woodgrain | solid) on master-list colours from a CSV (`name,family`), the field
the collection header's swatch grid groups by when a colour's name has no Egger code. Used
1 Dec 2026 for Tribeca Shaker (`colour-lists/tribeca-shaker-families.csv`, classified from the
grain swatches' texture). Dry run by default, `--apply` writes.

## live/assign-samples.py

Puts every door-sample product (SKU prefix `QDS` quarter door / `DS` door / `DFS` door + drawer,
found by keyword inside the live cabinet collections) into Samples 891 and its kind child
892 / 893 / 894. Additive: existing categories stay. Dry run by default, `--apply` writes.
Built 1 Dec 2026 for the /samples shopping page; `create-subcategory.py --parent 0` created the
top-level Samples category (new: parent 0 = top of tree 3).

## live/set-collection-colors.py

Points a collection (tree-3 category) at a list of master-list colours: `--category 823
--category 831 --names scripts/live/colour-lists/tribeca-a.txt [--default NAME] [--apply]`.
One name per line (`#` comments and a leading ★ ignored), resolved case/punctuation-insensitively
against `attributes.colors` on the Cabinets parent; unknown names stop the run. Rewrites
`spec.info.color_ids` in list order and `default_color_id` (kept if still listed, else the first).
Used 1 Dec 2026 for EK's final Tribeca A/B/C lists (Egger decors) on 823/824/825 and the Euro
Value twins 831/832/833; the previous lists are in `colour-lists/tribeca-*-old.txt` for rollback.
The storefront matches these names to each product's "Color" option values, so until EK renames
the product options the cards show "Choose color" (link) instead of "Add to Cart".

## live/set-cabinet-color-hex.py

Fills `hex` on named colours in the cabinet colour master list (`attributes.colors` on the
Cabinets parent, `CABINETS_CATEGORY_ID`, 804 on the live store). For colours with no swatch
image: Arun sends flat swatch screenshots, `--image "Name=shot.png"` samples the square (median of
a 60×60 patch at 60,50; `--patch` moves it), `--set "Name=#hex"` / `--csv` take values directly.
Only the named rows' `hex` changes; names must match the list. Dry run by default, `--apply`
writes through `lib/bc_guard.py`. First batch 29 Nov 2026: the nine Perfect Matte colours.
`--from-products <tree-3 category id>` reads the hex from the collection's own products instead:
the Euro Max / Euro Value lines carry one "Color" swatch option whose labels are the collection's
colour names, so run it right after each of those imports (Manhattan HG 821, 30 Nov 2026: seven
High Gloss colours). Without it the collection chips render as empty circles.

## write-how-built.ts

Writes the customer-facing "How it's built" copy (`content.how_built_by_program`) for every
cabinet collection and program, derived from its specification lines by the storefront's own
rules (`lib/cabinets/spec-translate.ts`) plus the finish/door-style context. Dry run by default;
`--print` shows the full text, `--apply` writes (keeping text staff already stored), `--force`
overwrites. Runs on Node 24 directly: `node scripts/write-how-built.ts --print`.

## set-prism-default-colors.py

Sets each Prism collection's default finish (`spec.info.default_color_id`) from a mapping in the
script, so the collection page opens on that colour and its listing card shows that colour's
kitchen. Dry run by default; `--apply` writes. Skips a colour the collection doesn't have or has no
kitchen photo for.

## download-collection-images.py

Downloads every door and kitchen photo the collection pages use (the collection's own pair and
each Prism finish's pair) into `~/Downloads/ek-collection-images/<collection>/`, named
`<collection>[-<finish>]-<door|kitchen>.<ext>`, with an `index.csv` mapping each file to its
collection, finish, kind and source URL — for swapping photos one for one. `--out <dir>` to
choose the folder.

## live/set-collection-finish-photos.py

Sets a tree-3 collection's photo per colour: `finishes.by_finish[<colour name>].kitchen_image`
(and `door_image`). `--kitchen "Name=URL"` / `--door "Name=URL"`, or `--kitchen-dir <folder>
--url-prefix <path>` (and `--door-dir` / `--door-url-prefix`) to match `<colour-slug>.webp`
files to the collection's colours. Merges into
the stored entries (Prism pricing and harvested images untouched); an existing photo is kept
unless `--force`. Dry run by default, `--apply` writes. First use: Euro Max Manhattan HG (821)
from `public/images/cabinets/kitchens/euro-max-manhattan-hg/`, 1 Dec 2026.
