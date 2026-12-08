"use client";

import { useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import type { Course } from "@/types/api";

type Props = {
  course?: Course;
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

export function CourseForm({ course, onSaved, onCancel }: Props) {
  const [form, setForm] = useState({
    code: course?.code ?? "",
    title: course?.title ?? "",
    description: course?.description ?? "",
    credits: String(course?.credits ?? 3),
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSaving(true);

    // The API expects credits as a number. Description is always sent,
    // so an admin can clear it.
    const body = {
      code: form.code,
      title: form.title,
      description: form.description,
      credits: Number(form.credits),
    };

    const url = course ? `/admin/courses/${course.id}` : "/admin/courses";
    try {
      await apiFetch(url, {
        method: course ? "PATCH" : "POST",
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Code" error={fieldErrors.code}>
          <input
            required
            placeholder="CS101"
            className={inputClass}
            value={form.code}
            onChange={(e) => set("code", e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Title" error={fieldErrors.title}>
            <input
              required
              className={inputClass}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
            />
          </Field>
        </div>
      </div>

      <Field label="Credits" error={fieldErrors.credits}>
        <select
          className={inputClass}
          value={form.credits}
          onChange={(e) => set("credits", e.target.value)}
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Description" error={fieldErrors.description}>
        <textarea
          rows={3}
          className={inputClass}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>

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
          {saving ? "Saving..." : course ? "Save changes" : "Create course"}
        </button>
      </div>
    </form>
  );
}