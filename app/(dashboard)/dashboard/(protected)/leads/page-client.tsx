"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Card from "../../../../../components/ui/card";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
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

export default function LeadsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { csrfToken, refresh: refreshCsrf } = useCsrfToken();

  const fromQuery = searchParams.get("from");
  const toQuery = searchParams.get("to");
  const highlight = searchParams.get("highlight");
  const highlightLeadId = (() => {
    const n = Number(highlight);
    return Number.isInteger(n) && n > 0 ? n : null;
  })();

  const {
    data: leads,
    error: leadsError,
    isLoading: leadsLoading,
    refetch: refetchLeads
  } = useCachedJson<LeadRow[]>("dash:leads:list", "/api/leads", { staleTimeMs: 120_000 });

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
    </div>
  );
}
