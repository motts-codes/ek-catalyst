# Cabinet collection URLs: one per program

Since 3 Dec 2026 (SEO team's request) a cabinet collection has one URL per program it sells in:

    /cabinets/assembled-cabinets/avon
    /cabinets/rta-cabinets/avon

Nothing changed in BigCommerce. Both are the one tree-3 category (`/cabinets/avon/`) seen
through a program; the per-program data (10x10 price, lead time, how it's built, specs, FAQ,
sample) was already on that category.

## How it works

- `lib/cabinets/collection-url.ts` builds and parses the paths (`collectionProgramPath`,
  `collectionHref`, `parseCollectionProgramPath`, `programListingPath`).
- `proxies/with-routes.ts` turns a program path into the category path plus `?program=` for the
  normal BigCommerce route lookup, and marks the request with the `x-ek-collection-route` header.
  `proxies/with-intl.ts` merges (not replaces) the request-header override list so that header
  survives the chain.
- The category page (`resolveListingPath`) redirects with 308: the bare `/cabinets/avon` and the
  old `?program=` form go to the program path; a program the collection does not sell goes to the
  one it does (Prism, Euro Value, Rochelle, Brunswick are assembled-only); a program path on a
  non-collection is a 404. Every link the page builds on itself (filters, finish, switch, schema
  ids, the current breadcrumb) uses the program path, and the canonical / og:url name it.
- Meta per program: the collection category can carry `seo.title_assembled`, `seo.title_rta`,
  `seo.description_assembled` and `seo.description_rta` metafields; the page uses them first.
  Without a per-program title it prefixes the program to the category's title ("RTA Avon White
  Shaker Kitchen Cabinets"); without a per-program description it uses the category's.
  `scripts/live/set-category-meta.py --program-meta` seeded the descriptions on 3 Dec 2026
  (53: one per program each collection sells in); titles are left to the prefix until the SEO
  team wants their own. Edit via the script or the API (category metafields have no control
  panel UI); the cabinet-admin editor is the place to add a field if EK wants self-service.
- Breadcrumb: Home > Cabinets > Assembled Cabinets (the listing page) > Avon.
- Sitemap: `expandCollectionUrls` replaces BigCommerce's one category entry per collection with
  the program URLs the listings carry; inactive / unpriced collections are left out.
- Redirect map: `docs/redirects/*.csv` destinations are the program paths.

## Not changed

- Colour is still `?finish=` with the canonical on the program page (the SEO team's per-colour
  URLs were declined: hundreds of near-duplicate pages).
- `/mykitchen/cabinets/{program}/{collection}` (the explainers) are unchanged.

Revert point: git tag `backup/pre-program-routes-2026-12-03`.
