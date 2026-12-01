// Door-sample photos carry their own white margin, so the gallery and the contractor card fill
// the frame with them like a kitchen photo — padding them again would leave a small door
// floating in white (Arun, 1 Dec 2026: Eden / Madison samples "look smaller"). That holds for
// both sources: the renders EK supplies per colour
// (public/images/cabinets/doors/<collection>/<colour>.webp) and the store's own door-sample
// photos (…/DoorSamples/DS-DFS/<code> - <name>_DS_DFS.webp), which measure the same — 1500²,
// 12% margin at the sides and 19% top and bottom. Anything else that reaches the door slot (a
// crop with no margin) still fits with padding.
export const DOOR_RENDERS_PREFIX = '/images/cabinets/doors/';

const STORE_DOOR_SAMPLE = /_DS_DFS\.\w+(\?.*)?$/i;

export function doorHasOwnMargin(src: string | undefined): boolean {
  if (src == null) return false;

  return src.startsWith(DOOR_RENDERS_PREFIX) || STORE_DOOR_SAMPLE.test(src);
}
