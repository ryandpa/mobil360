"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../../../components/ui/card";
import Skeleton from "../../../../../../../components/ui/skeleton";
import { formatDate } from "../../../../../../../lib/utils";
import { useCachedJson } from "../../../../../../../components/dashboard/data-cache";
import { EditErrorState, useEditResource } from "../../../../../../../components/dashboard/edit-resource";

const ActivateSales = dynamic(() => import("../../../../../../../components/admin/activate-sales"), {
  ssr: false,
  loading: () => <Skeleton className="h-10 w-52 rounded-xl" />
});

type MeResponse = { role: string };
type SalesDto = any;

export default function SalesUnpaidDetailClient({ id }: { id: number }) {
  const { data: me } = useCachedJson<MeResponse>("dash:me", "/api/me", { staleTimeMs: 60_000 });
  const canAccess = me?.role === "admin" || me?.role === "owner";
  const { data: sales, isLoading, error, refetch } = useEditResource<SalesDto>(id, {
    keyPrefix: "dash:sales:",
    urlForId: (idNum) => `/api/sales/${idNum}`,
    staleTimeMs: 30_000,
    enabled: canAccess
  });

  if (me && !canAccess) {
    return <p className="text-sm text-red-600">Hanya admin/owner yang dapat mengakses halaman ini.</p>;
  }

  if (sales && sales.paymentStatus === "paid") {
    return <p className="text-sm text-emerald-700">Sales sudah aktif.</p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Review Pendaftaran Sales</h1>
        <p className="text-sm text-slate-600">Pastikan data sesuai lalu aktifkan akun.</p>
      </div>

      <Card className="space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-56" />
            <div className="grid gap-2 sm:grid-cols-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-48" />
            </div>
          </div>
        ) : error ? (
          <EditErrorState error={error} onRetry={refetch} />
        ) : (
          <>
            <h2 className="text-lg font-semibold text-slate-900">{sales.name}</h2>
            <div className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
              <p>
                <span className="font-medium">Email:</span> {sales.email ?? "-"}
              </p>
              <p>
                <span className="font-medium">WhatsApp:</span> {sales.whatsapp}
              </p>
              <p>
                <span className="font-medium">Telepon:</span> {sales.phone}
              </p>
              <p>
                <span className="font-medium">Kota:</span> {sales.city}
              </p>
              <p>
                <span className="font-medium">Slug:</span> {sales.slug}
              </p>
              <p>
                <span className="font-medium">Plan diminta:</span> {sales.plan}
              </p>
              <p>
                <span className="font-medium">Tanggal daftar:</span> {formatDate(sales.createdAt)}
              </p>
              <p>
                <span className="font-medium">Dealer:</span> {sales.dealership ?? "-"}
              </p>
            </div>
            {sales.bio && <p className="text-sm text-slate-700">Bio: {sales.bio}</p>}
          </>
        )}
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Aktifkan & Tandai PAID</h3>
        {isLoading ? (
          <Skeleton className="h-10 w-52 rounded-xl" />
        ) : error ? (
          <EditErrorState error={error} onRetry={refetch} />
        ) : sales ? (
          <ActivateSales salesId={sales.id} email={sales.email ?? ""} defaultPlan={sales.plan as any} />
        ) : (
          <EditErrorState error={"Data sales tidak ditemukan."} onRetry={refetch} />
        )}
      </Card>
    </div>
  );
}
