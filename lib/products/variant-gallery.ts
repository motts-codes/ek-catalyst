// Products whose gallery is one picture per colour: the selected variant's own image is the
// whole gallery, and the product-level images (one per colour, there so cards and search have a
// picture) are not shown as extra thumbnails beside it. Opt-in by product id; everything else keeps
// the variant image followed by the full gallery (a cabinet's kitchen photos still apply).
const VARIANT_ONLY_GALLERY = new Set<number>([
  // Concord D4 vinyl siding (docs/SIDING.md): three colour renders, one per variant.
  75052,
]);

export const hasVariantOnlyGallery = (productId: number): boolean =>
  VARIANT_ONLY_GALLERY.has(productId);
