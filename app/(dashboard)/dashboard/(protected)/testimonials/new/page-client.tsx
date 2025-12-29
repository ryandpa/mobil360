"use client";

import dynamic from "next/dynamic";
import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";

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

export default function NewTestimonialPageClient() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Tambah Testimoni</h1>
      <Card>
        <TestimonialForm submitUrl="/api/testimonials" />
      </Card>
    </div>
  );
}

