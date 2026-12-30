import 'server-only';

import { parseClosures, type ShowroomClosure } from '~/lib/pages/showroom-closures';

import { CABINETS_PARENT_CATEGORY_ID } from './collection-shape-const';
import { listMetafields, upsertMetafield } from './metafields-api';

// Showroom closures (holidays, one-off closed days) — one metafield on the Cabinets parent
// (showrooms.closures). Read here with the management API for the admin; visitors read the same
// metafield through the storefront API in lib/pages/showroom-closures-data.ts.

export async function readShowroomClosures(): Promise<ShowroomClosure[]> {
  const mfs = await listMetafields('categories', CABINETS_PARENT_CATEGORY_ID);

  return parseClosures(mfs.find((m) => m.namespace === 'showrooms' && m.key === 'closures')?.value);
}

export async function writeShowroomClosures(closures: ShowroomClosure[]): Promise<void> {
  const rows = parseClosures(JSON.stringify(closures));

  await upsertMetafield(
    'categories',
    CABINETS_PARENT_CATEGORY_ID,
    'showrooms',
    'closures',
    rows.length > 0 ? JSON.stringify(rows) : '',
  );
}
