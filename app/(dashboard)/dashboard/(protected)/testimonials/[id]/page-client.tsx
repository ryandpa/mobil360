"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";
import { EditErrorState, useEditResource } from "../../../../../../components/dashboard/edit-resource";

const TestimonialForm = dynamic(() => import("../../../../../../components/forms/testimonial-form"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
      <Skeleton className="h-10 w-32 rounded-xl" />
    </div>
  )
});

type TestimonialDto = any;

export default function EditTestimonialPageClient({ id }: { id: number }) {
  const { data: testimonial, isLoading, error, refetch } = useEditResource<TestimonialDto>(id, {
    keyPrefix: "dash:testimonial:",
    urlForId: (idNum) => `/api/testimonials/${idNum}`,
    staleTimeMs: 30_000
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Edit Testimoni</h1>
      <Card>
        {isLoading ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        ) : error ? (
          <EditErrorState error={error} onRetry={refetch} />
        ) : (
          <TestimonialForm testimonial={testimonial} submitUrl={`/api/testimonials/${testimonial.id}`} method="PATCH" />
        )}
      </Card>
    </div>
  );
}
