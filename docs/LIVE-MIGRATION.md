# Live-store migration checklist (sandbox → live Catalyst store)

Everything the sandbox storefront needs in order to run against the **live BigCommerce store**.
The code is store-agnostic; the work is **catalog data + metafields**, then configuration, then a
deploy. Work top to bottom. Tick each box.

Companion docs: [CABINET-REPLICATION.md](CABINET-REPLICATION.md) (cabinet feature in depth),
[CABINET-METAFIELDS.md](CABINET-METAFIELDS.md) (field schema), [CABINET-FACETS.md](CABINET-FACETS.md)
(facet setup), [BIGCOMMERCE-SETUP.md](BIGCOMMERCE-SETUP.md) (store gotchas),
[DEPLOYMENT.md](DEPLOYMENT.md) (how deploys work).

---

## 0. What moves, and how

| Layer                                                                           | Moves by                                                    | Effort                            |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------- |
| Code (pages, sections, nav config, footer config, admin panel)                  | Deploying this repo with live env vars                      | Low — one constant to change (§3) |
| Design (theme tokens, layout, fonts)                                            | Same — it is all in the repo                                | None                              |
| Makeswift content (edited slots, header/footer overrides, Makeswift-only pages) | Reuse the same Makeswift site key, or rebuild on a new site | None if the key is reused         |
| **Catalog structure** (categories, channel assignment)                          | Created in the live store                                   | **Main work**                     |
| **Metafields + custom fields** (cabinet content, PDP content, badges, delivery) | Seed scripts + admin panel + control panel                  | **Main work**                     |
| Store settings (facets, stock display, reviews)                                 | Control panel                                               | Low                               |
| Redirects / SEO                                                                 | next.config redirects + BigCommerce redirects               | Low                               |

---

## 1. Live store prerequisites

- [ ] **Channel + category tree.** The Catalyst channel must have its **own category tree**; every
      category the storefront shows must live in **that tree** (see BIGCOMMERCE-SETUP §1). Note the
      tree id.
- [ ] **Products assigned to the channel.** Products not assigned to the channel silently return
      nothing (BIGCOMMERCE-SETUP §2). **Decision 8 Nov 2026: no sandbox products are copied to the live
      store.** Arun adds the live products into the tree-3 categories (docs/LIVE-CATEGORY-IDS.md) and
      assigns the Catalyst channel; scripts only post-process those products per category.
- [ ] **Category paths match the nav/footer config.** The storefront links to these paths, so the
      live categories need the same URLs (or update the configs): - `/cabinets` (Cabinets parent), `/cabinets/<collection>` (Avon, Dover, …) - `/closets`, `/appliances`, `/windows` - Later: `/countertops`, `/bath`, `/siding`, `/doors`, `/kitchen/sinks`, `/kitchen/faucets`,
      accessories subcategories — currently `#` in [menu-config.ts](../lib/navigation/menu-config.ts)
      and [footer-config.ts](../lib/navigation/footer-config.ts); fill in as the pages exist.
- [ ] **Tokens.** Store hash, Storefront API token (plus unauthenticated token), a management
      API token with **read + write** on `/v3/catalog` (used as `CATALYST_ACCESS_TOKEN` by the
      seed scripts and the cabinet admin panel), and the app client id/secret if customer login is used.

---

## 2. Catalog data — the main work

### 2a. Cabinets (categories + metafields)

- [ ] Create the **Cabinets parent** and one **child category per collection** (Avon, Dover, …) in
      the channel's tree. Note every id.
- [ ] (Arun) Add each collection's live products (RTA and Assembled variants, accessories) to its category
      **and** to the channel.
- [x] Set the **`Program` product custom field** (`Assembled` / `RTA`, both for the shared
      accessories) per collection from its two tree-1 categories, then mirror both into the tree-3
      collection + channel (Avon done 29 Nov 2026: 662 products in 809 + channel, 701 Program fields; the B12 pilot
      verified both program views on /cabinets/avon first):
      `python3 scripts/live/set-cabinet-program.py --assembled 430 --rta 290 --apply`
      `python3 scripts/live/assign-tree1-products.py --parent 430 --parent3 809 --self --apply` (and 290).
      The Program facet is enabled on channel 1908757 (swapped for `__sale_text`; the channel is at
      BigCommerce's 12-filter cap, so Cabinets Width needs another swap). The index takes ~2 minutes
      to pick up a new product or facet.
- [x] **Prism lines (all seven done 30 Nov 2026).** Each colour is its own tree-1 category, so every
      product also gets `Product Finish` = the master-list colour name (`set-cabinet-finish.py`),
      `Program=Assembled` (`set-cabinet-program.py --assembled <cat> --rta 0`) and the mirror into the
      tree-3 collection (`assign-tree1-products.py --parent <cat> --parent3 <coll> --self`), one
      colour category per command. Totals (storefront shows these minus the already-hidden touch-up
      kits / hidden SKUs): Avon 846 = 3,270; Beacon Hill 847 = 2,490; Cambridge 848 = 2,370;
      Derry 849 = 3,927; Edinburgh 850 = 4,077; Lexington 851 = 3,897; Mero 852 = 4,065. Audited
      afterwards: 0 products missing either field. Scripts are idempotent, so a dropped connection
      or killed run is just rerun.
- [x] **Star lines (twelve done 30 Nov 2026)**, Avon's recipe (Program from the Assembled + RTA
      tree-1 categories, then both mirrored into the collection). Products in the collection /
      visible on the storefront: Barcelona 810 743/599, Beacon Hill 811 472/471, Birmingham 812
      715/649, Cambridge 814 453/440, Derry Stratus 815 726/582, Dover 816 803/686, Dublin 817
      732/604, Edinburgh 818 731/595, LaSalle 840 717/646, Lexington 841 718/585, Mero 842 729/646,
      Northampton 844 774/751. Every storefront total and program split matched the fields exactly.
      **Brunswick 813 and Rochelle 855 are discontinued (Arun): not imported, collections stay
      `active: false`.** Still undecided: Quick Ship (7 categories), Euro Value / Euro Max, the
      one-product EMC categories.
- [x] **Euro Max Eden 819 and Madison 820 (30 Nov 2026)**, both programs: EM Eden 638 + EM Eden
      RTA 662 → 819 (658 products, 342/342), EM Madison 639 + EM Madison RTA 663 → 820 (560
      products, 466 visible, 245/245). Their "Order sample" products are hidden on the live store
      (69421 is fine; 69423 Madison is hidden). Lesson: BigCommerce's search can error for a
      minute or two right after a bulk category change, and Next caches that GraphQL error for the
      revalidate window; the collection index walk now retries uncached, falls back from price
      bands to a plain walk, and the page degrades (no size chips / plain search order) instead of
      failing.
- [x] **Euro Max Manhattan HG (30 Nov 2026)**: EM Manhattan HG 640 → 821, Assembled only,
      342 products (341 visible). EMC ignored (Arun: hidden on the live site). Brunswick /
      Rochelle discontinued.
      Per-colour kitchen renders (1 Dec 2026): six EK renders in `public/images/cabinets/kitchens/euro-max-manhattan-hg/`,
      written to `finishes.by_finish[*].kitchen_image` via `set-collection-finish-photos.py`; the gallery follows the colour pick.
- [x] **Rest of Euro Max + all Euro Value (30 Nov – 1 Dec 2026)**, Assembled only, 342 products
      each, same recipe (`set-cabinet-program.py --assembled <t1> --rta 0`,
      `assign-tree1-products.py --parent <t1> --parent3 <t3> --self`,
      `set-cabinet-color-hex.py --from-products <t3>`, verify): EM Manhattan PM 641→822
      (per-colour kitchen + door renders added 1 Dec 2026, nine colours, default Black),
      EM Tribeca A 642→823, B 643→824, C 644→825, EM Tribeca Shaker 664→826; EV Eden 652→827,
      EV Madison 653→828, EV Manhattan HG 654→829, EV Manhattan PM 655→830, EV Tribeca A 656→831,
      B 657→832, C 658→833, EV Tribeca Shaker 659→834. Every line verified storefront total =
      visible products, all Assembled. Open: **"Milky Way"** is a Color option value on the
      Tribeca A products (both programs) but is in neither the collections' colour lists nor the
      master list, so the page picker does not offer it — ask EK whether it is still sold. Quick
      Ship (7 categories) on hold until Arun confirms.
      Colour chips: the seven High Gloss colours had no hex in the master list (empty circles), so
      `set-cabinet-color-hex.py --from-products 821 --apply` copied the products' Color swatch hex.
      Do the same after every Euro Max / Euro Value import (those lines keep colour as a product
      option, not as separate products).
- [ ] Seed the **parent-level** metafields (attribute master-lists + program FAQ):
      `python scripts/seed-cabinet-metafields.py parent --category <cabinets-parent-id>`
- [ ] Seed each **collection's** metafields (pricing, delivery, spec selections, FAQ, content,
      gallery): `python scripts/seed-cabinet-metafields.py collection --category <id> --preset avon`
      — then replace the demo values with real content in `/cabinet-admin` (Collections tab).
- [ ] Seed the **product-level** metafields if you want them in bulk: `merch.program_sibling`
      (the RTA ↔ Assembled twin) and `pdp.features` via `scripts/cabinets_pilot.py` after editing its
      `LARAVEL` block and collection names. Otherwise author per product in `/cabinet-admin`
      (Products tab).
- [ ] Verify every field against the schema in CABINET-METAFIELDS.md — all writes must use
      `permission_set: write_and_sf_access` or the storefront cannot read them (the scripts do this).

### 2b. Every product (PDP + cards)

Custom fields the storefront reads on any product (all optional; absent = feature hidden):

- [ ] `__is_bestseller`, `__is_trending`, `__is_new` = `yes` → badges / pills on cards and PDP.
- [ ] `__sale` (percentage) → the "Up to N% off" disc on cards.
- [ ] `__fulfillment` → the delivery/pickup box in the PDP purchase panel.
- [ ] `__delivery` → the first trust-block row on the PDP ("Same Day Pickup") and the card line.
- [ ] `__bought_last_month` → "N bought in past month". Sandbox values are dummies; on live, wire
      the scheduled order tally described in [BOUGHT-COUNT-SYNC.md](BOUGHT-COUNT-SYNC.md) or leave
      the field empty (badge hides).
- [ ] Product metafields for rich PDP content: `features/grid`, `faq/list`,
      `product_info/features` (see PDP notes in CABINET-METAFIELDS.md §"On PRODUCTS").

Keep every double-underscore field: the PDP spec table filters them out on purpose.

### 2c. Store settings (control panel)

- [ ] **Search facets** — Program / Type / Door Style / Size / ADA per CABINET-FACETS.md. Which
      facets appear is a store setting, not code. Without the Program facet the collection grid
      can't be filtered by program.
- [ ] **Display stock levels** — required for the "In / Only N in stock / Out" PDP badge.
- [ ] **Reviews** enabled (rating on cards/PDP), **newsletter** enabled (footer form posts to the
      store's subscribe mutation).
- [ ] Store logo + social links (the footer reads both from store settings).

---

## 3. Code — the one constant

- [ ] `CABINETS_CATEGORY_ID` in [lib/cabinets/cabinet-lines-data.ts](../lib/cabinets/cabinet-lines-data.ts)
      **and** `CABINETS_PARENT_CATEGORY_ID` in
      [lib/cabinet-admin/collection-shape-const.ts](../lib/cabinet-admin/collection-shape-const.ts)
      → the live Cabinets parent id. Both must match. Collection ids are discovered automatically.
- [ ] `next.config.ts` redirects: the old `/cabinets/shop/*` redirects are `permanent: false`; flip
      to `true` (308) at launch. Add any legacy-URL redirects from the old site here or in
      BigCommerce.
- [ ] **Category URL map** (29 Nov 2026): every live category → Catalyst URL is in
      [redirects/category-redirects.csv](redirects/category-redirects.csv) (223 rows: 13 unchanged,
      185 redirect, 25 to decide); see [redirects/README.md](redirects/README.md). Decide the 25
      `review` rows, then load the redirects onto the Catalyst site at go-live. Product and brand
      URLs do not change.
- [ ] Nav/footer `#` placeholders → real paths as pages come online (see §1).

---

## 4. Environment (live deployment)

Server-only unless prefixed `NEXT_PUBLIC_`.

| Var                                                                             | Purpose                                                                   |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `BIGCOMMERCE_STORE_HASH`                                                        | Live store                                                                |
| `BIGCOMMERCE_CHANNEL_ID`                                                        | The Catalyst channel                                                      |
| `BIGCOMMERCE_STOREFRONT_TOKEN` / `BIGCOMMERCE_STOREFRONT_UNAUTHENTICATED_TOKEN` | Storefront GraphQL                                                        |
| `BIGCOMMERCE_ACCESS_TOKEN`                                                      | Management API (Catalyst core)                                            |
| `CATALYST_ACCESS_TOKEN`                                                         | Read + write management token for metafields (scripts + `/cabinet-admin`) |
| `BIGCOMMERCE_CLIENT_ID` / `BIGCOMMERCE_CLIENT_SECRET`                           | Customer login (if used)                                                  |
| `AUTH_SECRET` (+ `AUTH_TRUST_HOST=true` behind a proxy)                         | Session signing                                                           |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `EK_ADMIN_EMAILS`                 | `/cabinet-admin` Google sign-in + staff allowlist                         |
| `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` / `MICROSOFT_TENANT_ID`        | `/cabinet-admin` Microsoft 365 sign-in for EK staff (pending EK's app registration) |
| `MAKESWIFT_SITE_API_KEY`                                                        | Makeswift site (reuse the sandbox key to keep all edits)                  |
| `NEXT_PUBLIC_BIGCOMMERCE_CDN_HOSTNAME`                                          | Image CDN host                                                            |
| `DEFAULT_REVALIDATE_TARGET`, `TRAILING_SLASH`, `ENABLE_ADMIN_ROUTE`             | As in sandbox                                                             |
| Upstash / KV vars                                                               | Only if the KV logger / cache is used                                     |

- [ ] Google Cloud console: add `https://<live-domain>/api/admin-auth/callback/google` to
      Authorized redirect URIs and the bare domain to JavaScript origins.
- [ ] Makeswift: if reusing the site key, nothing to do — every slot, page and header/footer
      override carries over. If using a new site, the builder starts empty and every band shows its
      code fallback until re-edited.

---

## 5. Deploy and verify

- [ ] `pnpm exec catalyst project create` (or `link`) against the live store, then `pnpm run deploy`
      → a preview hostname. **Do not** repoint the channel yet (DEPLOYMENT.md §5–6).
- [ ] Home `/` and `/pro`: hero, tabs show live products, best-seller collection cards show live
      10×10 prices, footer newsletter posts successfully.
- [ ] `/cabinets/assembled-cabinets` and `/cabinets/rta-cabinets`: collection cards + program FAQ.
- [ ] Each collection `?program=assembled` and `?program=rta`: header, swatches, pricing, specs,
      assembly videos, FAQ, disclaimer; grid filters by Program.
- [ ] A cabinet PDP and a non-cabinet PDP (e.g. a window): badges, stock badge, fulfillment box,
      bought count, features grid, FAQ, related products.
- [ ] Category pages `/windows`, `/appliances`, `/closets`: filters, sort, breadcrumb, Makeswift
      top/bottom slots.
- [ ] Nav: every link resolves (no `#` on launch-critical items), mega-menus open, overflow "…"
      and mobile menu work, Homeowner/Pro switch persists.
- [ ] `/cabinet-admin`: sign in with an allowlisted account; a save round-trips and the collection
      page updates.
- [ ] Search, cart, checkout, account on the live channel.
- [ ] Then: `pnpm exec catalyst deploy --update-site-url` to repoint the channel, and flip the
      redirects to permanent.

---

## Order of operations (short form)

1. Channel tree + product channel assignment → 2. cabinet categories, `Program` custom field,
   metafield seeding, PDP custom fields → 3. store settings (facets, stock display) →
2. `CABINETS_CATEGORY_ID` + env vars + Google redirect URI → 5. preview deploy + verification →
3. repoint the channel, permanent redirects.
