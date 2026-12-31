import { type SeoCategory } from '~/lib/cabinet-admin/category-seo-shape';

// Every category in the storefront tree, in URL order, each with an Edit link to its SEO copy.
export function CategorySeoTable({ rows }: { rows: SeoCategory[] }) {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">Category SEO copy</h1>
      <p className="mb-4 max-w-2xl text-sm text-gray-500">
        The &ldquo;About &hellip;&rdquo; section at the foot of each category page, and the
        page&apos;s keyword heading. Subcategories are listed under their parent.
      </p>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">URL</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r) => (
              <tr className="hover:bg-gray-50" key={r.id}>
                <td
                  className={`px-4 py-3 ${r.depth > 1 ? 'text-gray-700' : 'font-medium text-gray-900'}`}
                  style={{ paddingLeft: `${16 + (r.depth - 1) * 20}px` }}
                >
                  {r.name}
                </td>
                <td className="px-4 py-3 text-gray-500">{r.path}</td>
                <td className="px-4 py-3 text-right">
                  <a
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    href={`/cabinet-admin?tab=category-seo&id=${r.id}`}
                  >
                    Edit
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
