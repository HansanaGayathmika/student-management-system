"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Course, Paginated, StudentDetail } from "@/types/api";

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<{ data: StudentDetail }>(`/admin/students/${id}`),
      apiFetch<Paginated<Course>>("/admin/courses?limit=100&sortBy=code&order=asc"),
    ])
      .then(([s, c]) => {
        if (cancelled) return;
        setStudent(s.data);
        setAllCourses(c.data);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "Could not load student");
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const refresh = () => setReloadKey((k) => k + 1);

  async function enroll() {
    if (!selected) return;
    setActionError("");
    setBusy(true);
    try {
      await apiFetch(`/admin/students/${id}/enrollments`, {
        method: "POST",
        body: JSON.stringify({ courseId: selected }),
      });
      setSelected("");
      refresh();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not enroll student");
    } finally {
      setBusy(false);
    }
  }

  async function unenroll(courseId: string) {
    if (!window.confirm("Remove this student from the course?")) return;
    setActionError("");
    try {
      await apiFetch(`/admin/students/${id}/enrollments/${courseId}`, { method: "DELETE" });
      refresh();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not remove enrollment");
    }
  }

  if (error) {
    return (
      <div className="space-y-3">
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        <Link href="/admin/students" className="text-sm font-medium text-blue-600 hover:underline">
          Back to students
        </Link>
      </div>
    );
  }
  if (!student) return <p className="text-gray-500">Loading student...</p>;

  const enrolledIds = new Set(student.enrollments.map((e) => e.course.id));
  const available = allCourses.filter((c) => !enrolledIds.has(c.id));

  return (
    <div className="space-y-6">
      <Link href="/admin/students" className="text-sm font-medium text-blue-600 hover:underline">
        &larr; Back to students
      </Link>

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-gray-900">
            {student.firstName} {student.lastName}
          </h2>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              student.user.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
            }`}
          >
            {student.user.isActive ? "Active" : "Inactive"}
          </span>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-gray-500">Email</dt>
            <dd className="text-gray-900">{student.user.email}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Phone</dt>
            <dd className="text-gray-900">{student.phone ?? "-"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Date of birth</dt>
            <dd className="text-gray-900">
              {student.dateOfBirth ? formatDate(student.dateOfBirth) : "-"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Address</dt>
            <dd className="text-gray-900">{student.address ?? "-"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Joined</dt>
            <dd className="text-gray-900">{formatDate(student.createdAt)}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h3 className="font-medium text-gray-900">Enrolled courses ({student.enrollments.length})</h3>

        {actionError && (
          <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {actionError}
          </p>
        )}

        <ul className="mt-3 divide-y text-sm">
          {student.enrollments.length === 0 && (
            <li className="py-2 text-gray-500">Not enrolled in any course yet</li>
          )}
          {student.enrollments.map((e) => (
            <li key={e.course.id} className="flex items-center justify-between gap-3 py-2">
              <div>
                <p className="font-medium text-gray-900">
                  {e.course.code} - {e.course.title}
                </p>
                <p className="text-gray-500">
                  {e.course.credits} credits &middot; enrolled {formatDate(e.enrolledAt)}
                </p>
              </div>
              <button
                onClick={() => unenroll(e.course.id)}
                className="font-medium text-red-600 hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-col gap-2 border-t pt-4 sm:flex-row">
          <select
            aria-label="Choose a course to enroll in"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">
              {available.length === 0 ? "No more courses available" : "Select a course to enroll in"}
            </option>
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} - {c.title}
              </option>
            ))}
          </select>
          <button
            onClick={enroll}
            disabled={!selected || busy}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Enrolling..." : "Enroll"}
          </button>
        </div>
      </section>
    </div>
  );
}