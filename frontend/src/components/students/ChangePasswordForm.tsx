"use client";

import { useState } from "react";
import { Field, inputClass } from "@/components/ui/Field";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiFetch } from "@/lib/api";

export function ChangePasswordForm() {
  const { logout } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (form.newPassword !== form.confirm) {
      setFieldErrors({ confirm: "Passwords do not match" });
      return;
    }

    setSaving(true);
    try {
      await apiFetch("/student/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      });
      // All sessions were revoked on the server: sign in again
      await logout();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.errors) {
          setFieldErrors(Object.fromEntries(err.errors.map((x) => [x.field, x.message])));
        }
      } else {
        setError("Could not reach the server");
      }
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Field label="Current password" error={fieldErrors.currentPassword}>
        <input
          type="password"
          required
          autoComplete="current-password"
          className={inputClass}
          value={form.currentPassword}
          onChange={(e) => set("currentPassword", e.target.value)}
        />
      </Field>
      <Field label="New password" error={fieldErrors.newPassword}>
        <input
          type="password"
          required
          autoComplete="new-password"
          className={inputClass}
          value={form.newPassword}
          onChange={(e) => set("newPassword", e.target.value)}
        />
      </Field>
      <p className="text-xs text-gray-500">
        At least 8 characters, with an uppercase letter and a number.
      </p>
      <Field label="Confirm new password" error={fieldErrors.confirm}>
        <input
          type="password"
          required
          autoComplete="new-password"
          className={inputClass}
          value={form.confirm}
          onChange={(e) => set("confirm", e.target.value)}
        />
      </Field>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60"
        >
          {saving ? "Updating..." : "Change password"}
        </button>
      </div>
    </form>
  );
}