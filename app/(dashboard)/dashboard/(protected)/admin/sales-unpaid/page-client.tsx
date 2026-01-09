"use client";

import Link from "next/link";
import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";
import { SkeletonTable } from "../../../../../../components/ui/skeletons";
import { useCachedJson } from "../../../../../../components/dashboard/data-cache";
import { EditErrorState } from "../../../../../../components/dashboard/edit-resource";

type MeResponse = { role: string };
type SalesRow = {
  id: number;
  name: string;
  email: string | null;
  whatsapp: string | null;
  city: string | null;
  plan: string | null;
  createdAt: string;
};

export default function SalesUnpaidPageClient() {
  const { data: me } = useCachedJson<MeResponse>("dash:me", "/api/me", { staleTimeMs: 60_000 });
  const canAccess = me?.role === "admin" || me?.role === "owner";
  const { data: salesList, error: salesError, isLoading: salesLoading, refetch: refetchSales } = useCachedJson<SalesRow[]>(
    "dash:sales:unpaid",
    "/api/sales?paymentStatus=unpaid",
    {
      staleTimeMs: 30_000,
      enabled: canAccess
    }
  );

  if (me && !canAccess) {
    return <p className="text-sm text-red-600">Hanya admin/owner yang dapat mengakses halaman ini.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-slate-900">Sales Unpaid</h1>
        <p className="text-sm text-slate-600">Tinjau pendaftaran baru dan aktifkan setelah pembayaran.</p>
      </div>

      <Card className="overflow-x-auto">
        {salesLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-24" },
              { key: "email", widthClass: "w-32" },
              { key: "wa", widthClass: "w-24" },
              { key: "city", widthClass: "w-24" },
              { key: "plan", widthClass: "w-20" },
              { key: "date", widthClass: "w-20" },
              { key: "action", widthClass: "w-16" }
            ]}
            rows={8}
          />
        ) : salesError ? (
          <EditErrorState title="Gagal memuat sales unpaid" error={salesError} onRetry={refetchSales} />
        ) : !salesList ? (
          <EditErrorState title="Gagal memuat sales unpaid" error={"Data tidak tersedia."} onRetry={refetchSales} />
        ) : salesList.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada pendaftaran baru.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">WhatsApp</th>
                <th className="px-3 py-2">Kota</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Tanggal</th>
                <th className="px-3 py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {salesList.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{s.name}</td>
                  <td className="px-3 py-2 text-slate-700">{s.email ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{s.whatsapp ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{s.city ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-700 capitalize">{s.plan ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-500">
                    {new Date(s.createdAt).toLocaleString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit"
                    })}
                  </td>
                  <td className="px-3 py-2 text-blue-600 hover:text-blue-700">
                    <Link href={`/dashboard/admin/sales-unpaid/${s.id}`}>Review</Link>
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
