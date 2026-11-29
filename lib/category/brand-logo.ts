import type { BrandTile } from './category-content';

// Every file in public/images/brands is trimmed edge to edge (no white or transparent margins), so
// the tile's caps (see BrandTiles) size each mark by its own shape. Very flat wordmarks are
// width-limited and read lighter than square marks held at the height cap, so they get a small
// optical nudge here; anything else sits at 1. Keyed by file name, shared by every brand-row builder.
const LOGO_SCALE: Record<string, number> = {
  'frigidaire.svg': 1.12,
  'hartson-kennedy.png': 1.12,
  'samsung.svg': 1.08,
  'maytag.svg': 1.08,
  'rev-a-shelf.png': 1.05,
  'amana.svg': 1.05,
  'haier.svg': 0.92,
};

// The logo object for a brand tile. `src` is a path under /images/brands, or the bare file name.
export function brandLogo(src: string, name: string): NonNullable<BrandTile['logo']> {
  const path = src.startsWith('/') ? src : `/images/brands/${src}`;
  const file = path.slice(path.lastIndexOf('/') + 1);
  const scale = LOGO_SCALE[file];

  return { src: path, alt: `${name} logo`, ...(scale != null ? { scale } : {}) };
}
