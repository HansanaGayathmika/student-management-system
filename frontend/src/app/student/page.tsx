"use client";

import { useEffect, useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { MyCourse } from "@/types/api";

export default function MyCoursesPage() {
  const [courses, setCourses] = useState<MyCourse[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ data: MyCourse[] }>("/student/courses")
      .then((res) => setCourses(res.data))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load your courses")
      );
  }, []);

  if (error) {
    return <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  }
  if (!courses) return <p className="text-gray-500">Loading your courses...</p>;

  const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-gray-900">My courses</h2>
        <p className="text-sm text-gray-600">
          {courses.length} course(s) &middot; {totalCredits} credits
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center text-gray-500 shadow-sm">
          You are not enrolled in any course yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <article key={c.id} className="rounded-xl border bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  {c.code}
                </span>
                <span className="text-sm text-gray-500">{c.credits} credits</span>
              </div>
              <h3 className="mt-3 font-medium text-gray-900">{c.title}</h3>
              {c.description && <p className="mt-1 text-sm text-gray-600">{c.description}</p>}
              <p className="mt-3 text-xs text-gray-500">Enrolled {formatDate(c.enrolledAt)}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}