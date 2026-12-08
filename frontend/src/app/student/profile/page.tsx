"use client";

import { useEffect, useState } from "react";
import { ChangePasswordForm } from "@/components/students/ChangePasswordForm";
import { ProfileForm } from "@/components/students/ProfileForm";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { StudentProfile } from "@/types/api";

export default function ProfilePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ data: StudentProfile }>("/student/profile")
      .then((res) => setProfile(res.data))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load your profile")
      );
  }, []);

  if (error) {
    return <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  }
  if (!profile) return <p className="text-gray-500">Loading your profile...</p>;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">My profile</h2>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="font-medium text-gray-900">Personal details</h3>
          <p className="mt-1 text-sm text-gray-500">
            Member since {formatDate(profile.createdAt)} &middot; {profile._count.enrollments}{" "}
            enrolled course(s)
          </p>
          <div className="mt-4">
            <ProfileForm profile={profile} onSaved={setProfile} />
          </div>
        </section>

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="font-medium text-gray-900">Change password</h3>
          <p className="mt-1 text-sm text-gray-500">
            You will be signed out and need to log in again.
          </p>
          <div className="mt-4">
            <ChangePasswordForm />
          </div>
        </section>
      </div>
    </div>
  );
}