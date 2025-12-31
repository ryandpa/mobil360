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
import { useToast } from "../../../../../components/ui/toast";
import LinkButton from "../../../../../components/ui/link-button";
import { buildUpgradeWhatsAppUrl, getUpgradeCtaLabel } from "../../../../../lib/upgrade-whatsapp";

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

type StatsResponse = { sales: { id: number; slug: string } | null; plan: { effectivePlan: string } | null };
type SalesResponse = { id: number; name: string; slug: string };

export default function LeadsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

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

  const { data: stats } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000 });
  const readOnly = stats?.plan?.effectivePlan === "growth";
  const upgradeLabel = getUpgradeCtaLabel(stats?.plan?.effectivePlan);
  const salesId = stats?.sales?.id ?? null;
  const { data: sales } = useCachedJson<SalesResponse>(
    typeof salesId === "number" && salesId > 0 ? `dash:sales:${salesId}` : "dash:sales:none",
    typeof salesId === "number" && salesId > 0 ? `/api/sales/${salesId}` : "/api/sales/0",
    { staleTimeMs: 60_000, enabled: readOnly && !!upgradeLabel && typeof salesId === "number" && salesId > 0 }
  );
  const upgradeUrl = buildUpgradeWhatsAppUrl({
    effectivePlan: stats?.plan?.effectivePlan,
    salesName: sales?.name,
    salesSlug: sales?.slug ?? stats?.sales?.slug
  });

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
          {!readOnly ? <ExportDropdown from={fromQuery} to={toQuery} /> : null}
        </div>
      </div>

      {readOnly ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-amber-900">
            Paket Growth: Leads hanya bisa dilihat. Upgrade untuk export, update status, dan follow-up WhatsApp.
          </div>
          {upgradeUrl && upgradeLabel ? (
            <LinkButton href={upgradeUrl} target="_blank" rel="noreferrer" variant="primary" className="w-full sm:w-auto">
              {upgradeLabel}
            </LinkButton>
          ) : null}
        </div>
      ) : null}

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
          <LeadsTable highlightLeadId={highlightLeadId} initialLeads={leads ?? []} readOnly={readOnly} />
        )}
      </Card>
    </div>
  );
}
