import type { Meta } from "@/types/api";

export function Pagination({
  meta,
  onPage,
}: {
  meta: Meta;
  onPage: (page: number) => void;
}) {
  if (meta.total === 0) return null;

  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);
  const btn =
    "rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:hover:bg-white";

  return (
    <div className="flex flex-col items-center justify-between gap-2 border-t px-4 py-3 sm:flex-row">
      <p className="text-sm text-gray-600">
        Showing {from}-{to} of {meta.total}
      </p>
      <div className="flex items-center gap-2">
        <button className={btn} disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
          Previous
        </button>
        <span className="text-sm text-gray-600">
          Page {meta.page} of {meta.totalPages}
        </span>
        <button
          className={btn}
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPage(meta.page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}