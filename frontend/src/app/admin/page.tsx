"use client";

import { useEffect, useState } from "react";
import { StatCard } from "@/components/StatCard";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { DashboardStats } from "@/types/api";

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ data: DashboardStats }>("/admin/dashboard")
      .then((res) => setStats(res.data))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load dashboard")
      );
  }, []);

  if (error) {
    return <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  }
  if (!stats) return <p className="text-gray-500">Loading dashboard...</p>;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Dashboard</h2>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total students" value={stats.totalStudents} />
        <StatCard label="Active students" value={stats.activeStudents} />
        <StatCard label="Inactive students" value={stats.inactiveStudents} />
        <StatCard label="Courses" value={stats.totalCourses} />
        <StatCard label="Enrollments" value={stats.totalEnrollments} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="font-medium text-gray-900">Recent students</h3>
          <ul className="mt-3 divide-y text-sm">
            {stats.recentStudents.length === 0 && (
              <li className="py-2 text-gray-500">No students yet</li>
            )}
            {stats.recentStudents.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-gray-900">
                    {s.firstName} {s.lastName}
                  </p>
                  <p className="text-gray-500">{s.user.email}</p>
                </div>
                <span className="text-gray-500">{formatDate(s.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="font-medium text-gray-900">Most popular courses</h3>
          <ul className="mt-3 divide-y text-sm">
            {stats.popularCourses.length === 0 && (
              <li className="py-2 text-gray-500">No courses yet</li>
            )}
            {stats.popularCourses.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-gray-900">{c.code}</p>
                  <p className="text-gray-500">{c.title}</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">
                  {c._count.enrollments} enrolled
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}