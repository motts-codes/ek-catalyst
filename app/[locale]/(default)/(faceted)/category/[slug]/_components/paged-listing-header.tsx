import { type Streamable } from '@/vibes/soul/lib/streamable';
import {
  NumberedPagination,
  type NumberedPaginationInfo,
} from '@/vibes/soul/primitives/numbered-pagination';

// Page 2 onwards of a category or collection: the hero, points, tiles and collection header are
// page-1 reading (Arun, 4 Dec 2026). Here the category name stands alone in the red heading style
// with the page links at its right, then the toolbar and grid follow.
export function PagedListingHeader({
  title,
  pagination,
}: {
  title: string;
  pagination: Streamable<NumberedPaginationInfo>;
}) {
  return (
    <section className="bg-white @container">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 pb-5 pt-4 @xl:px-9 @xl:pb-7 @xl:pt-6 @4xl:px-14">
        <h1 className="font-heading text-2xl font-bold leading-tight text-[var(--secondary-heading-color)] @xl:text-3xl">
          {title}
        </h1>
        <NumberedPagination compact info={pagination} />
      </div>
    </section>
  );
}
