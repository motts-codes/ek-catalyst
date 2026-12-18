# Siding

Built 18 Dec 2026 from EK's `EKFO_Siding_Stock_Products.xlsx` (Stock Products / Special Order
Siding / Stone Veneer / Notes) and the two-page `EKFO Siding Flyer.pdf`. Not deployed.

## What is a product and what is not

- **In stock, buyable:** one live product, **Concord D4 Vinyl Siding** (id 75052, SKU `COND4`,
  `/concord-d4-vinyl-siding/`), $99.99 per square (100 sq ft), Color swatch option 182753 with three
  variants carrying EK's SKUs: Snow White `COND4WHITE` (value 1239362), Dover Gray `COND4DOVER`
  (1239363), Sage `COND4SAGE` (1239364). Available, no inventory tracking, weight 1 lb (placeholder,
  pickup only), Catalyst channel 1908757 only. Custom fields: Line / Profile / Thickness / Texture /
  Coverage / Packaging / Availability, `__price_unit = square` (price shows "$99.99 / square") and
  `Shipping = Pick up in Bristol within 48 hours` (the delivery line). Images are generated lap-siding
  renders per color (`public/images/pages/siding/stock-*.webp`, script in the session scratchpad)
  until EK sends photos. Created by `scripts/live/create-siding-product.py` (dry run by default;
  refuses if any of the four SKUs exists).
- **Category:** tree-3 top-level **Siding 908**, `/siding/`. The code page keeps that URL
  (`CODE_OWNED_PATHS` in `proxies/with-routes.ts`), so the category only files the product and gives
  the PDP its breadcrumb. `/siding` is in `PICKUP_ONLY_PREFIXES` (lib/delivery/delivery-message.ts).
  **Tick Siding in Category Access for Retail (7) and Guest (41)**; until then the storefront
  returns null for the product and the page's Buy links 404.
- **Special order, information only:** the six lines × 26 colors (142 combinations in the
  workbook) and the five Evolve stone veneer styles. No products, no prices. Every grid cell and
  stone card links to the quote form pre-filled (`/siding?line=…&color=…#quote`), beside the phone
  and the Bristol outlet.

## Page `/siding` (`app/[locale]/(default)/siding/page.tsx`)

Red hero (no buttons, Arun 18 Dec) + points › **In stock now** (three color cards, live price from the catalog with the
workbook price as fallback, Buy now → PDP with the color preselected `?182753=<valueId>`) ›
**Special order** color × line grid (`vibes/soul/sections/siding-color-grid`, the flyer's layout:
Classic / Premium groups, swatch chips, lead time per cell, eye icon = on the wall in Bristol,
"—" = not offered, sticky color column on phones) › **The lines** table (profile / thickness /
texture, MinimalTable) › **Evolve stone veneer** cards (photo cropped from the flyer, size range,
lead time, special-order flag, colors) + the five stone color chips › **How much do you need**
(four steps + formula) › quote form (`siding-quote` lead, fields name / email / phone / zip /
line select / color / squares / notes) › red box (call option 2, directions) › fine print.

Data lives in `lib/siding/siding-content.ts` (generated from the merged workbook + flyer; the
flyer gives the "on wall" marks, the workbook which combinations exist and their lead time) and
`lib/siding/stock-price.ts` (the live price query).

## PDP gallery

BigCommerce lists a variant's own image beside the product-level gallery, so a colour selection
showed four thumbnails. `lib/products/variant-gallery.ts` opts product 75052 into a one-picture
gallery: the selected variant's image is the whole gallery (the three product-level images stay
for cards and search). Add other one-image-per-colour products to the same set.

## Nav and hubs

Building Materials › Siding: In-Stock Siding (/siding) and Special Order & Stone Veneer
(/siding#special-order). The Building Materials page's siding row has four tiles into the page's
sections.

## Owed by EK

- Product photos for the three stock colors (and any for the special-order lines).
- Real weight per square (1 lb placeholder).
- Pabbly webhook URL for the `siding-quote` form (LEAD_WEBHOOK_MAP) if not already set.
- The workbook notes older $12.00 per-piece records under the same stock SKUs in ExpressDB; EK
  to clean up on their side (nothing on the storefront reads them).
