import { Header } from "@/components/Header";
import { RequireAuth } from "@/components/RequireAuth";
import { StudentNav } from "@/components/StudentNav";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth roles={["STUDENT"]}>
      <div className="min-h-screen bg-gray-50">
        <Header title="Student Portal" />
        <StudentNav />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </div>
    </RequireAuth>
  );
}