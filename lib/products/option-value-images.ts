// Pictures for option values that BigCommerce keeps as plain text (a "rectangles" modifier has
// no image field). When every value of an option has one, the PDP shows the values as picture
// tiles (image on top, name below, like Amazon's variation picker) instead of text pills.
// Keyed by product id, then the option's display name, then the value label as typed in BC.

export interface OptionValueImage {
  src: string;
  alt: string;
}

export type OptionValueImages = Record<string, Record<string, OptionValueImage>>;

const BY_PRODUCT: Record<number, OptionValueImages> = {
  // Custom cut-to-size slab doors (live product 75051, docs/CUSTOM-DOORS.md). EK renders,
  // 10 Dec 2026, padded to 4:3 on white in public/images/custom-doors.
  75051: {
    'Door or drawer front style': {
      'Flat Door': {
        src: '/images/custom-doors/option-flat-door.webp',
        alt: 'A tall flat slab door with a matching drawer front above it, in light oak',
      },
      'Flat Drawer': {
        src: '/images/custom-doors/option-flat-drawer.webp',
        alt: 'A wide flat slab drawer front in light oak',
      },
    },
  },
};

export function optionValueImagesFor(productId: number): OptionValueImages {
  return BY_PRODUCT[productId] ?? {};
}
