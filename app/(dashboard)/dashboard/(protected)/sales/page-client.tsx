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
      </div>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Tambah Sales</h2>
        <SalesForm />
      </Card>

      <Card className="overflow-x-auto">
        {salesLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-24" },
              { key: "email", widthClass: "w-32" },
              { key: "phone", widthClass: "w-24" },
              { key: "city", widthClass: "w-24" },
              { key: "slug", widthClass: "w-20" },
              { key: "profile", widthClass: "w-20" },
              { key: "plan", widthClass: "w-24" },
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
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Telepon</th>
                <th className="px-3 py-2">Kota</th>
                <th className="px-3 py-2">Slug</th>
                <th className="px-3 py-2">Profil</th>
                <th className="px-3 py-2">Paket</th>
                <th className="px-3 py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {salesList.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{s.name}</td>
                  <td className="px-3 py-2 text-slate-700">{s.email || "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{s.phone}</td>
                  <td className="px-3 py-2 text-slate-700">{s.city}</td>
                  <td className="px-3 py-2 text-slate-700">{s.slug}</td>
                  <td className="px-3 py-2 text-blue-600 hover:text-blue-700">
                    <Link href={`/${s.slug}`} target="_blank" rel="noreferrer">
                      Buka profil
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-blue-600 hover:text-blue-700">
                    <Link href={`/dashboard/sales/${s.id}/plan`}>Kelola paket</Link>
                  </td>
                  <td className="px-3 py-2">
                    <SalesInviteActions salesId={s.id} email={s.email} />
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
