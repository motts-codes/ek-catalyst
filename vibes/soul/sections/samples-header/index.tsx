import { clsx } from 'clsx';

import { CategoryPoints } from '@/vibes/soul/sections/category-hero';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { Link } from '~/components/link';
import {
  SAMPLE_KINDS,
  type SampleKind,
  sampleKindHref,
  SAMPLES_HERO,
} from '~/lib/samples/samples-page';

import { type SampleCollectionGroup, SamplesCollectionPicker } from './collection-picker';

const CHIP =
  'inline-flex items-center rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1';

// The top of the /samples page: the hero and its two points (kept from the page this replaced),
// then the kind chips (All / Quarter door / Door) and the collection picker, above the faceted
// grid the category page renders. Chips and picker both narrow the grid in place (?kind=, ?term=)
// and keep each other's choice.
export function SamplesHeader({
  path,
  groups,
  selectedKind,
  selectedCollection,
}: {
  /** The samples page's own path (the chips and the picker link back to it). */
  path: string;
  /** Collections for the picker, grouped by line. */
  groups: SampleCollectionGroup[];
  selectedKind: SampleKind | null;
  selectedCollection: string;
}) {
  return (
    <>
      <PageHero
        actions={[{ label: 'Choose your samples', href: '#products', primary: true }]}
        description={SAMPLES_HERO.description}
        image={SAMPLES_HERO.image}
        imageStyle="plain"
        kicker={SAMPLES_HERO.kicker}
        kickerIsHeading
        title={SAMPLES_HERO.title}
      />
      <CategoryPoints fine={SAMPLES_HERO.fine} points={SAMPLES_HERO.points} />
      {/* Same container as the points row above (category-hero), so the chips line up with it. */}
      <section className="@container">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-3 px-6 pb-8 pt-6 @xl:px-9 @4xl:px-14">
          <nav aria-label="Sample type" className="flex flex-wrap gap-2">
            {SAMPLE_KINDS.map((kind) => {
              const active = kind.kind === selectedKind;

              return (
                <Link
                  aria-current={active ? 'true' : undefined}
                  className={clsx(
                    CHIP,
                    active
                      ? 'border-[var(--button-primary-background,#d90716)] font-semibold text-foreground'
                      : 'border-contrast-100 text-contrast-500 hover:border-contrast-300 hover:text-foreground',
                  )}
                  href={sampleKindHref(path, kind.kind, selectedCollection)}
                  key={kind.label}
                  // Same page, narrower grid: stay where the visitor is.
                  scroll={false}
                >
                  {kind.label}
                </Link>
              );
            })}
          </nav>
          <SamplesCollectionPicker
            groups={groups}
            kind={selectedKind}
            path={path}
            selected={selectedCollection}
          />
        </div>
      </section>
    </>
  );
}
