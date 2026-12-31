import { Slot as MakeswiftSlot } from '@makeswift/runtime/next';

import { getComponentSnapshot } from './client';
import { SlotPlaceholder } from './slot-placeholder';

// A Makeswift slot on a code page. With a `fallback` it is a replace-this-band slot (the band
// shows until marketing unticks "Use fallback" and drops something in). Without one it is an
// insertion point: nothing on the live site, a dashed drop box in the builder.
export async function Slot({
  snapshotId,
  label,
  fallback,
}: {
  snapshotId: string;
  label: string;
  fallback?: React.ReactNode;
}) {
  const snapshot = await getComponentSnapshot(snapshotId);

  return (
    <MakeswiftSlot
      fallback={fallback ?? <SlotPlaceholder label={label} />}
      label={label}
      snapshot={snapshot}
    />
  );
}
