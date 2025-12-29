"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";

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

export default function NewPromoPageClient() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Tambah Promo</h1>
      <Card>
        <PromoForm submitUrl="/api/promos" />
      </Card>
    </div>
  );
}

