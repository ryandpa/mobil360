import { ReactNode } from "react";
import Sidebar from "../../../../components/layout/sidebar";
import Topbar from "../../../../components/layout/topbar";
import { requireAuth } from "../../../../lib/auth";
import DashboardPrefetch from "../../../../components/dashboard/dashboard-prefetch";
import DashboardClientPerf from "../../../../components/dashboard/dashboard-client-perf";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireAuth();

  return (
    <div className="min-h-screen bg-[var(--m360-bg-soft)] md:h-screen md:overflow-hidden">
      <Topbar user={session.user} />
      <DashboardPrefetch role={session.user.role} salesId={session.user.salesId ?? null} />
      <DashboardClientPerf />
      <div className="mx-auto flex max-w-7xl flex-col md:h-[calc(100vh-56px)] md:flex-row md:overflow-hidden">
        <Sidebar role={session.user.role} />
        <main className="flex-1 px-4 py-6 lg:px-8 md:overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
