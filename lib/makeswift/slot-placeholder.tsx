'use client';

import { useIsInBuilder } from '@makeswift/runtime/react';

// What an empty Slot shows while it is unfilled. Visitors see nothing. In the builder it is a
// dashed box so the slot can be clicked (to untick "Use fallback") and dropped onto; the box
// disappears as soon as something is placed inside.
export function SlotPlaceholder({ label }: { label: string }) {
  const inBuilder = useIsInBuilder();

  if (!inBuilder) return null;

  return (
    <div className="mx-auto my-3 max-w-screen-2xl px-4 @xl:px-6 @4xl:px-8">
      <div className="flex min-h-20 items-center justify-center rounded-xl border-2 border-dashed border-contrast-300 bg-contrast-100/60 px-4 text-center text-sm text-contrast-500">
        {label}: empty slot. Click it, untick “Use fallback” on the right, then drag a component in.
      </div>
    </div>
  );
}
