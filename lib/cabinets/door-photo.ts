// Door-sample photos come two ways. The store's own crops are tight (the two panels edge to edge),
// so the gallery and the contractor card fit them with padding. The renders EK supplies per
// colour (public/images/cabinets/doors/<collection>/<colour>.webp, from 1 Dec 2026) carry their
// own white margin, so those fill the frame like a kitchen photo — padding them again would
// leave a small door floating in white.
export const DOOR_RENDERS_PREFIX = '/images/cabinets/doors/';

export function doorHasOwnMargin(src: string | undefined): boolean {
  return src?.startsWith(DOOR_RENDERS_PREFIX) ?? false;
}
