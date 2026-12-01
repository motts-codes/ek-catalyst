import { clsx } from 'clsx';

import { CategoryPoints } from '@/vibes/soul/sections/category-hero';
import { PageHero } from '@/vibes/soul/sections/page-kit';
import { Link } from '~/components/link';
import { SAMPLE_KINDS, SAMPLES_HERO } from '~/lib/samples/samples-page';

import { SamplesCollectionPicker } from './collection-picker';

const CHIP =
  'inline-flex items-center rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1';

// The top of the /samples pages: the hero and its two points (kept from the page this replaced),
// then the kind chips (All / Quarter door / Door / Door & drawer — each a Samples subcategory) and
// the collection picker, above the faceted grid the category page renders.
export function SamplesHeader({
  path,
  collections,
  selectedCollection,
}: {
  /** The current category's path (which kind chip is active). */
  path: string;
  /** Collection names for the picker. */
  collections: string[];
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
        title={SAMPLES_HERO.title}
      />
      <CategoryPoints fine={SAMPLES_HERO.fine} points={SAMPLES_HERO.points} />
      {/* Same container as the points row above (category-hero), so the chips line up with it. */}
      <section className="@container">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-3 px-6 pb-8 pt-6 @xl:px-9 @4xl:px-14">
          <nav aria-label="Sample type" className="flex flex-wrap gap-2">
            {SAMPLE_KINDS.map((kind) => {
              const active = kind.path === path;

              return (
                <Link
                  aria-current={active ? 'page' : undefined}
                  className={clsx(
                    CHIP,
                    active
                      ? 'border-[var(--button-primary-background,#d90716)] font-semibold text-foreground'
                      : 'border-contrast-100 text-contrast-500 hover:border-contrast-300 hover:text-foreground',
                  )}
                  href={kind.path}
                  key={kind.path}
                >
                  {kind.label}
                </Link>
              );
            })}
          </nav>
          <SamplesCollectionPicker
            collections={collections}
            path={path}
            selected={selectedCollection}
          />
        </div>
      </section>
    </>
  );
}
