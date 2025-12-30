"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Card from "../../../../../components/ui/card";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
import Skeleton from "../../../../../components/ui/skeleton";
import { formatDateTime } from "../../../../../lib/utils";
import ExportDropdown from "../../../../../components/leads/export-dropdown";
import type { LeadRow } from "../../../../../components/leads/leads-table";
import { useCachedJson } from "../../../../../components/dashboard/data-cache";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";
import { useCsrfToken } from "../../../../../components/lib/use-csrf-token";
import { invalidateDashboardCache } from "../../../../../components/dashboard/data-cache";
import { useToast } from "../../../../../components/ui/toast";

const LeadsTable = dynamic(() => import("../../../../../components/leads/leads-table"), {
  ssr: false,
  loading: () => (
    <SkeletonTable
      columns={[
        { key: "name", widthClass: "w-28" },
        { key: "contact", widthClass: "w-40" },
        { key: "interest", widthClass: "w-28" },
        { key: "source", widthClass: "w-24" },
        { key: "status", widthClass: "w-24" },
        { key: "last", widthClass: "w-28" },
        { key: "created", widthClass: "w-28" },
        { key: "action", widthClass: "w-20" }
      ]}
      rows={10}
    />
  )
});

type WaStatsResponse = {
  entrypoints: Array<{ entrypoint: string }>;
  cars: Array<{ id: number; brand: string; model: string; year: number }>;
  grouped: Array<{
    entrypoint: string;
    carId: string | null;
    clicks: number;
    firstSeen: string;
    lastSeen: string;
    sample: { pagePath: string | null; referrer: string | null } | null;
  }>;
};

function carTitle(car: { brand: string; model: string; year: number }) {
  return `${car.brand} ${car.model} ${car.year}`;
}

export default function LeadsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { csrfToken, refresh: refreshCsrf } = useCsrfToken();

  const waEntrypoint = searchParams.get("waEntrypoint") || "all";
  const waCarId = searchParams.get("waCarId") || "all";
  const fromQuery = searchParams.get("from");
  const toQuery = searchParams.get("to");
  const highlight = searchParams.get("highlight");
  const highlightLeadId = (() => {
    const n = Number(highlight);
    return Number.isInteger(n) && n > 0 ? n : null;
  })();

  const [entrypointDraft, setEntrypointDraft] = useState(waEntrypoint);
  const [carDraft, setCarDraft] = useState(waCarId);

  const waUrl = useMemo(() => {
    const qs = new URLSearchParams();
    if (entrypointDraft) qs.set("waEntrypoint", entrypointDraft);
    if (carDraft) qs.set("waCarId", carDraft);
    return `/api/leads/whatsapp-stats?${qs.toString()}`;
  }, [entrypointDraft, carDraft]);

  const waKey = useMemo(() => `dash:wa:${entrypointDraft}:${carDraft}`, [entrypointDraft, carDraft]);

  const {
    data: leads,
    error: leadsError,
    isLoading: leadsLoading,
    refetch: refetchLeads
  } = useCachedJson<LeadRow[]>("dash:leads:list", "/api/leads", { staleTimeMs: 30_000 });
  const {
    data: waStats,
    error: waError,
    isLoading: waLoading,
    refetch: refetchWa
  } = useCachedJson<WaStatsResponse>(waKey, waUrl, { staleTimeMs: 30_000 });

  const carById = useMemo(() => new Map((waStats?.cars ?? []).map((c) => [c.id, c])), [waStats?.cars]);

  useEffect(() => {
    if (!highlightLeadId) return;
    if (leadsLoading) return;
    if (!leads) return;

    const found = leads.some((l) => l.id === highlightLeadId);
    if (!found) {
      toast.error("Data tidak ditemukan");
      const qs = new URLSearchParams(searchParams.toString());
      qs.delete("highlight");
      router.replace(qs.toString() ? `?${qs.toString()}` : "?", { scroll: false });
      return;
    }

    const run = async () => {
      try {
        const token = csrfToken || (await refreshCsrf());
        if (!token) return;
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "x-csrf-token": token },
          body: JSON.stringify({ leadId: highlightLeadId, csrfToken: token })
        });
      } catch {
        // ignore
      } finally {
        invalidateDashboardCache(["dash:notifs:unread", "dash:notifs:list", "dash:leads:unread"]);
      }
    };

    void run();

    const t = window.setTimeout(() => {
      const qs = new URLSearchParams(searchParams.toString());
      qs.delete("highlight");
      router.replace(qs.toString() ? `?${qs.toString()}` : "?", { scroll: false });
    }, 700);

    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightLeadId, leadsLoading, leads]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
          <p className="text-sm text-slate-600">Daftar prospek masuk dari formulir atau WhatsApp.</p>
        </div>
        <div className="flex justify-end">
          <ExportDropdown from={fromQuery} to={toQuery} />
        </div>
      </div>

      <Card className="overflow-x-auto">
        {leadsLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-28" },
              { key: "contact", widthClass: "w-40" },
              { key: "interest", widthClass: "w-28" },
              { key: "source", widthClass: "w-24" },
              { key: "status", widthClass: "w-24" },
              { key: "last", widthClass: "w-28" },
              { key: "created", widthClass: "w-28" },
              { key: "action", widthClass: "w-20" }
            ]}
            rows={10}
          />
        ) : leadsError ? (
          <EditErrorState title="Gagal memuat leads" error={leadsError} onRetry={refetchLeads} />
        ) : (
          <LeadsTable highlightLeadId={highlightLeadId} initialLeads={leads ?? []} />
        )}
      </Card>

      <div className="pt-2">
        <h2 className="text-xl font-bold text-slate-900">WhatsApp Clicks</h2>
        <p className="text-sm text-slate-600">Ringkasan klik WhatsApp dari halaman publik (digrup per entrypoint & unit).</p>
      </div>

      <Card className="overflow-x-auto">
        <div className="space-y-4 p-4">
          {waLoading ? (
            <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
              <div className="space-y-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
              <div className="space-y-1">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Skeleton className="h-10 w-28 rounded-xl" />
              </div>
            </div>
          ) : waError ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={waError} onRetry={refetchWa} />
          ) : !waStats ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={"Data tidak tersedia."} onRetry={refetchWa} />
          ) : (
            <form
              className="grid gap-3 sm:grid-cols-3 sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                const qs = new URLSearchParams(searchParams.toString());
                qs.set("waEntrypoint", entrypointDraft || "all");
                qs.set("waCarId", carDraft || "all");
                router.replace(`/dashboard/leads?${qs.toString()}`);
              }}
            >
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Entrypoint</label>
                <select
                  value={entrypointDraft}
                  onChange={(e) => setEntrypointDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="all">Semua</option>
                  {waStats.entrypoints.map((e) => (
                    <option key={e.entrypoint} value={e.entrypoint}>
                      {e.entrypoint}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Unit</label>
                <select
                  value={carDraft}
                  onChange={(e) => setCarDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="all">Semua</option>
                  {waStats.cars
                    .slice()
                    .sort((a, b) => carTitle(a).localeCompare(carTitle(b)))
                    .map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {carTitle(c)}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--m360-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--m360-magenta-glow)]"
                >
                  Terapkan
                </button>
              </div>
            </form>
          )}

          {waLoading ? (
            <SkeletonTable
              columns={[
                { key: "entry", widthClass: "w-28" },
                { key: "unit", widthClass: "w-48" },
                { key: "clicks", widthClass: "w-16" },
                { key: "first", widthClass: "w-24" },
                { key: "last", widthClass: "w-24" },
                { key: "page", widthClass: "w-36" },
                { key: "ref", widthClass: "w-40" }
              ]}
              rows={6}
            />
          ) : waError ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={waError} onRetry={refetchWa} />
          ) : !waStats ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={"Data tidak tersedia."} onRetry={refetchWa} />
          ) : waStats.grouped.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada klik WhatsApp tercatat.</p>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="space-y-3 md:hidden">
                {waStats.grouped.map((g) => {
                  const parsedCarId = typeof g.carId === "string" ? Number(g.carId) : null;
                  const car = typeof parsedCarId === "number" && Number.isInteger(parsedCarId) ? carById.get(parsedCarId) : null;
                  return (
                    <div key={`${g.entrypoint}::${g.carId ?? "null"}`} className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{g.entrypoint}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{car ? carTitle(car) : "-"}</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">{g.clicks}x</span>
                      </div>
                      <div className="mt-3 grid gap-1 text-[11px] text-slate-600">
                        <div>First: {formatDateTime(g.firstSeen)}</div>
                        <div>Last: {formatDateTime(g.lastSeen)}</div>
                        <div className="truncate" title={g.sample?.pagePath ?? ""}>Page: {g.sample?.pagePath || "-"}</div>
                        <div className="truncate" title={g.sample?.referrer ?? ""}>Ref: {g.sample?.referrer || "-"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-[980px] w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-600">
                      <th className="px-3 py-2">Entrypoint</th>
                      <th className="px-3 py-2">Unit</th>
                      <th className="px-3 py-2">Clicks</th>
                      <th className="px-3 py-2">First seen</th>
                      <th className="px-3 py-2">Last seen</th>
                      <th className="px-3 py-2">Page</th>
                      <th className="px-3 py-2">Referrer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {waStats.grouped.map((g) => {
                      const parsedCarId = typeof g.carId === "string" ? Number(g.carId) : null;
                      const car = typeof parsedCarId === "number" && Number.isInteger(parsedCarId) ? carById.get(parsedCarId) : null;
                      return (
                        <tr key={`${g.entrypoint}::${g.carId ?? "null"}`} className="border-t border-slate-100">
                          <td className="px-3 py-2 font-medium text-slate-900">{g.entrypoint}</td>
                          <td className="px-3 py-2 text-slate-700">{car ? carTitle(car) : "-"}</td>
                          <td className="px-3 py-2 text-slate-700">{g.clicks}</td>
                          <td className="px-3 py-2 text-slate-700">{formatDateTime(g.firstSeen)}</td>
                          <td className="px-3 py-2 text-slate-700">{formatDateTime(g.lastSeen)}</td>
                          <td className="px-3 py-2 text-slate-700">{g.sample?.pagePath || "-"}</td>
                          <td className="px-3 py-2 text-slate-700">
                            {g.sample?.referrer ? (
                              <span className="block max-w-[320px] truncate" title={g.sample.referrer}>
                                {g.sample.referrer}
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
