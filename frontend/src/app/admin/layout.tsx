import { AdminNav } from "@/components/AdminNav";
import { Header } from "@/components/Header";
import { RequireAuth } from "@/components/RequireAuth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth roles={["ADMIN"]}>
      <div className="min-h-screen bg-gray-50">
        <Header title="Admin Panel" />
        <AdminNav />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </div>
    </RequireAuth>
  );
}