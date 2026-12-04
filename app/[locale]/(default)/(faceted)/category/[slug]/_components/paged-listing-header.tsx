import { Link } from '~/components/link';

// Page 2 onwards of a category or collection: the hero, points, tiles and collection header are
// page-1 reading (Arun, 4 Dec 2026). Here the category name stands alone in the red heading style
// with the page number and a way back to the full page 1, then the toolbar and grid follow.
export function PagedListingHeader({
  title,
  page,
  firstPageHref,
}: {
  title: string;
  page: number;
  firstPageHref: string;
}) {
  return (
    <section className="bg-white @container">
      <div className="mx-auto max-w-screen-2xl px-6 pb-2 pt-4 @xl:px-9 @xl:pt-6 @4xl:px-14">
        <h1 className="font-heading text-2xl font-bold leading-tight text-[var(--secondary-heading-color)] @xl:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-xs text-contrast-500">
          Page {page}
          <span aria-hidden className="mx-1.5 text-contrast-300">
            ·
          </span>
          <Link
            className="underline decoration-contrast-300 underline-offset-4 transition-colors hover:text-foreground hover:decoration-[var(--button-primary-background,#d90716)]"
            href={firstPageHref}
          >
            Back to the start
          </Link>
        </p>
      </div>
    </section>
  );
}
