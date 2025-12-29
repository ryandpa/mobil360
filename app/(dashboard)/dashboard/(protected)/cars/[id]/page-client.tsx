"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";
import { EditErrorState, useEditResource } from "../../../../../../components/dashboard/edit-resource";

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

type CarWithImages = any;

export default function EditCarPageClient({ id }: { id: number }) {
  const { data: car, isLoading, error, refetch } = useEditResource<CarWithImages>(id, {
    keyPrefix: "dash:car:",
    urlForId: (idNum) => `/api/cars/${idNum}`,
    staleTimeMs: 30_000
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Edit Mobil</h1>
      <Card>
        {isLoading ? (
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
        ) : error ? (
          <EditErrorState error={error} onRetry={refetch} />
        ) : (
          <CarForm car={car} submitUrl={`/api/cars/${car.id}`} method="PATCH" plan={car?.sales?.plan} />
        )}
      </Card>
    </div>
  );
}
