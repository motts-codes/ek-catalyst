# Cabinet metafields — schema reference

The single source of truth for **every** BigCommerce metafield the cabinet feature reads/writes.
Use this together with [CABINET-REPLICATION.md](CABINET-REPLICATION.md) when rebuilding on the live
channel.

All metafields are on **category** resources (`/v3/catalog/categories/{id}/metafields`) and written
with `permission_set: "write_and_sf_access"` — that flag is **required** so the Storefront GraphQL
API can read them. Values are JSON-encoded strings **except** the three `content.*` rich-text fields,
which are stored as **raw HTML** (not JSON).

Two category "levels" hold metafields:

- **Cabinets parent** (sandbox id **863**) — program-wide data shared by all collections.
- **Each collection** (sandbox: Avon **864**, Dover …) — data for that one collection.

> ⚠️ **IDs 863 / 864 are sandbox-specific.** On the live channel these categories have different ids.
> See the replication runbook. In code, the parent id is the constant `CABINETS_CATEGORY_ID` in
> [lib/cabinets/cabinet-lines-data.ts](../lib/cabinets/cabinet-lines-data.ts) and
> `CABINETS_PARENT_CATEGORY_ID` in
> [lib/cabinet-admin/collection-shape-const.ts](../lib/cabinet-admin/collection-shape-const.ts).

---

## On the Cabinets parent category (863)

| namespace    | key             | value shape                                     | Purpose                                                                                                                      | Admin editor           |
| ------------ | --------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `attributes` | `product_lines` | `[{id, name}]`                                  | Master list: Star / Prism / Euro Max / Euro Value                                                                            | Attributes tab         |
| `attributes` | `constructions` | `[{id, name}]`                                  | Master list: Framed / Frameless / Slab                                                                                       | Attributes tab         |
| `attributes` | `colors`        | `[{id, name, hex, image, family?}]`             | Master color palette (image = swatch URL, or a root-relative `/images/…` path for the Egger decor scans shipped in the repo) | Attributes tab         |
| `faq`        | `by_program`    | `{assembled:{headline,items:[{q,a}]}, rta:{…}}` | **Program-wide** FAQ (shown on `/cabinets/* listing`)                                                                        | "Cabinet Assembly" tab |

`id` values are stable UUIDs generated when an option is added. Collections reference options by
these ids (see `spec.info` below). Deleting an option leaves dangling references, which the
storefront drops silently.

---

### gallery.best_sellers (added Oct 2026)

The hand-picked layout for `/inspiration/best-sellers`, edited on the admin's **Best sellers**
tab. JSON: `{ "columns": [ [slot, …], [slot, …], … ] }` where a slot is `{ "ref": "c:<id>" }`
(a collection's kitchen photo), `{ "ref": "f:<id>:<Finish>" }` (one finish's kitchen on a
per-finish collection) or `{ "ref": "custom", "src", "name", "href" }` (a picture by URL).
Columns show in this order on tablet and up and are re-dealt into two on phones; a slot whose
collection or finish no longer exists is skipped. Absent or empty → the page builds its own
Star-led mix. Code: `lib/inspiration/kitchen-gallery-config.ts` (types, parsing),
`lib/cabinet-admin/gallery-shape.ts` (read/write), `lib/inspiration/kitchen-gallery-read.ts`
(storefront read).

### showrooms.closures (added 30 Dec 2026)

Holidays and one-off closed days for the showrooms, edited on the admin's **Showroom closures**
tab. JSON: `[{ "id", "label", "from": "YYYY-MM-DD", "to": "YYYY-MM-DD", "showrooms": [slug…] }]`;
an empty `showrooms` list means every showroom. Read by the showroom pages (holiday note under
the hours, "Opens Mon, Jan 4" status while closed, worked out from its weekly hours), the `/showrooms` locator, the `/book` and free-design-consult
calendars (the days are greyed out per showroom, with the showroom's own closed weekdays) and
the slot loader (a closed day answers "closed", not "no openings"); `ShowroomSchema` emits them
as `specialOpeningHoursSpecification`. Cached an hour on the storefront read; saving refreshes
the `showroom-closures` tag. Not connected to EK's appointment API: EK still blocks the day in
the Project Managers' calendars. Code: `lib/pages/showroom-closures.ts` (types, helpers),
`lib/pages/showroom-closures-data.ts` (storefront read), `lib/cabinet-admin/closures-shape.ts`
(read/write), `lib/forms/closed-days.ts` (calendar rules).

## On each collection category (Avon = 864, Dover, …)

| namespace       | key                             | value shape                                                                                                                                   | Purpose                                                                                                                                                                                                                                                                                                                                                                                            | Renders                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pricing_10x10` | `pricing`                       | `{rta:{price,strike_price,emi_text}, assembled:{…}}`                                                                                          | **Retired 7 Dec 2026.** Every 10×10 figure (estimator, line cards, collection header) is now summed live from the 13 cabinets' catalog prices (`lib/estimator/live-prices.ts`, see ESTIMATOR-LOGIC.md). The admin no longer writes this key; old values are ignored.                                                                                                                               | Nothing (was the header pricing card)                                                                                                                                                                                                                                                                                                                                                     |
| `merch`         | `info`                          | `{line, door_style, default_finish, active}`                                                                                                  | `active` (default true) is the collection on/off switch set in cabinet-admin > Collections > Status: `false` drops the collection from every list built by `getCabinetLines` (Assembled/RTA listings, Cabinets overview, home, Pro, samples, estimator); its URL still resolves. `line`/`door_style`/`default_finish` are **legacy** free-text merch (superseded by `spec.info`; kept as fallback) | Listings (filter), header (fallback only)                                                                                                                                                                                                                                                                                                                                                 |
| `fulfillment`   | `delivery`                      | `{rta, assembled}` (strings)                                                                                                                  | Delivery/lead-time text per program                                                                                                                                                                                                                                                                                                                                                                | Header ("Ships: …")                                                                                                                                                                                                                                                                                                                                                                       |
| `assets`        | `spec_sheets`                   | `{rta, assembled}` (PDF URLs)                                                                                                                 | Spec-sheet PDF per program                                                                                                                                                                                                                                                                                                                                                                         | Header "Specification Sheet" link                                                                                                                                                                                                                                                                                                                                                         |
| `offers`        | `list` (on the Cabinets PARENT) | `[{ id, text, highlight, url, scope: all\|line\|collection, lineId, collectionId, program: both\|assembled\|rta, active, startsOn, endsOn }]` | Offers registry edited in /cabinet-admin → Offers                                                                                                                                                                                                                                                                                                                                                  | Collection header "Offers" row: all-cabinet offers + the collection's line's + its own (program-filtered), active and within dates                                                                                                                                                                                                                                                        |
| `media`         | `door_image`, `kitchen_image`   | URL each                                                                                                                                      | The two named photos: door sample (gallery contained, listing hover / contractor cover, swatch fallback) and kitchen (homeowner lead, listing cover). Empty → gallery first / last by convention                                                                                                                                                                                                   | Collection header gallery, listing cards                                                                                                                                                                                                                                                                                                                                                  |
| `finishes`      | `by_finish`                     | `{ "<finish>": { assembled:{price,strike_price,emi_text}, rta:{…}, door_image, kitchen_image, images:[url…] } }`                              | Per finish, keyed by the colour master-list name: Prism prices each finish (page then shows one finish at a time); any multi-colour line can hold `kitchen_image` / `door_image` per colour (Euro Max Manhattan HG, 1 Dec 2026) without changing mode — only a priced entry makes a collection per-finish (`isPerFinish`)                                                                          | Collection header: a finish is always selected (`?finish=<slug>`, else `spec.default_color_id`, else the first colour) and the gallery shows only that finish's door + kitchen; chips are links; grid filters by the products' `Product Finish` custom field (`attr_Product Finish`, the store's existing enabled facet). Collections without `by_finish` never filter the grid by finish |
| `sample`        | `order_sample`                  | `{product_id, price, url}`                                                                                                                    | Order-a-sample product id (live store), price, and the link the "Order sample" buttons use (path or URL)                                                                                                                                                                                                                                                                                           | Collection header CTA + listing card "Order Sample" (collection page when `url` is empty)                                                                                                                                                                                                                                                                                                 |
| `sample`        | `by_finish`                     | `{ "<finish name>": {product_id, sku, url, price} }`                                                                                          | Prism only (2 Dec 2026): the finish's own 13x13 door sample (the live store has one DS product per colour). Written by `scripts/live/set-prism-finish-samples.py`, not by the admin; the header prefers the page's finish entry over `order_sample`, so the Order sample button and its price follow the colour.                                                                                   | Collection header CTA (cabinet-collection.ts `sampleForFinish`)                                                                                                                                                                                                                                                                                                                           |
| `faq`           | `by_program`                    | `{assembled:{headline,items:[{q,a}]}, rta:{…}}`                                                                                               | **Per-collection** FAQ, split by program                                                                                                                                                                                                                                                                                                                                                           | FAQ accordion below grid                                                                                                                                                                                                                                                                                                                                                                  |
| `attributes`    | `recommended_type_order`        | `["WALL CABINET", "BASE CABINET", …]` (on 863)                                                                                                | The cabinet type order collection pages use for their default "Recommended" sort; blank = built-in order. Within a type: width, then height. A product's `__sort` custom field (number) pins it ahead                                                                                                                                                                                              | Collection grid default order; edited in /cabinet-admin → Attributes (see docs/COLLECTION-SORT-ORDER.md)                                                                                                                                                                                                                                                                                  |
| `spec`          | `info`                          | `{product_line_id, construction_id, color_ids:[…], default_color_id}`                                                                         | Attribute **selections** (ids into the 863 master lists)                                                                                                                                                                                                                                                                                                                                           | Header: "Line · Construction" + swatch row                                                                                                                                                                                                                                                                                                                                                |
| `assembly`      | `videos`                        | `[{name, url}]`                                                                                                                               | Assembly instruction videos (YouTube)                                                                                                                                                                                                                                                                                                                                                              | Assembly section (embedded)                                                                                                                                                                                                                                                                                                                                                               |
| `content`       | `overview`                      | **raw HTML string**                                                                                                                           | Long copy; **replaces** the native category description                                                                                                                                                                                                                                                                                                                                            | Header body                                                                                                                                                                                                                                                                                                                                                                               |
| `content`       | `specifications`                | **raw HTML string**                                                                                                                           | Specifications (table-aware)                                                                                                                                                                                                                                                                                                                                                                       | Specifications section below grid                                                                                                                                                                                                                                                                                                                                                         |
| `content`       | `how_built_by_program`          | `{ rta, assembled }` plain text, one row per line as `Feature: what it means for you`                                                         | Customer-facing "How it's built"; blank = derived from the spec lines by `lib/cabinets/spec-translate.ts`. House rules: short searchable labels ("Plywood box", "Dovetail drawers"), one benefit per row, no measurements, door row per collection                                                                                                                                                 | Collection header, the "Feature / What it means for you" table above Specifications; the same features go out as schema.org ProductGroup additionalProperty                                                                                                                                                                                                                               |
| `content`       | `disclaimer`                    | **raw HTML string**                                                                                                                           | Small print                                                                                                                                                                                                                                                                                                                                                                                        | Bottom of collection content                                                                                                                                                                                                                                                                                                                                                              |
| `media`         | `images`                        | `[url, …]` (max 5, `[0]` = main)                                                                                                              | Collection gallery                                                                                                                                                                                                                                                                                                                                                                                 | Header image gallery                                                                                                                                                                                                                                                                                                                                                                      |

---

### Image alt text (derived, not stored)

The store keeps only URLs for collection photos, so alt text is built at render time by
`lib/cabinets/image-alt.ts`: the named `media.door_image` / `media.kitchen_image` slots (and each
finish's pair) become "<Collection> [<Finish>] cabinet door sample" / "Kitchen with <Collection>
[<Finish>] cabinets"; anything else in `media.images` is told apart by its file name
(`_Construction`, `_Features`, `_Specifications` → diagram / chart / sheet). Keep those words in new
file names, or the image falls back to "<Collection> cabinets". Product photos use the store's own
image alt text, else the product name.

## On PRODUCTS (not categories)

Two metafields live on **product** resources (`/v3/catalog/products/{id}/metafields`), seeded by
[scripts/cabinets_pilot.py](../scripts/cabinets_pilot.py):

| namespace  | key               | value shape                                                                                                                           | Purpose                                                                                                                                                                                                                            |
| ---------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `merch`    | `program_sibling` | `{product_id, name}`                                                                                                                  | The other-program twin (RTA product ↔ its Assembled product) for the PDP program toggle                                                                                                                                            |
| `features` | `grid`            | `{layout?: 'tiles'\|'rows', headline, description, features:[{image,title,text,bullets?}], stepsTitle?, steps?:[{image,title,text}]}` | PDP feature section: 3-column tiles under "Highlights" (default) or Amazon-style alternating text/picture rows under the authored headline, plus optional numbered steps (custom door, `scripts/live/set-custom-door-features.py`) |

These are the product-level counterpart to the category metafields above; the category seeder does
not touch them.

> **`merch.program_sibling` — deferred / future work.** It links a product to its twin in the other
> program (e.g. _Avon RTA Wall Diagonal Corner_ #14314 ⇄ _Avon Assembled Wall Diagonal Corner_
> #14386 — the same cabinet as an RTA product and an Assembled product, two separate BigCommerce
> products with two IDs). Its intent is a **PDP "program toggle"**: on the RTA product page, a
> shopper clicks "Want it pre-assembled?" and jumps to the Assembled product (and vice-versa).
>
> Current status (as of this writing): the data is **written** (the pilot script auto-links RTA↔Assembled
> pairs by matching product names) and shown **view-only** in the admin product editor, but **nothing
> on the storefront consumes it yet** — the PDP toggle component is not built. So it is staged data
> awaiting a feature.
>
> When we build it, two follow-ups: (1) render the toggle on the PDP (reads this metafield), and
> (2) make the sibling link **editable** in the admin product editor (pick the twin by product
> search) so a new product pair can be linked without the API/name-matching script. Until then, new
> pairs are linked via `scripts/cabinets_pilot.py` (name-matched) or the API.

### Field-source map (code)

- Read/write on collections: [lib/cabinet-admin/collection-shape.ts](../lib/cabinet-admin/collection-shape.ts)
- Read/write attribute master-lists: [lib/cabinet-admin/attributes-shape.ts](../lib/cabinet-admin/attributes-shape.ts)
- Storefront reads: [lib/cabinets/cabinet-collection.ts](../lib/cabinets/cabinet-collection.ts)
  (collection detail) and [lib/cabinets/cabinet-lines-data.ts](../lib/cabinets/cabinet-lines-data.ts)
  (shop-listing cards + program-wide FAQ).

---

## Reconciliation notes (important for a clean rebuild)

- **`merch.line` / `merch.door_style` / `merch.default_finish` are legacy.** The current model drives
  Line from `spec.product_line_id`, Construction from `spec.construction_id`, and default finish from
  `spec.default_color_id` — all resolved against the 863 master lists. The storefront falls back to
  the `merch.*` free-text only when no `spec` selection exists. On a fresh live rebuild you can skip
  `merch.info` entirely and author everything via `attributes` + `spec.info`.
- **`content.overview` replaces the native category Description** for cabinet collections — don't
  author long copy in both places.
- The native BC category `description` is no longer rendered on cabinet collection pages.

## HTML trust boundary

`content.*` is rendered directly via `dangerouslySetInnerHTML` (no sanitizer), because it is authored
only through the Google-auth + EK-allowlist admin panel — the same trust boundary as the native BC
category description the platform already renders raw. If content authoring is ever opened to
untrusted users, add server-side sanitization at the render sites (cabinet-collection-header,
cabinet-specs).

## Specifications written into the description (29 Nov 2026)

EK's team writes a `Specifications:` block into product descriptions, one `Key: Value` bullet per
line (679 of 703 Avon products; appliances use `<p>Specifications:</p><ul><li>Key: Value</li></ul>`).
The product page lifts that block out of "About this item" and shows it as rows in the Product
Information table, after SKU and weight and before the custom fields; a custom field whose name
matches a lifted key (Product Type) is not repeated, `Program` is never shown there, and snake_case
field names read as words (`door_shelf_drawer` → "Door / shelf / drawer"). A redundant
`About this item:` heading inside the prose is dropped. Parser: `lib/products/description-specs.ts`.
Rules for writers: keep the heading text exactly `Specifications:` (bold or its own paragraph) and
one `Key: Value` per bullet; the block must be the last thing in the description.
