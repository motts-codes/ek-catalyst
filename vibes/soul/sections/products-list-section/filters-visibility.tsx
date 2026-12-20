'use client';

import { clsx } from 'clsx';
import { Settings2 } from 'lucide-react';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { Button } from '@/vibes/soul/primitives/button';

const STORAGE_KEY = 'ek:filters-visible';
const ASIDE_ID = 'products-filters';

const FiltersVisibility = createContext<{ visible: boolean; toggle: () => void }>({
  visible: true,
  toggle: () => undefined,
});

// Desktop show/hide for the filters sidebar. Visible by default (search results start hidden);
// the choice is remembered in the browser (a per-viewer convenience, so it's read after mount to
// keep server and client markup identical). Below @3xl the sidebar is a slide-in panel with its
// own trigger, untouched by this.
export function FiltersVisibilityProvider({
  children,
  defaultVisible = true,
}: {
  children: ReactNode;
  defaultVisible?: boolean;
}) {
  const [visible, setVisible] = useState(defaultVisible);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);

      if (stored === 'false') setVisible(false);
      if (stored === 'true') setVisible(true);
    } catch {
      // Storage unavailable (private mode, blocked): keep the default.
    }
  }, []);

  const toggle = () => {
    setVisible((current) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, String(!current));
      } catch {
        // Ignore; the toggle still works for this page view.
      }

      return !current;
    });
  };

  return (
    <FiltersVisibility.Provider value={{ visible, toggle }}>{children}</FiltersVisibility.Provider>
  );
}

export function FiltersToggle({ showLabel, hideLabel }: { showLabel: string; hideLabel: string }) {
  const { visible, toggle } = useContext(FiltersVisibility);

  return (
    <Button
      aria-controls={ASIDE_ID}
      aria-expanded={visible}
      className="!h-8 whitespace-nowrap text-xs [&>span]:!min-h-0"
      onClick={toggle}
      size="x-small"
      type="button"
      variant="secondary"
    >
      {visible ? hideLabel : showLabel}
      <Settings2 aria-hidden size={15} />
    </Button>
  );
}

// The sidebar slides shut and open: the outer box animates its width (and the gap beside it)
// while the inner column keeps its full width so the filters never reflow mid-motion. Hidden, it
// is `inert` so nothing inside can be tabbed to or read out.
export function FiltersAside({ children }: { children: ReactNode }) {
  const { visible } = useContext(FiltersVisibility);

  return (
    // The aside itself is sticky (same pattern as the cabinet listings): it must be the sticky
    // element and self-aligned to the top, because a stretched flex item cannot stick and a
    // sticky child cannot escape this aside's overflow clipping. Taller filter lists scroll
    // inside the viewport-high box.
    <aside
      className={clsx(
        'hidden shrink-0 self-start transition-[width,opacity,margin,transform] duration-300 ease-smooth @3xl:sticky @3xl:top-4 @3xl:block @3xl:max-h-[calc(100vh-2rem)]',
        // A thin, rounded, light scrollbar when the filter list is taller than the viewport.
        visible
          ? 'w-52 translate-x-0 overflow-y-auto opacity-100 [scrollbar-color:hsl(var(--contrast-200))_transparent] [scrollbar-width:thin] @4xl:w-60 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-contrast-200 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5'
          : 'w-0 -translate-x-4 overflow-hidden opacity-0 @3xl:-mr-8 @4xl:-mr-10',
      )}
      id={ASIDE_ID}
      inert={!visible}
    >
      <div className="w-52 border-r border-contrast-100 pr-8 @4xl:w-60 @4xl:pr-10">{children}</div>
    </aside>
  );
}
