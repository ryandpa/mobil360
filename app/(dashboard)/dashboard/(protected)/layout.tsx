import { ReactNode } from "react";
import Sidebar from "../../../../components/layout/sidebar";
import Topbar from "../../../../components/layout/topbar";
import { requireAuth } from "../../../../lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireAuth();

  return (
    <div className="min-h-screen bg-[var(--m360-bg-soft)]">
      <Topbar user={session.user} />
      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        <Sidebar role={session.user.role} />
        <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
