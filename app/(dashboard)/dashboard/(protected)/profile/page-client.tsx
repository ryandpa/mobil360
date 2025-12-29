"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../components/ui/card";
import Skeleton from "../../../../../components/ui/skeleton";
import { useCachedJson } from "../../../../../components/dashboard/data-cache";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";

const ProfileForm = dynamic(() => import("../../../../../components/forms/profile-form"), {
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

type MeResponse = { salesId: number | null; role: string };
type SalesDto = any;

export default function ProfilePageClient() {
  const { data: me, error: meError } = useCachedJson<MeResponse>("dash:me", "/api/me", { staleTimeMs: 60_000 });
  const salesId = me?.salesId ?? null;
  const { data: sales, error: salesError } = useCachedJson<SalesDto>(
    salesId ? `dash:sales:${salesId}` : "dash:sales:none",
    salesId ? `/api/sales/${salesId}` : "/api/me",
    { staleTimeMs: 60_000, enabled: !!salesId }
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Profil Sales</h1>
      <Card>
        {sales ? (
          <ProfileForm sales={sales} />
        ) : meError ? (
          <EditErrorState title="Gagal memuat sesi" error={meError} />
        ) : salesId === null && me ? (
          <EditErrorState title="Profil tidak tersedia" error="Akun ini tidak memiliki salesId." />
        ) : salesError ? (
          <EditErrorState title="Gagal memuat profil" error={salesError} />
        ) : (
          <ProfileFormLoading />
        )}
      </Card>
    </div>
  );
}

function ProfileFormLoading() {
  return (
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
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </div>
      <Skeleton className="h-10 w-32 rounded-xl" />
    </div>
  );
}
