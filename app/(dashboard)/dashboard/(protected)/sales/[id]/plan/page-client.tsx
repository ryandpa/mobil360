"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import Card from "../../../../../../../components/ui/card";
import Skeleton from "../../../../../../../components/ui/skeleton";
import { formatDateTime } from "../../../../../../../lib/utils";
import { getPlanConfigForSales, PLAN_CONFIGS } from "../../../../../../../lib/planConfig";
import { useCachedJson } from "../../../../../../../components/dashboard/data-cache";
import { EditErrorState, useEditResource } from "../../../../../../../components/dashboard/edit-resource";

const PlanForm = dynamic(() => import("../../../../../../../components/forms/plan-form"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
      <Skeleton className="h-10 w-40 rounded-xl" />
    </div>
  )
});

type MeResponse = { role: string };
type SalesDto = any;

export default function SalesPlanPageClient({ id }: { id: number }) {
  const { data: me } = useCachedJson<MeResponse>("dash:me", "/api/me", { staleTimeMs: 60_000 });
  const canAccess = me?.role === "admin" || me?.role === "owner";

  const { data: sales, isLoading, error, refetch } = useEditResource<SalesDto>(id, {
    keyPrefix: "dash:sales:",
    urlForId: (idNum) => `/api/sales/${idNum}`,
    staleTimeMs: 30_000,
    enabled: canAccess
  });

  if (me && !canAccess) {
    return <div className="text-sm text-red-600">Hanya admin/owner yang dapat mengubah paket.</div>;
  }

  const planConfig = sales ? getPlanConfigForSales(sales) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Paket Sales</h1>
          <p className="text-sm text-slate-600">Atur paket dan masa berlaku untuk {sales?.name ?? "..." }.</p>
        </div>
        <Link href="/dashboard/sales" className="text-sm text-blue-600 hover:text-blue-700">
          Kembali ke daftar sales
        </Link>
      </div>

      <Card className="space-y-2">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-72" />
          </div>
        ) : error ? (
          <EditErrorState error={error} onRetry={refetch} />
        ) : !sales || !planConfig ? (
          <EditErrorState error={"Data sales tidak ditemukan."} onRetry={refetch} />
        ) : (
          <>
            <p className="text-sm text-slate-700">
              Paket aktif: <span className="font-semibold">{PLAN_CONFIGS[planConfig.id].label}</span>
            </p>
            <p className="text-sm text-slate-700">
              Berlaku sampai: {sales.planExpiresAt ? formatDateTime(sales.planExpiresAt) : "Tanpa batas"}
            </p>
            <p className="text-xs text-slate-500">{PLAN_CONFIGS[planConfig.id].description}</p>
          </>
        )}
      </Card>

      <Card>
        {isLoading ? (
          <PlanFormLoading />
        ) : error ? (
          <EditErrorState error={error} onRetry={refetch} />
        ) : sales && planConfig ? (
          <PlanForm salesId={sales.id} plan={planConfig.id} planExpiresAt={sales.planExpiresAt ? String(sales.planExpiresAt) : null} />
        ) : (
          <EditErrorState error={"Data sales tidak ditemukan."} onRetry={refetch} />
        )}
      </Card>
    </div>
  );
}

function PlanFormLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-56 rounded-xl" />
      </div>
      <Skeleton className="h-10 w-40 rounded-xl" />
    </div>
  );
}
