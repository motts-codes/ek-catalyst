// Page 2 onwards of a category or collection: the hero, points, tiles and collection header are
// page-1 reading (Arun, 4 Dec 2026). Here the category name stands alone in the red heading style
// with the page number (the pager and breadcrumb are the ways back), then the toolbar and grid follow.
export function PagedListingHeader({ title, page }: { title: string; page: number }) {
  return (
    <section className="bg-white @container">
      <div className="mx-auto max-w-screen-2xl px-6 pb-2 pt-4 @xl:px-9 @xl:pt-6 @4xl:px-14">
        <h1 className="font-heading text-2xl font-bold leading-tight text-[var(--secondary-heading-color)] @xl:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-xs text-contrast-500">Page {page}</p>
      </div>
    </section>
  );
}
