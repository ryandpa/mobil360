"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";
import { useCachedJson } from "../../../../../../components/dashboard/data-cache";

const CarForm = dynamic(() => import("../../../../../../components/forms/car-form"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4">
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
  )
});

type StatsResponse = { sales: { plan: string } | null };

export default function NewCarPageClient() {
  const { data: stats } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000 });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Tambah Mobil</h1>
      <Card>
        <CarForm submitUrl="/api/cars" plan={stats?.sales?.plan} />
      </Card>
    </div>
  );
}

