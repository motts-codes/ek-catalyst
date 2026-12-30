'use client';

import { clsx } from 'clsx';
import { useEffect, useState } from 'react';

import { holidayStatus, type ShowroomClosure } from '~/lib/pages/showroom-closures';
import { type Hours, openStatus } from '~/lib/pages/showrooms';

interface Props {
  name: string;
  slug: string;
  hours: Hours[];
  /** Holiday and one-off closures that cover this showroom. */
  closures?: ShowroomClosure[];
}

// The hero's eyebrow pill for a showroom: "NEW LONDON, CT" on white, turning green and reading
// "NEW LONDON | OPEN" while the showroom is open (Connecticut time, checked every minute). While
// closed for a holiday it reads "NEW LONDON | OPENS TUE, JAN 5" on white, so nobody has to scroll
// to the hours box to learn the doors are shut; before opening time the same slot says "OPENS 9 AM".
const NO_CLOSURES: ShowroomClosure[] = [];

export function ShowroomStatusPill({ name, slug, hours, closures = NO_CLOSURES }: Props) {
  const [status, setStatus] = useState<{ open: boolean; label: string } | null>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();

      setStatus(openStatus(hours, now, holidayStatus(closures, { slug, hours }, now)));
    };

    update();

    const timer = window.setInterval(update, 60_000);

    return () => window.clearInterval(timer);
  }, [hours, closures, slug]);

  const open = status?.open === true;
  const opens = !open && status?.label.startsWith('Opens') ? status.label : null;

  return (
    <p
      className={clsx(
        'mb-5 inline-flex w-fit items-center gap-2 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors duration-300 motion-reduce:transition-none',
        open ? 'bg-[#2dff2d] text-black' : 'bg-white text-foreground',
      )}
    >
      {open || opens != null ? (
        <>
          {name}
          <span
            aria-hidden
            className={clsx('h-3 w-px', open ? 'bg-black/40' : 'bg-foreground/30')}
          />
          {open ? (
            <span>
              <span className="sr-only">is </span>Open<span className="sr-only"> now</span>
            </span>
          ) : (
            <span>
              <span className="sr-only">is closed, </span>
              {opens}
            </span>
          )}
        </>
      ) : (
        `${name}, CT`
      )}
    </p>
  );
}
