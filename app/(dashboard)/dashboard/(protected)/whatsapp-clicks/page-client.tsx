"use client";

import Card from "../../../../../components/ui/card";
import { useCachedJson, invalidateDashboardCache } from "../../../../../components/dashboard/data-cache";
import { useCsrfToken } from "../../../../../components/lib/use-csrf-token";
import { useToast } from "../../../../../components/ui/toast";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";
import { formatDateTime } from "../../../../../lib/utils";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type ClickItem = {
  id: number;
  carId: string | null;
  entrypoint: string;
  pagePath: string | null;
  referrer: string | null;
  clickCount: number;
  firstClickedAt: string;
  lastClickedAt: string;
};

type CarLite = { id: number; brand: string; model: string; year: number };

type ClicksResponse = { items: ClickItem[]; cars: CarLite[] };

function carTitle(car: CarLite) {
  return `${car.brand} ${car.model} ${car.year}`;
}

export default function WhatsAppClicksPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { csrfToken, refresh: refreshCsrf } = useCsrfToken();

  const highlight = searchParams.get("highlight");
  const highlightId = (() => {
    const n = Number(highlight);
    return Number.isInteger(n) && n > 0 ? n : null;
  })();

  const [flashId, setFlashId] = useState<number | null>(null);

  const url = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set("limit", "120");
    if (highlightId) qs.set("highlight", String(highlightId));
    return `/api/dashboard/whatsapp-clicks?${qs.toString()}`;
  }, [highlightId]);

  const { data, error, isLoading, refetch } = useCachedJson<ClicksResponse>("dash:wa-clicks:list", url, {
    staleTimeMs: 15_000
  });

  const carById = useMemo(() => new Map((data?.cars ?? []).map((c) => [c.id, c])), [data?.cars]);
  const items = Array.isArray(data?.items) ? data!.items : [];

  useEffect(() => {
    if (!highlightId) return;
    if (isLoading) return;
    if (!data) return;

    const found = items.some((x) => x.id === highlightId);
    if (!found) {
      toast.error("Data tidak ditemukan");
      const qs = new URLSearchParams(searchParams.toString());
      qs.delete("highlight");
      router.replace(qs.toString() ? `?${qs.toString()}` : "?", { scroll: false });
      return;
    }

    setFlashId(highlightId);
    const el = document.getElementById(`wa-click-${highlightId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });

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

    const t = window.setTimeout(() => setFlashId(null), 2800);
    const clear = window.setTimeout(() => {
      const qs = new URLSearchParams(searchParams.toString());
      qs.delete("highlight");
      router.replace(qs.toString() ? `?${qs.toString()}` : "?", { scroll: false });
    }, 700);

    return () => {
      window.clearTimeout(t);
      window.clearTimeout(clear);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, highlightId, isLoading]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">WhatsApp Clicks</h1>
        <p className="text-sm text-slate-600">Daftar klik WhatsApp terbaru dari halaman publik (per sesi).</p>
      </div>

      <Card className="p-4">
        {isLoading ? (
          <p className="text-sm text-slate-600">Memuat...</p>
        ) : error ? (
          <EditErrorState title="Gagal memuat WhatsApp clicks" error={error} onRetry={refetch} />
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada klik WhatsApp tercatat.</p>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {items.map((it) => {
                const carIdNum = it.carId ? Number(it.carId) : null;
                const car = typeof carIdNum === "number" && Number.isInteger(carIdNum) ? carById.get(carIdNum) : null;
                const highlightClass = flashId === it.id ? "bg-amber-50 ring-1 ring-amber-200" : "bg-white";
                return (
                  <div
                    key={it.id}
                    id={`wa-click-${it.id}`}
                    className={`rounded-2xl border border-slate-200 p-4 ${highlightClass}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{it.entrypoint}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{car ? carTitle(car) : it.carId ? `Car ID: ${it.carId}` : "-"}</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
                        {it.clickCount}x
                      </span>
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

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-[980px] w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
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
                  {items.map((it) => {
                    const carIdNum = it.carId ? Number(it.carId) : null;
                    const car = typeof carIdNum === "number" && Number.isInteger(carIdNum) ? carById.get(carIdNum) : null;
                    const highlightClass = flashId === it.id ? "bg-amber-50 ring-1 ring-amber-200" : "";
                    return (
                      <tr
                        key={it.id}
                        id={`wa-click-${it.id}`}
                        className={`border-t border-slate-100 ${highlightClass}`}
                      >
                        <td className="px-3 py-2 font-medium text-slate-900">{it.entrypoint}</td>
                        <td className="px-3 py-2 text-slate-700">{car ? carTitle(car) : it.carId ? `Car ID: ${it.carId}` : "-"}</td>
                        <td className="px-3 py-2 text-slate-700">{it.clickCount}</td>
                        <td className="px-3 py-2 text-slate-700">{formatDateTime(it.firstClickedAt)}</td>
                        <td className="px-3 py-2 text-slate-700">{formatDateTime(it.lastClickedAt)}</td>
                        <td className="px-3 py-2 text-slate-700">{it.pagePath || "-"}</td>
                        <td className="px-3 py-2 text-slate-700">
                          {it.referrer ? (
                            <span className="block max-w-[360px] truncate" title={it.referrer}>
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
      </Card>
    </div>
  );
}

