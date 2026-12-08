"use client";

import { useEffect, useState } from "react";
import { StudentForm } from "@/components/students/StudentForm";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { ApiError, apiFetch } from "@/lib/api";
import { useDebounce } from "@/lib/useDebounce";
import type { Course, Meta, Paginated, Student } from "@/types/api";
import Link from "next/link";

const SORTS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "firstName:asc", label: "First name A-Z" },
  { value: "lastName:asc", label: "Last name A-Z" },
];

const controlClass =
  "rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

export default function StudentsPage() {
  const [rows, setRows] = useState<Student[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [courseId, setCourseId] = useState("");
  const [sort, setSort] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [courses, setCourses] = useState<Course[]>([]);
  const [editing, setEditing] = useState<Student | "new" | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const debouncedSearch = useDebounce(search);
  const [sortBy, order] = sort.split(":");

  // "loading" is true until the response for the current query has arrived
  const queryKey = `${page}|${debouncedSearch}|${status}|${courseId}|${sort}|${reloadKey}`;
  const [loadedKey, setLoadedKey] = useState("");
  const loading = loadedKey !== queryKey;

  // Courses for the filter dropdown
  useEffect(() => {
    apiFetch<Paginated<Course>>("/admin/courses?limit=100&sortBy=code&order=asc")
      .then((res) => setCourses(res.data))
      .catch(() => setCourses([]));
  }, []);

  // Load students whenever the query changes
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
      sortBy: sortBy ?? "createdAt",
      order: order ?? "desc",
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (status) params.set("isActive", status);
    if (courseId) params.set("courseId", courseId);

    apiFetch<Paginated<Student>>(`/admin/students?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setRows(res.data);
        setMeta(res.meta);
        setError("");
        setLoadedKey(queryKey);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "Could not load students");
        setLoadedKey(queryKey);
      });

    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, status, courseId, sort, sortBy, order, reloadKey, queryKey]);

  const refresh = () => setReloadKey((k) => k + 1);

  function onSaved() {
    setEditing(null);
    refresh();
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteError("");
    try {
      await apiFetch(`/admin/students/${deleting.id}`, { method: "DELETE" });
      // If we deleted the last row on this page, go back one page
      if (rows.length === 1 && page > 1) setPage(page - 1);
      setDeleting(null);
      refresh();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Could not delete student");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-gray-900">Students</h2>
        <button
          onClick={() => setEditing("new")}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Add student
        </button>
      </div>

      {/* Search, filters and sorting */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          placeholder="Search name or email"
          aria-label="Search students"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className={controlClass}
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={controlClass}
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <select
          aria-label="Filter by course"
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            setPage(1);
          }}
          className={controlClass}
        >
          <option value="">All courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} - {c.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort students"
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
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Email</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Courses</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    No students found
                  </td>
                </tr>
              )}
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">
                      {s.firstName} {s.lastName}
                    </p>
                    <p className="text-gray-500 md:hidden">{s.user.email}</p>
                  </td>
                  <td className="hidden px-4 py-3 text-gray-700 md:table-cell">{s.user.email}</td>
                  <td className="hidden px-4 py-3 text-gray-700 sm:table-cell">
                    {s._count.enrollments}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        s.user.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {s.user.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <Link
                        href={`/admin/students/${s.id}`}
                        className="font-medium text-gray-700 hover:underline"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => setEditing(s)}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setEditing(s)}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          setDeleteError("");
                          setDeleting(s);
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
          title={editing === "new" ? "Add student" : "Edit student"}
          onClose={() => setEditing(null)}
        >
          <StudentForm
            {...(editing === "new" ? {} : { student: editing })}
            onSaved={onSaved}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete student" onClose={() => setDeleting(null)}>
          <p className="text-sm text-gray-700">
            Delete <strong>{deleting.firstName} {deleting.lastName}</strong>? Their account and
            enrollments will be removed. This cannot be undone.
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