import { clsx } from 'clsx';

import { SectionLayout } from '@/vibes/soul/sections/section-layout';
import { Image } from '~/components/image';
import { FeaturesGrid as FeaturesGridData } from '~/data-transformers/features-grid-transformer';

interface Props {
  featuresGrid: FeaturesGridData | null;
  className?: string;
}

// PDP features section: a headline + description, then a grid of feature cells (image on top,
// title + text below). Renders 3 columns on wide screens (so 6 features = 2 rows). Empty image
// strings show a placeholder box, ready to swap for real image URLs later.
export function FeaturesGrid({ featuresGrid, className }: Props) {
  if (featuresGrid == null) {
    return null;
  }

  if (featuresGrid.layout === 'rows') {
    return <FeatureRows className={className} featuresGrid={featuresGrid} />;
  }

  const { description, features, stepsTitle, steps } = featuresGrid;

  return (
    <SectionLayout className={className} containerSize="2xl">
      {/* Fixed section heading — the same on every product, so it isn't authored per-product in
          the metafield (any `headline` key there is ignored). Only the content below varies. */}
      <div className="mb-10 max-w-3xl">
        <h2 className="font-[family-name:var(--font-family-heading)] text-2xl font-semibold leading-tight text-[var(--secondary-heading-color)] @xl:text-3xl">
          Highlights
        </h2>
        {description !== '' && (
          <p className="mt-3 text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
            {description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, index) => (
          <div key={index}>
            <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden rounded-xl bg-contrast-100">
              {feature.image ? (
                <Image
                  alt={feature.title}
                  className="object-cover"
                  fill
                  sizes="(min-width: 56rem) 33vw, (min-width: 42rem) 50vw, 100vw"
                  src={feature.image}
                  // Feature images may be hosted outside the store CDN (a separate asset store),
                  // so skip Next's optimizer/host-allowlist. They're already optimized .webp.
                  unoptimized
                />
              ) : null}
            </div>
            {feature.title !== '' && (
              <h3 className="mb-1.5 font-[family-name:var(--font-family-heading)] text-lg font-semibold leading-snug">
                {feature.title}
              </h3>
            )}
            {feature.text !== '' && (
              <p className="text-sm leading-relaxed text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
                {feature.text}
              </p>
            )}
            <Bullets bullets={feature.bullets} />
          </div>
        ))}
      </div>
      <Steps steps={steps} title={stepsTitle} />
    </SectionLayout>
  );
}

function Bullets({ bullets }: { bullets: string[] }) {
  if (bullets.length === 0) return null;

  return (
    <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
      {bullets.map((bullet) => (
        <li className="flex gap-2.5" key={bullet}>
          <span
            aria-hidden
            className="mt-[9px] size-1.5 shrink-0 rounded-full bg-[var(--button-primary-background,#d90716)]"
          />
          <span>{bullet}</span>
        </li>
      ))}
    </ul>
  );
}

// The numbered "How to order" steps under the cards: picture, big red number, title, one line.
function Steps({ steps, title }: { steps: FeaturesGridData['steps']; title: string }) {
  if (steps.length === 0) return null;

  return (
    <div className="mt-14 border-t border-contrast-100 pt-10">
      {title !== '' && (
        <h2 className="mb-8 font-[family-name:var(--font-family-heading)] text-2xl font-semibold leading-tight text-[var(--secondary-heading-color)] @xl:text-3xl">
          {title}
        </h2>
      )}
      <ol className="grid gap-8 @xl:grid-cols-2 @3xl:grid-cols-4">
        {steps.map((step, index) => (
          <li className="flex flex-col" key={`${step.title}-${index}`}>
            {step.image !== '' && (
              <div className="relative mb-4 aspect-square w-full overflow-hidden rounded-xl">
                <Image
                  alt={step.title}
                  className="object-contain"
                  fill
                  sizes="(min-width: 56rem) 25vw, (min-width: 42rem) 50vw, 100vw"
                  src={step.image}
                  unoptimized
                />
              </div>
            )}
            <div className="flex gap-3">
              <span
                aria-hidden
                className="font-[family-name:var(--font-family-heading)] text-3xl font-bold leading-none text-[var(--button-primary-background,#d90716)]"
              >
                {index + 1}
              </span>
              <div className="pt-0.5">
                <h3 className="font-[family-name:var(--font-family-heading)] text-base font-semibold leading-tight">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
                  {step.text}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== '');

// Amazon-style rows: copy on one side, the picture on the other, alternating from row to row
// (text left first). The authored headline and intro sit above; the numbered "How to order"
// steps, when given, below.
function FeatureRows({
  featuresGrid,
  className,
}: {
  featuresGrid: FeaturesGridData;
  className?: string;
}) {
  const { headline, description, features, stepsTitle, steps } = featuresGrid;

  return (
    <SectionLayout className={className} containerSize="2xl">
      {(headline !== '' || description !== '') && (
        <div className="mb-10 max-w-3xl">
          {headline !== '' && (
            <h2 className="font-[family-name:var(--font-family-heading)] text-2xl font-semibold leading-tight text-[var(--secondary-heading-color)] @xl:text-3xl">
              {headline}
            </h2>
          )}
          {description !== '' && (
            <p className="mt-3 text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
              {description}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-10 @3xl:gap-14">
        {features.map((feature, index) => (
          <div
            className="grid items-center gap-6 @3xl:grid-cols-2 @3xl:gap-12"
            key={`${feature.title}-${index}`}
          >
            <div className={index % 2 === 1 ? '@3xl:order-2' : undefined}>
              {feature.title !== '' && (
                <h3 className="mb-3 font-[family-name:var(--font-family-heading)] text-xl font-semibold leading-snug">
                  {feature.title}
                </h3>
              )}
              {paragraphs(feature.text).map((paragraph) => (
                <p
                  className="mb-3 text-sm leading-relaxed text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))] last:mb-0"
                  key={paragraph}
                >
                  {paragraph}
                </p>
              ))}
              <Bullets bullets={feature.bullets} />
            </div>
            {feature.image !== '' && (
              <div
                className={clsx(
                  'relative flex items-center justify-center overflow-hidden rounded-xl bg-white',
                  index % 2 === 1 && '@3xl:order-1',
                )}
              >
                {/* The pictures are small renders (300 or 970 wide); shown at their own size,
                    never stretched, with width capped to the column. */}
                <Image
                  alt={feature.title}
                  className="h-auto w-full max-w-sm object-contain"
                  height={300}
                  sizes="(min-width: 56rem) 40vw, 100vw"
                  src={feature.image}
                  unoptimized
                  width={400}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <Steps steps={steps} title={stepsTitle} />
    </SectionLayout>
  );
}
