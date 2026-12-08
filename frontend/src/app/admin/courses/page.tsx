"use client";

import { useEffect, useState } from "react";
import { CourseForm } from "@/components/courses/CourseForm";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { ApiError, apiFetch } from "@/lib/api";
import { useDebounce } from "@/lib/useDebounce";
import type { Course, Meta, Paginated } from "@/types/api";

const SORTS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "code:asc", label: "Code A-Z" },
  { value: "title:asc", label: "Title A-Z" },
  { value: "credits:desc", label: "Most credits" },
];

const controlClass =
  "rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

export default function CoursesPage() {
  const [rows, setRows] = useState<Course[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [credits, setCredits] = useState("");
  const [sort, setSort] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState<Course | "new" | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const debouncedSearch = useDebounce(search);
  const [sortBy, order] = sort.split(":");

  const queryKey = `${page}|${debouncedSearch}|${credits}|${sort}|${reloadKey}`;
  const [loadedKey, setLoadedKey] = useState("");
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
      sortBy: sortBy ?? "createdAt",
      order: order ?? "desc",
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (credits) params.set("credits", credits);

    apiFetch<Paginated<Course>>(`/admin/courses?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setRows(res.data);
        setMeta(res.meta);
        setError("");
        setLoadedKey(queryKey);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "Could not load courses");
        setLoadedKey(queryKey);
      });

    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, credits, sort, sortBy, order, reloadKey, queryKey]);

  const refresh = () => setReloadKey((k) => k + 1);

  function onSaved() {
    setEditing(null);
    refresh();
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteError("");
    try {
      await apiFetch(`/admin/courses/${deleting.id}`, { method: "DELETE" });
      if (rows.length === 1 && page > 1) setPage(page - 1);
      setDeleting(null);
      refresh();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Could not delete course");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-gray-900">Courses</h2>
        <button
          onClick={() => setEditing("new")}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Add course
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input
          type="search"
          placeholder="Search code or title"
          aria-label="Search courses"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className={controlClass}
        />
        <select
          aria-label="Filter by credits"
          value={credits}
          onChange={(e) => {
            setCredits(e.target.value);
            setPage(1);
          }}
          className={controlClass}
        >
          <option value="">All credits</option>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n} credits
            </option>
          ))}
        </select>
        <select
          aria-label="Sort courses"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className={controlClass}
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Credits</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Students</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    No courses found
                  </td>
                </tr>
              )}
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">{c.code}</td>
                  <td className="px-4 py-3 text-gray-700">{c.title}</td>
                  <td className="hidden px-4 py-3 text-gray-700 sm:table-cell">{c.credits}</td>
                  <td className="hidden px-4 py-3 text-gray-700 sm:table-cell">
                    {c._count.enrollments}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => setEditing(c)}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          setDeleteError("");
                          setDeleting(c);
                        }}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {meta && <Pagination meta={meta} onPage={setPage} />}
      </div>

      {editing && (
        <Modal
          title={editing === "new" ? "Add course" : "Edit course"}
          onClose={() => setEditing(null)}
        >
          <CourseForm
            {...(editing === "new" ? {} : { course: editing })}
            onSaved={onSaved}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete course" onClose={() => setDeleting(null)}>
          <p className="text-sm text-gray-700">
            Delete <strong>{deleting.code} - {deleting.title}</strong>? All {deleting._count.enrollments}{" "}
            enrollment(s) in this course will be removed. This cannot be undone.
          </p>
          {deleteError && (
            <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {deleteError}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={() => setDeleting(null)}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}