import { clsx } from 'clsx';

import { SectionLayout } from '@/vibes/soul/sections/section-layout';
import { ProductInfoFeatures } from '~/data-transformers/product-info-features-transformer';

interface SpecRow {
  name: string;
  value: string;
}

interface Props {
  features: ProductInfoFeatures | null;
  /** Rows lifted from the description's "Specifications:" block (lib/products/description-specs). */
  specs?: SpecRow[];
  /** SKU, weight, condition and the custom fields. */
  specifications: SpecRow[];
  className?: string;
}

// A compact two-column table under a grey header: name | value, alternating row tint.
function SpecTable({
  title,
  rows,
  nameWidth = 'grid-cols-[minmax(0,2fr)_minmax(0,3fr)]',
}: {
  title: string;
  rows: SpecRow[];
  nameWidth?: string;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-contrast-100">
      <div className="bg-contrast-100 px-4 py-2 font-[family-name:var(--font-family-heading)] text-sm font-semibold uppercase">
        {title}
      </div>
      <dl>
        {rows.map((row, index) => (
          <div
            className={clsx(
              'grid gap-x-4 px-4 py-2 text-sm leading-snug',
              nameWidth,
              index % 2 === 1 && 'bg-[#f5f5f5]',
            )}
            key={`${row.name}-${index}`}
          >
            <dt className="font-semibold">{row.name}</dt>
            <dd className="text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// "Product Information" section. Full width, two columns on desktop:
//  - left (wider): Product Specs, the rows EK writes into the description's "Specifications:"
//    block, and above them the Features list when the product_info/features metafield is set;
//  - right: Product Details, SKU, weight, condition and the custom fields.
// Without description specs the left column holds Features alone, or the section is one column.
export function ProductInformation({ features, specs = [], specifications, className }: Props) {
  if (specifications.length === 0 && specs.length === 0 && features == null) {
    return null;
  }

  const hasLeft = features != null || specs.length > 0;
  const hasRight = specifications.length > 0;

  return (
    // Phones: less air above the heading (the rule above this section is hidden there too).
    <SectionLayout className={clsx('max-sm:[&>div]:pt-3', className)} containerSize="2xl">
      <h2 className="mb-6 font-[family-name:var(--font-family-heading)] text-2xl font-semibold leading-tight text-[var(--secondary-heading-color)] @xl:text-3xl max-sm:mb-4">
        Product Information
      </h2>

      <div
        // One table alone keeps to half the width (Arun, 10 Dec 2026: a full-width lone table
        // looked wrong); two tables share the row 3:2.
        className={clsx(
          'grid grid-cols-1 items-start gap-6',
          hasLeft && hasRight ? 'lg:grid-cols-[3fr_2fr]' : 'lg:grid-cols-2',
        )}
      >
        {hasLeft && (
          <div className="grid gap-6">
            {features != null && (
              <div className="overflow-hidden rounded-lg border border-contrast-100">
                <div className="bg-contrast-100 px-4 py-2 font-[family-name:var(--font-family-heading)] text-sm font-semibold uppercase">
                  {features.headline}
                </div>
                <dl>
                  {features.items.map((item, index) => (
                    <div
                      className={clsx(
                        'grid grid-cols-2 gap-x-4 px-4 py-2 text-sm leading-snug',
                        index % 2 === 1 && 'bg-[#f5f5f5]',
                      )}
                      key={index}
                    >
                      <dt className={clsx('font-semibold', !item.value && 'col-span-2')}>
                        {item.name}
                      </dt>
                      {item.value ? (
                        <dd className="text-[var(--product-detail-secondary-text,hsl(var(--contrast-500)))]">
                          {item.value}
                        </dd>
                      ) : null}
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {specs.length > 0 && <SpecTable rows={specs} title="Product Specs" />}
          </div>
        )}

        {hasRight && (
          <SpecTable
            nameWidth="grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
            rows={specifications}
            title="Product Details"
          />
        )}
      </div>
    </SectionLayout>
  );
}
