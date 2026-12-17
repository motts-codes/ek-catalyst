// A listing that stands for one slice of a product's variants. The interior door core pages
// (Slab Doors › Solid Core, Pre-Hung Doors › Hollow Core…) list products whose "Choose Your Core"
// option spans both cores, so the card prices the core the page is about and its link opens the
// PDP on that core. Keyed by category path (docs/INTERIOR-DOORS.md).

export interface VariantScope {
  /** Option display name as typed in BigCommerce. */
  option: string;
  /** Value label as typed in BigCommerce. */
  value: string;
}

const DOOR_CORE_PATH =
  /^\/doors\/interior-doors\/(?:slab-doors|pre-hung-doors)\/(hollow-core|solid-core)\/?$/;

const CORE_LABEL: Record<string, string> = {
  'hollow-core': 'Hollow Core',
  'solid-core': 'Solid Core',
};

export function variantScopeForPath(path: string | null | undefined): VariantScope | undefined {
  const slug = path ? DOOR_CORE_PATH.exec(path)?.[1] : undefined;
  const value = slug ? CORE_LABEL[slug] : undefined;

  return value ? { option: 'Choose Your Core', value } : undefined;
}
