// Variants that exist on a BigCommerce product but are not for sale on this storefront, by the
// variant SKU. The products belong to the Stencil store too, so the variants cannot be removed
// there; the PDP drops them (and any option value only they used) and the card prices the rest.

interface OptionValueLike {
  entityId: number;
}

interface OptionLike {
  entityId: number;
  values?: { edges: Array<{ node: OptionValueLike }> | null } | null;
}

interface VariantLike {
  sku: string;
  productOptions: { edges: Array<{ node: OptionLike }> | null };
}

interface PrunableProduct {
  variants: { edges: Array<{ node: VariantLike }> | null };
  productOptions: { edges: Array<{ node: OptionLike }> | null };
}

// KBP interior doors (live products 74949–74962, docs/INTERIOR-DOORS.md). EK's sheet and
// lookbook (Dec 2026) list no 24 in. door and no 28 in. hollow-core 2-Panel Shaker; the
// variants exist in BigCommerce at off-list prices and stay hidden here.
const DOOR_WIDTHS_OFF_SHEET: Record<number, string[]> = {
  74949: ['IHC1S2480', 'ISC1S2480'],
  74950: ['IHC1S2480', 'ISC1S2480'],
  74951: ['IHC2Q2480'],
  74952: ['IHC2Q2480'],
  74953: ['IHC2S2480', 'IHC2S2880'],
  74954: ['IHC2S2480', 'IHC2S2880'],
  74955: ['ISC3C2480'],
  74956: ['ISC3C2480'],
};

// A door SKU stem covers both hands and the product's build: IHC1S2480 → IHC1S2480LS/RS (slab
// product) or IHC1S2480LP/RP (pre-hung product).
const doorSkus = (stems: string[]) =>
  stems.flatMap((stem) => ['L', 'R'].flatMap((hand) => [`${stem}${hand}S`, `${stem}${hand}P`]));

const BY_PRODUCT: Record<number, ReadonlySet<string>> = Object.fromEntries(
  Object.entries(DOOR_WIDTHS_OFF_SHEET).map(([id, stems]) => [
    Number(id),
    new Set(doorSkus(stems)),
  ]),
);

const NONE: ReadonlySet<string> = new Set();

export function hiddenVariantSkus(productId: number): ReadonlySet<string> {
  return BY_PRODUCT[productId] ?? NONE;
}

function pruneOption<O extends OptionLike>(
  option: O,
  variantOptionIds: ReadonlySet<number>,
  usedValueIds: ReadonlySet<number>,
): O {
  const edges = option.values?.edges;

  if (!variantOptionIds.has(option.entityId) || option.values == null || edges == null) {
    return option;
  }

  const pruned: O = {
    ...option,
    values: {
      ...option.values,
      edges: edges.filter((edge) => usedValueIds.has(edge.node.entityId)),
    },
  };

  return pruned;
}

// The product without its hidden variants, and without the option values no remaining variant
// uses. Options that are not part of the variants (modifiers) are left alone. A missing product
// passes through, so the caller's not-found check stays where it was.
export function pruneHiddenVariants<T extends PrunableProduct>(
  product: T | null,
  productId: number,
): T | null {
  const hidden = hiddenVariantSkus(productId);

  if (product == null || hidden.size === 0 || product.variants.edges == null) return product;

  const kept = product.variants.edges.filter((edge) => !hidden.has(edge.node.sku));

  if (kept.length === product.variants.edges.length) return product;

  const variantOptionIds = new Set<number>();
  const usedValueIds = new Set<number>();

  kept.forEach((edge) => {
    (edge.node.productOptions.edges ?? []).forEach(({ node: option }) => {
      variantOptionIds.add(option.entityId);
      (option.values?.edges ?? []).forEach((value) => usedValueIds.add(value.node.entityId));
    });
  });

  const pruned: T = {
    ...product,
    variants: { ...product.variants, edges: kept },
    productOptions: {
      ...product.productOptions,
      edges: (product.productOptions.edges ?? []).map((edge) => ({
        ...edge,
        node: pruneOption(edge.node, variantOptionIds, usedValueIds),
      })),
    },
  };

  return pruned;
}
