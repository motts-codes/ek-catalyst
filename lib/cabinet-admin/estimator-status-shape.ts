import 'server-only';

import { CABINETS_PARENT_CATEGORY_ID } from './collection-shape-const';
import { listMetafields, upsertMetafield } from './metafields-api';

// When the 10x10 prices were last recalculated on request, and by whom: one metafield on the
// Cabinets parent (estimator.status). The prices themselves are never stored; they are summed
// from the catalog (lib/estimator/live-prices.ts). The hourly background refresh leaves no trace
// anywhere, so this is the only timestamp the admin page can show.

export interface EstimatorStatus {
  /** ISO time of the last "Recalculate now". */
  recalculatedAt: string;
  /** Admin email that pressed it. */
  by: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export async function readEstimatorStatus(): Promise<EstimatorStatus | null> {
  const mfs = await listMetafields('categories', CABINETS_PARENT_CATEGORY_ID);
  const raw = mfs.find((m) => m.namespace === 'estimator' && m.key === 'status')?.value;

  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isRecord(parsed) || !str(parsed.recalculated_at)) return null;

    return { recalculatedAt: str(parsed.recalculated_at), by: str(parsed.by) };
  } catch {
    return null;
  }
}

export async function writeEstimatorStatus(status: EstimatorStatus): Promise<void> {
  await upsertMetafield(
    'categories',
    CABINETS_PARENT_CATEGORY_ID,
    'estimator',
    'status',
    JSON.stringify({ recalculated_at: status.recalculatedAt, by: status.by }),
  );
}
