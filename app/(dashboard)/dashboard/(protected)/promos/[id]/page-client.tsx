"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";
import { EditErrorState, useEditResource } from "../../../../../../components/dashboard/edit-resource";

const PromoForm = dynamic(() => import("../../../../../../components/forms/promo-form"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
      <Skeleton className="h-10 w-32 rounded-xl" />
    </div>
  )
});

type PromoDto = any;

export default function EditPromoPageClient({ id }: { id: number }) {
  const { data: promo, isLoading, error, refetch } = useEditResource<PromoDto>(id, {
    keyPrefix: "dash:promo:",
    urlForId: (idNum) => `/api/promos/${idNum}`,
    staleTimeMs: 30_000
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Edit Promo</h1>
      <Card>
        {isLoading ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        ) : error ? (
          <EditErrorState error={error} onRetry={refetch} />
        ) : (
          <PromoForm promo={promo} submitUrl={`/api/promos/${promo.id}`} method="PATCH" />
        )}
      </Card>
    </div>
  );
}
