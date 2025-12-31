"use client";

import Card from "../../../../../components/ui/card";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
import Skeleton from "../../../../../components/ui/skeleton";
import { useCachedJson, invalidateDashboardCache } from "../../../../../components/dashboard/data-cache";
import { useCsrfToken } from "../../../../../components/lib/use-csrf-token";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";
import { formatDateTime } from "../../../../../lib/utils";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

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

type CarLite = { id: number; brand: string; model: string; year: number };

function carTitle(car: CarLite) {
  return `${car.brand} ${car.model} ${car.year}`;
}

type RecentWaClickItem = {
  id: number;
  carId: string | null;
  entrypoint: string;
  pagePath: string | null;
  referrer: string | null;
  clickCount: number;
  firstClickedAt: string;
  lastClickedAt: string;
};

type RecentWaClicksResponse = { items: RecentWaClickItem[]; cars: CarLite[] };

export default function WhatsAppClicksPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { csrfToken, refresh: refreshCsrf } = useCsrfToken();
  const searchParamsString = searchParams.toString();

  const waEntrypoint = searchParams.get("waEntrypoint") || "all";
  const waCarId = searchParams.get("waCarId") || "all";
  const highlight = searchParams.get("highlight");
  const highlightId = (() => {
    const n = Number(highlight);
    return Number.isInteger(n) && n > 0 ? n : null;
  })();

  const [entrypointDraft, setEntrypointDraft] = useState(waEntrypoint);
  const [carDraft, setCarDraft] = useState(waCarId);

  useEffect(() => setEntrypointDraft(waEntrypoint), [waEntrypoint]);
  useEffect(() => setCarDraft(waCarId), [waCarId]);

  const waUrl = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set("waEntrypoint", waEntrypoint);
    qs.set("waCarId", waCarId);
    return `/api/leads/whatsapp-stats?${qs.toString()}`;
  }, [waEntrypoint, waCarId]);

  const waKey = useMemo(() => `dash:wa-stats:${waEntrypoint}:${waCarId}`, [waEntrypoint, waCarId]);

  const { data: waStats, error, isLoading, refetch } = useCachedJson<WaStatsResponse>(waKey, waUrl, { staleTimeMs: 120_000 });

  const carById = useMemo(() => new Map((waStats?.cars ?? []).map((c) => [c.id, c])), [waStats?.cars]);

  const recentUrl = useMemo(() => {
    const qs = new URLSearchParams({ limit: "120" });
    if (highlightId) qs.set("highlight", String(highlightId));
    return `/api/dashboard/whatsapp-clicks?${qs.toString()}`;
  }, [highlightId]);

  const recentKey = useMemo(() => `dash:wa-clicks:recent:${highlightId ?? 0}`, [highlightId]);
  const {
    data: recent,
    error: recentError,
    isLoading: recentLoading,
    refetch: refetchRecent
  } = useCachedJson<RecentWaClicksResponse>(recentKey, recentUrl, { staleTimeMs: 15_000 });

  const recentCarById = useMemo(() => new Map((recent?.cars ?? []).map((c) => [c.id, c])), [recent?.cars]);

  const [flashId, setFlashId] = useState<number | null>(null);
  const highlightHandledRef = useRef(false);

  useEffect(() => {
    if (!highlightId) return;

    const run = async () => {
      try {
        const token = csrfToken || (await refreshCsrf());
        if (!token) return;
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "x-csrf-token": token },
          body: JSON.stringify({ waClickId: highlightId, csrfToken: token })
        });
      } catch {
        // ignore
      } finally {
        invalidateDashboardCache(["dash:notifs:unread", "dash:notifs:list"]);
      }
    };
    void run();
  }, [csrfToken, highlightId, refreshCsrf]);

  useEffect(() => {
    if (!highlightId) {
      highlightHandledRef.current = false;
      return;
    }
    if (highlightHandledRef.current) return;
    if (recentLoading) return;
    if (!recent && !recentError) return;

    highlightHandledRef.current = true;

    const el = document.getElementById(`wa-click-${highlightId}`);
    if (el) {
      setFlashId(highlightId);
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => setFlashId(null), 2800);
    }

    const clear = window.setTimeout(() => {
      const qs = new URLSearchParams(searchParamsString);
      qs.delete("highlight");
      router.replace(qs.toString() ? `?${qs.toString()}` : "?", { scroll: false });
    }, 700);

    return () => {
      window.clearTimeout(clear);
    };
  }, [highlightId, recentLoading, recent, recentError, router, searchParamsString]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">WhatsApp Clicks</h1>
        <p className="text-sm text-slate-600">Ringkasan klik WhatsApp dari halaman publik (digrup per entrypoint & unit).</p>
      </div>

      <Card className="overflow-x-auto">
        <div className="space-y-4 p-4">
          {isLoading ? (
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
          ) : error ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={error} onRetry={refetch} />
          ) : !waStats ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={"Data tidak tersedia."} onRetry={refetch} />
          ) : (
            <form
              className="grid gap-3 sm:grid-cols-3 sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                const qs = new URLSearchParams(searchParams.toString());
                qs.set("waEntrypoint", entrypointDraft || "all");
                qs.set("waCarId", carDraft || "all");
                router.replace(`/dashboard/whatsapp-clicks?${qs.toString()}`);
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

          {isLoading ? (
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
          ) : error ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={error} onRetry={refetch} />
          ) : !waStats ? (
            <EditErrorState title="Gagal memuat WhatsApp clicks" error={"Data tidak tersedia."} onRetry={refetch} />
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
                        <div className="truncate" title={g.sample?.pagePath ?? ""}>
                          Page: {g.sample?.pagePath || "-"}
                        </div>
                        <div className="truncate" title={g.sample?.referrer ?? ""}>
                          Ref: {g.sample?.referrer || "-"}
                        </div>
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

      <Card className="overflow-x-auto">
        <div className="space-y-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Klik terbaru</h2>
              <p className="text-sm text-slate-600">Daftar sesi klik terbaru (untuk notifikasi & highlight).</p>
            </div>
            <button
              type="button"
              onClick={() => invalidateDashboardCache(["dash:wa-clicks:recent"])}
              className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200"
            >
              Refresh
            </button>
          </div>

          {recentLoading ? (
            <SkeletonTable
              columns={[
                { key: "id", widthClass: "w-16" },
                { key: "entry", widthClass: "w-28" },
                { key: "car", widthClass: "w-48" },
                { key: "count", widthClass: "w-16" },
                { key: "first", widthClass: "w-24" },
                { key: "last", widthClass: "w-24" },
                { key: "page", widthClass: "w-36" },
                { key: "ref", widthClass: "w-40" }
              ]}
              rows={6}
            />
          ) : recentError ? (
            <EditErrorState title="Gagal memuat klik terbaru" error={recentError} onRetry={refetchRecent} />
          ) : !recent ? (
            <EditErrorState title="Gagal memuat klik terbaru" error={"Data tidak tersedia."} onRetry={refetchRecent} />
          ) : recent.items.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada klik WhatsApp tercatat.</p>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {recent.items.map((it) => {
                  const carIdNum = it.carId ? Number(it.carId) : null;
                  const car = typeof carIdNum === "number" && Number.isInteger(carIdNum) ? recentCarById.get(carIdNum) : null;
                  const isFlash = flashId === it.id;
                  return (
                    <div
                      key={it.id}
                      id={`wa-click-${it.id}`}
                      className={[
                        "rounded-2xl border bg-white p-4 transition",
                        isFlash ? "border-emerald-300 bg-emerald-50" : "border-slate-200"
                      ].join(" ")}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">#{it.id} ƒ?› {it.entrypoint}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{car ? carTitle(car) : it.carId ? `Car ID: ${it.carId}` : "-"}</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">{it.clickCount}x</span>
                      </div>
                      <div className="mt-3 grid gap-1 text-[11px] text-slate-600">
                        <div>First: {formatDateTime(it.firstClickedAt)}</div>
                        <div>Last: {formatDateTime(it.lastClickedAt)}</div>
                        <div className="truncate" title={it.pagePath ?? ""}>
                          Page: {it.pagePath || "-"}
                        </div>
                        <div className="truncate" title={it.referrer ?? ""}>
                          Ref: {it.referrer || "-"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-[980px] w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-600">
                      <th className="px-3 py-2">ID</th>
                      <th className="px-3 py-2">Entrypoint</th>
                      <th className="px-3 py-2">Unit</th>
                      <th className="px-3 py-2">Clicks</th>
                      <th className="px-3 py-2">First</th>
                      <th className="px-3 py-2">Last</th>
                      <th className="px-3 py-2">Page</th>
                      <th className="px-3 py-2">Referrer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.items.map((it) => {
                      const carIdNum = it.carId ? Number(it.carId) : null;
                      const car = typeof carIdNum === "number" && Number.isInteger(carIdNum) ? recentCarById.get(carIdNum) : null;
                      const isFlash = flashId === it.id;
                      return (
                        <tr
                          key={it.id}
                          id={`wa-click-${it.id}`}
                          className={[
                            "border-t border-slate-100",
                            isFlash ? "bg-emerald-50 ring-1 ring-inset ring-emerald-200" : ""
                          ].join(" ")}
                        >
                          <td className="px-3 py-2 font-semibold text-slate-900">#{it.id}</td>
                          <td className="px-3 py-2 font-medium text-slate-900">{it.entrypoint}</td>
                          <td className="px-3 py-2 text-slate-700">{car ? carTitle(car) : it.carId ? `Car ID: ${it.carId}` : "-"}</td>
                          <td className="px-3 py-2 text-slate-700">{it.clickCount}</td>
                          <td className="px-3 py-2 text-slate-700">{formatDateTime(it.firstClickedAt)}</td>
                          <td className="px-3 py-2 text-slate-700">{formatDateTime(it.lastClickedAt)}</td>
                          <td className="px-3 py-2 text-slate-700">{it.pagePath || "-"}</td>
                          <td className="px-3 py-2 text-slate-700">
                            {it.referrer ? (
                              <span className="block max-w-[320px] truncate" title={it.referrer}>
                                {it.referrer}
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
