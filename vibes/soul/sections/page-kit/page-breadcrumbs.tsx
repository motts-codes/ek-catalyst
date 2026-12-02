import { type Breadcrumb, Breadcrumbs } from '@/vibes/soul/sections/breadcrumbs';
import { BreadcrumbSchema } from '~/components/seo/breadcrumb-schema';

// Breadcrumb at the top of a page. Small, in the body's secondary grey (34%): the lighter 45%
// read as washed out on Windows screens (client feedback, 12 Nov 2026).
export function PageBreadcrumbs({ breadcrumbs }: { breadcrumbs: Breadcrumb[] }) {
  const trail = [{ label: 'Home', href: '/' }, ...breadcrumbs];

  return (
    <div className="bg-white @container">
      <BreadcrumbSchema breadcrumbs={trail} />
      <div className="mx-auto max-w-screen-2xl px-6 pt-[15px] @xl:px-9 @4xl:px-14">
        <Breadcrumbs
          breadcrumbs={trail}
          className="[&_a]:!text-contrast-500 [&_ol]:!text-[11px] [&_span]:!text-contrast-500 [&_svg]:!text-contrast-400"
        />
      </div>
    </div>
  );
}
