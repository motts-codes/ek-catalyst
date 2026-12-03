# Structured data (JSON-LD)

Built 3 Dec 2026 from the SEO team's `Express_Kitchens_Schemas.docx` brief. That document audits
the old Stencil site and proposes Handlebars/Microdata; here the same ideas are JSON-LD, emitted by
server components in `components/seo/` with helpers in `lib/seo/schema.ts`. Every absolute URL comes
from `getSiteBaseUrl()` (`lib/seo/canonical.ts`): the preview's own host on Vercel previews, else
the channel's URL in BigCommerce, the same source the canonical tags use.

## What each page emits

| Where | Nodes | Component |
| --- | --- | --- |
| Every page (root layout) | `OnlineStore` (`/#organization`) + `WebSite` (`/#website`) | `SiteSchema` |
| Every page with a trail | `BreadcrumbList` (positions from 1, absolute items, 2+ steps only) | `BreadcrumbSchema`, mounted in `page-kit/page-breadcrumbs.tsx`, `CategoryBreadcrumbs`, and the PDP |
| Home | `WebPage` about the business | `WebPageSchema` |
| About / Contact | `AboutPage` / `ContactPage` about the business | `WebPageSchema` |
| Category pages | `CollectionPage` + `ItemList` of the page's products; cabinet collections add `ProductGroup` with the build features | `WebPageSchema`, `CollectionSchema` (category page) |
| Product pages | `Product` (`<url>#product`) with absolute url/brand/image, `Offer` with `price`/`priceCurrency` (or `AggregateOffer` for a range), schema.org availability URLs; **no Offer on quote-only countertops**; reviews on the same `@id` | `ProductSchema`, `ProductReviewSchema` |
| Product pages with 2+ variants (closets, windows, appliances…) | `ProductGroup` (same `@id`) with `productGroupID` (base sku), `variesBy` (`schema.org/size`, `schema.org/color` by option name) and `hasVariant`: one `Product` per variant with its own sku, image, `size`/`color`, `Offer` (price, stock) and the URL that opens the page on it (`?<optionId>=<valueId>`, the picker's own query string). Variants come from `getProductVariantsForSchema` (page-data), a separate light query. | `ProductSchema` |
| Showroom directory | `CollectionPage` + `ItemList` of the six showrooms | `WebPageSchema` |
| Showroom detail | `HomeAndConstructionBusiness` (`/showrooms/<slug>#location`): address, phone, geo, `openingHoursSpecification` from the hours table, `parentOrganization` → business. No aggregateRating. | `ShowroomSchema` |
| How-to videos, Testimonials | one `VideoObject` per YouTube embed (upload date + duration from `lib/pages/video-meta.ts`) | `VideoListSchema` |
| Any rendered FAQ | `FAQPage` from the displayed items (unchanged, pre-existing) | `FaqSchema` |

Business identity (`lib/seo/schema.ts`): name, main line +1-860-247-1000, postal address **18 Main
Street, Bristol, CT 06010** (Arun, 3 Dec 2026), logo `/images/brand/ek-logo-nav.svg`, founding
year 1916, the six social profiles the live site already lists.

## Guard rails

- `components/seo/*` import `server-only`. The page-kit index is bundled for the browser (Makeswift
  client components import it), so `PageBreadcrumbs` lives in its own module,
  `page-kit/page-breadcrumbs.tsx`, and `Actions` in `page-kit/actions.tsx` for client use.
- Values are serialized with `<` escaped (`serializeJsonLd`), so review text cannot close the
  script tag.
- A video without a `VIDEO_META` row gets no VideoObject. Add the row (upload date, seconds, title
  from YouTube) when adding a video.

## Deliberately not done (from the brief)

- Blog / BlogPosting / HowTo: the SEO team handles the blog; Google retired HowTo rich results.
- Promotions `Product`/`AggregateOffer`: the stale zero-price offers were a Stencil problem; the
  brief itself finds no qualifying offer set.
- Homepage `ItemList` of navigation links: no search benefit.
- Stencil-only fixes (duplicate Organization/WebSite nodes, malformed FAQ script, review title
  holding an email): not present on this build.

Note: Google shows FAQ rich results only for government/health sites since 2023, so `FAQPage` is
for consistency and AI readability, not stars.

## Checking

```
curl -sL https://<host>/<path> | python3 scripts/ldjson-summary.py /<path>
```

or paste the URL into Google's Rich Results Test / the Schema Markup Validator.

## Sitemap, canonicals and share tags (3 Dec 2026)

- **Sitemap**: `/sitemap.xml` is an index of this site's own children: `/sitemaps/pages.xml`
  (the code pages, from `lib/seo/page-meta.ts` plus `EXTRA_CODE_PAGES` in `lib/seo/sitemap.ts`)
  and `/sitemaps/<type>-<n>.xml`, which are BigCommerce's product / category / brand / news
  sitemaps for the channel with every URL re-hosted on the site's base URL. BigCommerce keeps the
  catalogue lists current; nothing here enumerates products. Children are cached for an hour.
  A new code page that is not in `PAGE_META` must be added to `EXTRA_CODE_PAGES`.
- **Canonicals**: `pageMeta()` and `codePageMeta()` add a canonical relative to the layout's
  `metadataBase` (the preview host on previews, the channel URL in production).
- **Share tags**: `lib/seo/social.ts` → `socialMeta()` gives a page og:type, og:site_name,
  og:url, og:image and a `summary_large_image` Twitter card. og:title / og:description are not
  set there: Next fills them from the page's title and description. The default image is
  `public/images/og-default.jpg` (1200x630, home hero crop); products use their photo at
  1200x1200, blog posts their thumbnail at 1200x630 as `article`.
- **Blog images**: `rewriteWysiwygContentUrls` also rewrites absolute `expresskitchens.com`
  asset URLs to the CDN; `/product_images/*` redirects (308) to the CDN as a safety net.
- **Product availability**: `schemaAvailability()` in the product schema follows inventory
  (OutOfStock / BackOrder / PreOrder / InStock), the same source as the PDP badge.

## Blog (3 Dec 2026)

- **Post pages**: BreadcrumbList, WebPage and a `BlogPosting` (components/seo/blog-schema.tsx)
  with headline, the SEO description or the post's summary, the thumbnail at 1200px,
  `datePublished` (BigCommerce has no modified date, so none is claimed), author as a Person when
  the post names one else the business, publisher = the business node, `mainEntityOfPage` = the
  page's WebPage id, `isPartOf` = the Blog node, tags as keywords.
- **Index** (`/blog`, tag and page views too): BreadcrumbList, CollectionPage with the listed
  posts as its ItemList, and a `Blog` node whose `blogPost` entries reuse the post pages' ids.
- To change what a post says, edit it in BigCommerce (title, summary, thumbnail, author, tags);
  the markup reads the same fields the page shows.

## Offers and site search (3 Dec 2026)

- **priceValidUntil** is set on sale-priced Offers only (sale price present, or price below base
  price): `SALE_PRICE_VALID_UNTIL` in lib/seo/schema.ts, the end of the current promotional
  period (2026-12-31). Move it forward each period; a past date hides the price in results.
  Regular prices carry no date, because BigCommerce holds none and nothing should be invented.
- **SearchAction** on the WebSite node points at `/search?term=`. Google retired the sitelinks
  search box in 2024, so this is for completeness and other engines.
- **/cabinets hub and brand pages** (3 Dec 2026): BreadcrumbList + CollectionPage (the collections,
  or the brand's products on the page, as the ItemList). Brand pages also show the trail
  Home > Brands > brand.
- **Collection ProductGroup offers**: an AggregateOffer with the lowest and highest price on the
  page and the collection's total count. Note the lowest is often the door sample, which sits in
  the listing.
- **Variant Offers** carry priceValidUntil when that variant is on sale (same rule as the parent).
