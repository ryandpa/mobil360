"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import Card from "../../../../../components/ui/card";
import Skeleton from "../../../../../components/ui/skeleton";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
import { useCachedJson } from "../../../../../components/dashboard/data-cache";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";

const SalesForm = dynamic(() => import("../../../../../components/forms/sales-form"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </div>
      <Skeleton className="h-10 w-32 rounded-xl" />
    </div>
  )
});

const SalesInviteActions = dynamic(() => import("../../../../../components/admin/sales-invite-actions"), {
  ssr: false,
  loading: () => <span className="inline-block h-9 w-40 rounded-xl bg-slate-100" aria-hidden="true" />
});

type MeResponse = { role: string };
type SalesRow = { id: number; name: string; email: string | null; phone: string; city: string; slug: string; plan: string | null };

function actionLinkClassName() {
  return [
    "inline-flex items-center justify-center",
    "w-full max-w-[180px]",
    "rounded-lg px-3 py-1.5 text-sm font-medium",
    "border border-slate-200 bg-white text-slate-800",
    "hover:bg-slate-50 hover:border-slate-300",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--m360-primary)]"
  ].join(" ");
}

export default function SalesAdminPageClient() {
  const { data: me } = useCachedJson<MeResponse>("dash:me", "/api/me", { staleTimeMs: 60_000 });
  const isAdmin = me?.role === "admin";
  const { data: salesList, error: salesError, isLoading: salesLoading, refetch: refetchSales } =
    useCachedJson<SalesRow[]>("dash:sales:list", "/api/sales", { staleTimeMs: 30_000, enabled: isAdmin });

  if (me && !isAdmin) {
    return <div className="text-sm text-red-600">Hanya admin yang dapat mengelola data sales.</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Sales</h1>
          <p className="text-sm text-slate-600">Tambah sales baru dan lihat daftar sales aktif.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/admin/sales-enabled" className={actionLinkClassName()}>
            Enable/Disable Sales
          </Link>
        </div>
      </div>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Tambah Sales</h2>
        <SalesForm />
      </Card>

      <Card className="overflow-x-auto">
        {salesLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-28" },
              { key: "email", widthClass: "w-40" },
              { key: "phone", widthClass: "w-28" },
              { key: "city", widthClass: "w-28" },
              { key: "slug", widthClass: "w-28" },
              { key: "action", widthClass: "w-28" }
            ]}
            rows={8}
          />
        ) : salesError ? (
          <EditErrorState title="Gagal memuat sales" error={salesError} onRetry={refetchSales} />
        ) : !salesList ? (
          <EditErrorState title="Gagal memuat sales" error={"Data tidak tersedia."} onRetry={refetchSales} />
        ) : salesList.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada sales terdaftar.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2 hidden md:table-cell">Email</th>
                <th className="px-3 py-2 hidden lg:table-cell">Telepon</th>
                <th className="px-3 py-2">Kota</th>
                <th className="px-3 py-2 hidden xl:table-cell">Slug</th>
                <th className="px-3 py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {salesList.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{s.name}</td>
                  <td className="px-3 py-2 text-slate-700 hidden md:table-cell">
                    {s.email ? (
                      <span className="block max-w-[260px] truncate" title={s.email}>
                        {s.email}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-700 hidden lg:table-cell">{s.phone}</td>
                  <td className="px-3 py-2 text-slate-700">{s.city}</td>
                  <td className="px-3 py-2 text-slate-700 hidden xl:table-cell">
                    <span className="block max-w-[220px] truncate font-mono text-[12px]" title={s.slug}>
                      {s.slug}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex min-w-0 flex-col gap-2">
                      <Link href={`/${s.slug}`} target="_blank" rel="noreferrer" className={actionLinkClassName()}>
                        Buka profil
                      </Link>
                      <Link href={`/dashboard/sales/${s.id}/plan`} className={actionLinkClassName()}>
                        Kelola paket
                      </Link>
                      <SalesInviteActions salesId={s.id} email={s.email} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
