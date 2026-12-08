"use client";

import { useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import type { Student } from "@/types/api";

type Props = {
  student?: Student;
  onSaved: () => void;
  onCancel: () => void;
};

const inputClass =
  "mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      {children}
      {error && <span className="mt-1 block text-sm font-normal text-red-600">{error}</span>}
    </label>
  );
}

export function StudentForm({ student, onSaved, onCancel }: Props) {
  const [form, setForm] = useState({
    email: student?.user.email ?? "",
    password: "",
    firstName: student?.firstName ?? "",
    lastName: student?.lastName ?? "",
    phone: student?.phone ?? "",
    address: student?.address ?? "",
    dateOfBirth: student?.dateOfBirth?.slice(0, 10) ?? "",
    isActive: student?.user.isActive ?? true,
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSaving(true);

    // Empty optional fields are left out (an empty date would fail validation)
    const body: Record<string, unknown> = {
      email: form.email,
      firstName: form.firstName,
      lastName: form.lastName,
    };
    if (form.password) body.password = form.password;
    if (form.phone) body.phone = form.phone;
    if (form.address) body.address = form.address;
    if (form.dateOfBirth) body.dateOfBirth = form.dateOfBirth;
    if (student) body.isActive = form.isActive;

    const url = student ? `/admin/students/${student.id}` : "/admin/students";
    try {
      await apiFetch(url, {
        method: student ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      onSaved();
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

      <Field label="Email" error={fieldErrors.email}>
        <input
          type="email"
          required
          className={inputClass}
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
        />
      </Field>

      <Field
        label={student ? "New password (leave empty to keep the current one)" : "Password"}
        error={fieldErrors.password}
      >
        <input
          type="password"
          required={!student}
          autoComplete="new-password"
          className={inputClass}
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
        />
      </Field>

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

      {student && (
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
          />
          Account active (untick to block this student from logging in)
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : student ? "Save changes" : "Create student"}
        </button>
      </div>
    </form>
  );
}