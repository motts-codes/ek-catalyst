'use client';

import { createContext, type ReactNode, useContext, useState, useTransition } from 'react';

import { useRouter } from '~/i18n/routing';

// One finish (colour) of a cabinet collection as the page-level picker knows it: the master-list
// name the product's "Color" option values are labelled with, its ?finish= slug, and its look.
export interface CollectionFinish {
  name: string;
  /** What shoppers read; the name minus any internal decor code (lib/cabinets/finish-label). */
  label?: string;
  /** Woodgrain or solid, for the header grid's groups (master-list `family`, else the decor code). */
  family?: 'woodgrain' | 'solid';
  slug: string;
  hex?: string;
  image?: string;
}

interface CollectionFinishState {
  finishes: CollectionFinish[];
  /** The finish every card on the page shows (always one on a multi-colour collection). */
  selected: string;
  current: CollectionFinish | undefined;
  select: (name: string) => void;
  /** True while the URL (and the links rendered from it) catch up with a pick. */
  pending: boolean;
}

const CollectionFinishContext = createContext<CollectionFinishState | null>(null);

// The ?finish= search param the page reads (lib/cabinets/cabinet-collection.ts resolves it).
const FINISH_PARAM = 'finish';

// One colour for the whole collection page. The Euro Max / Euro Value lines keep colour as a
// product option (every cabinet comes in the same 7–52 colours), so instead of a swatch row on
// each card the page holds one selection: the header chips and every card's finish pill set it,
// and every card prices and adds the matching variant. The pick is written to ?finish= with a
// soft replace (no reload, no scroll) so pagination, size filters and the program switch carry
// it; the default (the collection's first colour) stays out of the URL.
export function CollectionFinishProvider({
  finishes,
  initial,
  children,
}: {
  finishes: CollectionFinish[];
  initial: string;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState(initial);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const select = (name: string) => {
    const finish = finishes.find((f) => f.name === name);

    if (finish == null || name === selected) return;

    setSelected(name);

    const url = new URL(window.location.href);

    url.searchParams.set(FINISH_PARAM, finish.slug);
    startTransition(() => {
      router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
    });
  };

  return (
    <CollectionFinishContext.Provider
      value={{
        finishes,
        selected,
        current: finishes.find((f) => f.name === selected),
        select,
        pending,
      }}
    >
      {children}
    </CollectionFinishContext.Provider>
  );
}

// The provider when the page has a finish set-up (lib/cabinets collectionPageFinishes), else
// the children as they are: keeps the page component free of the branch.
export function CollectionFinishScope({
  setup,
  children,
}: {
  setup: { finishes: CollectionFinish[]; initial: string } | null;
  children: ReactNode;
}) {
  if (setup == null) return children;

  return (
    <CollectionFinishProvider finishes={setup.finishes} initial={setup.initial}>
      {children}
    </CollectionFinishProvider>
  );
}

// The page's finish selection, or null outside a multi-colour collection page.
export function useCollectionFinish(): CollectionFinishState | null {
  return useContext(CollectionFinishContext);
}

// The option value whose label is the finish (case/space-insensitive), or undefined.
export function matchFinishValue<T extends { label: string }>(
  values: T[] | undefined,
  finish: string | undefined,
): T | undefined {
  if (values == null || finish == null) return undefined;

  const key = normalise(finish);

  return values.find((value) => normalise(value.label) === key);
}

function normalise(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}
