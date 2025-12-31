"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import Card from "../../../../../components/ui/card";
import Button from "../../../../../components/ui/button";
import LinkButton from "../../../../../components/ui/link-button";
import { useCachedJson } from "../../../../../components/dashboard/data-cache";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";

const DeleteButton = dynamic(() => import("../../../../../components/forms/delete-button"), {
  ssr: false,
  loading: () => <span className="inline-block h-9 w-20 rounded-xl bg-slate-100" aria-hidden="true" />
});

type TestimonialRow = {
  id: number;
  customerName: string;
  rating: number;
  message: string;
};

type StatsResponse = { plan: { maxTestimonials: number | null } | null };

export default function TestimonialsPageClient() {
  const {
    data: testimonials,
    error: testimonialsError,
    isLoading: testimonialsLoading,
    refetch: refetchTestimonials
  } = useCachedJson<TestimonialRow[]>("dash:testimonials:list", "/api/testimonials", { staleTimeMs: 120_000 });
  const { data: stats } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000 });

  const max = stats?.plan?.maxTestimonials ?? null;
  const reachedLimit = max !== null && Array.isArray(testimonials) ? testimonials.length >= max : false;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Testimoni</h1>
          <p className="text-sm text-slate-600">Tambah testimoni pelanggan untuk meningkatkan kepercayaan.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {testimonials ? (
            <Link href="/dashboard/testimonials/new">
              <Button disabled={reachedLimit}>Tambah Testimoni</Button>
            </Link>
          ) : (
            <div className="h-10 w-36 rounded-xl bg-slate-100" aria-hidden="true" />
          )}
          {testimonials && reachedLimit && <p className="text-xs text-red-600">Kuota testimoni paket Anda sudah penuh.</p>}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {testimonialsLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-28" },
              { key: "rating", widthClass: "w-20" },
              { key: "msg", widthClass: "w-48" },
              { key: "action", widthClass: "w-16", align: "right" }
            ]}
            rows={8}
          />
        ) : testimonialsError ? (
          <EditErrorState title="Gagal memuat testimoni" error={testimonialsError} onRetry={refetchTestimonials} />
        ) : !testimonials ? (
          <EditErrorState title="Gagal memuat testimoni" error={"Data tidak tersedia."} onRetry={refetchTestimonials} />
        ) : testimonials.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada testimoni.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Rating</th>
                <th className="px-3 py-2">Pesan</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {testimonials.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{item.customerName}</td>
                  <td className="px-3 py-2 text-slate-700">{item.rating} / 5</td>
                  <td className="px-3 py-2 text-slate-700">{item.message}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <LinkButton href={`/dashboard/testimonials/${item.id}`}>Edit</LinkButton>
                    <DeleteButton url={`/api/testimonials/${item.id}`} label="Hapus" />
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
