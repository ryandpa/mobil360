"use client";

import { useState } from "react";
import Card from "../../../../../components/ui/card";
import Button from "../../../../../components/ui/button";
import { useCachedJson, invalidateDashboardCache } from "../../../../../components/dashboard/data-cache";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";
import Switch from "../../../../../components/ui/switch";
import { useToast } from "../../../../../components/ui/toast";
import { useCsrfToken } from "../../../../../components/lib/use-csrf-token";
import dynamic from "next/dynamic";

const DeleteButton = dynamic(() => import("../../../../../components/forms/delete-button"), {
  ssr: false,
  loading: () => <span className="inline-block h-9 w-20 rounded-xl bg-slate-100" aria-hidden="true" />
});

type TestimonialRow = {
  id: number;
  customerName: string;
  rating: number;
  message: string;
  token?: string;
  isUsed?: boolean;
  isVisible?: boolean;
};

type StatsResponse = { plan: { maxTestimonials: number | null } | null };

export default function TestimonialsPageClient() {
  const toast = useToast();
  const { csrfToken, refresh } = useCsrfToken();
  const [generating, setGenerating] = useState(false);

  const {
    data: testimonials,
    error: testimonialsError,
    isLoading: testimonialsLoading,
    refetch: refetchTestimonials,
    mutate: mutateTestimonials
  } = useCachedJson<TestimonialRow[]>("dash:testimonials:list", "/api/testimonials", { staleTimeMs: 30_000 }); // faster stale time for updates
  const { data: stats } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000 });

  const max = stats?.plan?.maxTestimonials ?? null;
  // Limit logic applies to TOTAL testimonials or just active? Usually total stored.
  // Dashboard requirement: "Limit: Sales can only have max 5 active (unused) links."
  // Plan limit might still apply to total testimonials.
  const reachedLimit = max !== null && Array.isArray(testimonials) ? testimonials.length >= max : false;

  const handleGenerateLink = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/testimonials/generate-link", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal generate link");

      // Auto copy to clipboard
      if (data.link) {
        navigator.clipboard.writeText(data.link);
        toast.success("Link berhasil dibuat & disalin ke clipboard!");
      } else {
        toast.success("Link berhasil dibuat. Cek tabel di bawah.");
      }

      invalidateDashboardCache(["dash:testimonials:list"]); // Refresh list
    } catch (e: any) {
      toast.error(e.message || "Gagal generate link");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyLink = (token: string) => {
    const url = `${window.location.origin}/review/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Link review berhasil disalin ke clipboard.");
  };

  const handleToggleVisibility = async (id: number, newState: boolean) => {
    // Optimistic update
    const previousData = testimonials;

    // Immediately update UI
    if (testimonials) {
      const updated = testimonials.map(t => t.id === id ? { ...t, isVisible: newState } : t);
      mutateTestimonials(updated);
    }

    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap");

      const res = await fetch(`/api/testimonials/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: newState, csrfToken: token })
      });

      if (!res.ok) throw new Error("Gagal update visibilitas");

      toast.success(newState ? "Testimoni ditampilkan" : "Testimoni disembunyikan");
      // invalidateDashboardCache(["dash:testimonials:list"]); // Optional: eventual consistency
    } catch (e) {
      // Revert on error
      if (previousData) mutateTestimonials(previousData);
      toast.error("Gagal mengubah status.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Testimoni</h1>
          <p className="text-sm text-slate-600">Bagikan link review ke customer untuk mendapatkan testimoni.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Button onClick={handleGenerateLink} disabled={generating || reachedLimit}>
            {generating ? "Membuat..." : "Buat Link Review"}
          </Button>
          {testimonials && reachedLimit && <p className="text-xs text-red-600">Kuota testimoni paket Anda penuh.</p>}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {testimonialsLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-28" },
              { key: "status", widthClass: "w-32" },
              { key: "msg", widthClass: "w-48" },
              { key: "action", widthClass: "w-16", align: "right" }
            ]}
            rows={5}
          />
        ) : testimonialsError ? (
          <EditErrorState title="Gagal memuat testimoni" error={testimonialsError} onRetry={refetchTestimonials} />
        ) : !testimonials || testimonials.length === 0 ? (
          <div className="p-8 text-center text-slate-600">
            <p>Belum ada testimoni.</p>
            <p className="text-sm mt-1">Klik "Buat Link Review" untuk mulai mengumpulkan ulasan.</p>
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600 border-b border-slate-100">
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Status / Rating</th>
                <th className="px-4 py-3 font-medium">Pesan</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {testimonials.map((item) => {
                const isDraft = !item.isUsed;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3 align-top">
                      <p className={`font-medium ${isDraft ? "text-slate-400 italic" : "text-slate-900"}`}>
                        {item.customerName}
                      </p>
                      {isDraft && <span className="text-[10px] uppercase tracking-wide text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100 font-semibold">Menunggu Review</span>}
                    </td>
                    <td className="px-4 py-3 align-top">
                      {isDraft ? (
                        <div className="flex flex-col items-start gap-1">
                          <button
                            onClick={() => item.token && handleCopyLink(item.token)}
                            className="text-xs font-semibold text-blue-600 hover:underline hover:text-blue-700 flex items-center gap-1"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 012 2v-8a2 2 0 01-2-2h-8a2 2 0 01-2 2v8a2 2 0 012 2z"></path></svg>
                            Copy Link
                          </button>
                          <p className="text-[10px] text-slate-400">Exp: 48 jam</p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-yellow-500 font-bold">★ {item.rating}</span>
                          <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
                            <span className="text-xs text-slate-500">Tampil:</span>
                            <Switch
                              checked={!!item.isVisible}
                              onChange={(val) => handleToggleVisibility(item.id, val)}
                            />
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-slate-600 max-w-xs break-words">
                      {isDraft ? (
                        <span className="text-slate-400 text-xs italic">Menunggu customer mengisi ulasan...</span>
                      ) : (
                        item.message
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-right space-x-2">
                      <DeleteButton url={`/api/testimonials/${item.id}`} label="Hapus" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {/* Help text */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 text-sm text-blue-900">
        <p className="font-semibold">Cara kerja testimoni baru:</p>
        <ul className="list-disc list-inside mt-1 space-y-1 text-blue-800/80">
          <li>Klik "Buat Link Review" untuk mendapatkan link unik.</li>
          <li>Kirim link tersebut ke customer Anda.</li>
          <li>Setelah customer mengisi review, status akan berubah dan Anda bisa menampilkannya di profil.</li>
          <li>Link hanya berlaku selama 48 jam untuk keamanan.</li>
        </ul>
      </div>
    </div>
  );
}
