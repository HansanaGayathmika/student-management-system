"use client";

import { useState } from "react";
import { Field, inputClass } from "@/components/ui/Field";
import { ApiError, apiFetch } from "@/lib/api";
import type { StudentProfile } from "@/types/api";

export function ProfileForm({
  profile,
  onSaved,
}: {
  profile: StudentProfile;
  onSaved: (p: StudentProfile) => void;
}) {
  const [form, setForm] = useState({
    firstName: profile.firstName,
    lastName: profile.lastName,
    phone: profile.phone ?? "",
    address: profile.address ?? "",
    dateOfBirth: profile.dateOfBirth?.slice(0, 10) ?? "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form, value: string) => {
    setSuccess("");
    setForm((f) => ({ ...f, [key]: value }));
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setFieldErrors({});
    setSaving(true);

    const body: Record<string, string> = {
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      address: form.address,
    };
    if (form.dateOfBirth) body.dateOfBirth = form.dateOfBirth;

    try {
      const res = await apiFetch<{ data: StudentProfile }>("/student/profile", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      onSaved(res.data);
      setSuccess("Profile updated");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.errors) {
          setFieldErrors(Object.fromEntries(err.errors.map((x) => [x.field, x.message])));
        }
      } else {
        setError("Could not reach the server");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="First name" error={fieldErrors.firstName}>
          <input
            required
            className={inputClass}
            value={form.firstName}
            onChange={(e) => set("firstName", e.target.value)}
          />
        </Field>
        <Field label="Last name" error={fieldErrors.lastName}>
          <input
            required
            className={inputClass}
            value={form.lastName}
            onChange={(e) => set("lastName", e.target.value)}
          />
        </Field>
      </div>

      <label className="block text-sm font-medium text-gray-700">
        Email (contact an admin to change it)
        <input
          disabled
          className={`${inputClass} bg-gray-100 text-gray-500`}
          value={profile.user.email}
        />
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Phone" error={fieldErrors.phone}>
          <input
            className={inputClass}
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </Field>
        <Field label="Date of birth" error={fieldErrors.dateOfBirth}>
          <input
            type="date"
            className={inputClass}
            value={form.dateOfBirth}
            onChange={(e) => set("dateOfBirth", e.target.value)}
          />
        </Field>
      </div>

      <Field label="Address" error={fieldErrors.address}>
        <input
          className={inputClass}
          value={form.address}
          onChange={(e) => set("address", e.target.value)}
        />
      </Field>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
          {success}
        </p>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}