"use client";

import Link from "next/link";
import Card from "../../../../components/ui/card";
import Stat from "../../../../components/ui/stat";
import Skeleton from "../../../../components/ui/skeleton";
import { SkeletonKPIWidgets } from "../../../../components/ui/skeletons";
import { formatDate, formatDateTime } from "../../../../lib/utils";
import { PLAN_CONFIGS } from "../../../../lib/planConfig";
import { invalidateDashboardCache, setDashboardCache, useCachedJson } from "../../../../components/dashboard/data-cache";
import { EditErrorState } from "../../../../components/dashboard/edit-resource";
import { useEffect } from "react";
import { buildUpgradeWhatsAppUrl, getUpgradeCtaLabel } from "../../../../lib/upgrade-whatsapp";

const ICON_CLASS = "h-5 w-5";

const icons = {
  cars: (
    <svg viewBox="0 0 24 24" fill="none" className={ICON_CLASS} aria-hidden="true">
      <path
        d="M4 13.5V17a2 2 0 0 0 2 2h.5a1.5 1.5 0 0 0 3 0h5a1.5 1.5 0 0 0 3 0H18a2 2 0 0 0 2-2v-3.5M6.5 13.5h11M7 9.5 8.1 6.8A2 2 0 0 1 10 5.5h4a2 2 0 0 1 1.9 1.3L17 9.5M6 9.5h12M7.25 15.25h.5M16.25 15.25h.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  promos: (
    <svg viewBox="0 0 24 24" fill="none" className={ICON_CLASS} aria-hidden="true">
      <path
        d="M7 7h10v5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M7 10h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 14.5v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9.5 19.5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  testimonials: (
    <svg viewBox="0 0 24 24" fill="none" className={ICON_CLASS} aria-hidden="true">
      <path
        d="M7 10.5c0-2.5 2-4.5 4.5-4.5h1c2.5 0 4.5 2 4.5 4.5v6a1.5 1.5 0 0 1-1.5 1.5H9L6 21v-3.5a1.5 1.5 0 0 1-1.5-1.5v-5.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9.5 11.5h5M9.5 14h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  leads: (
    <svg viewBox="0 0 24 24" fill="none" className={ICON_CLASS} aria-hidden="true">
      <path d="M16 18.5c0-2.2-1.8-4-4-4s-4 1.8-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M19 8.5h3M20.5 7v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
} as const;

type StatsResponse = {
  counts: { cars: number; promos: number; testimonials: number };
  sales: { id: number; slug: string; plan: string; planExpiresAt: string | null } | null;
  plan:
    | {
        effectivePlan: string;
        label: string;
        isExpired: boolean;
        maxCars: number;
        maxTestimonials: number | null;
        canUsePromos: boolean;
        canUseCustomSubdomain: boolean;
      }
    | null;
  leads: Array<{ id: number; name: string; phone: string; carInterest: string | null; message: string | null; createdAt: string }>;
};

type SalesResponse = { id: number; name: string; slug: string };

function DashboardHomeSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-5 w-36" />
      </div>

      <Card className="bg-gradient-to-r from-slate-50 to-white">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-56" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      </Card>

      <SkeletonKPIWidgets count={4} />

      <Card>
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="mt-2 h-3 w-40" />
              <Skeleton className="mt-2 h-3 w-56" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

type DashboardInitialOverviewResponse = {
  ok: boolean;
  data?: { me: { id: number | null; role: string | null; salesId: number | null }; stats: StatsResponse };
  error?: { code: string; message: string };
};

function DashboardPageClientLegacy() {
  const { data, error, isLoading, refetch } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000 });
  const salesId = data?.sales?.id ?? null;
  const upgradeLabel = getUpgradeCtaLabel(data?.plan?.effectivePlan);
  const { data: salesDetail } = useCachedJson<SalesResponse>(
    typeof salesId === "number" && salesId > 0 ? `dash:sales:${salesId}` : "dash:sales:none",
    typeof salesId === "number" && salesId > 0 ? `/api/sales/${salesId}` : "/api/sales/0",
    { staleTimeMs: 60_000, enabled: !!upgradeLabel && typeof salesId === "number" && salesId > 0 }
  );

  if (isLoading) return <DashboardHomeSkeleton />;
  if (error) return <EditErrorState title="Gagal memuat ringkasan" error={error} onRetry={refetch} />;
  if (!data) return <EditErrorState title="Gagal memuat ringkasan" error={"Data tidak tersedia."} onRetry={refetch} />;

  const { counts, sales, plan, leads } = data;
  const upgradeUrl = buildUpgradeWhatsAppUrl({
    effectivePlan: plan?.effectivePlan,
    salesName: salesDetail?.name,
    salesSlug: salesDetail?.slug ?? sales?.slug
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ringkasan</h1>
          <p className="text-sm text-slate-600">Pantau katalog, promo, testimoni, dan leads terbaru.</p>
        </div>
        {sales && (
          <Link href={`https://${sales.slug}.mobilhub.id`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
            Lihat profil publik →
          </Link>
        )}
      </div>

      {sales && plan && (
        <Card className="bg-gradient-to-r from-slate-50 to-white">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-slate-500">Paket aktif</p>
              <p className="text-lg font-semibold text-slate-900">
                {plan.label || PLAN_CONFIGS[plan.effectivePlan as keyof typeof PLAN_CONFIGS]?.label} {plan.isExpired ? "(Expired)" : ""}
              </p>
              <p className="text-sm text-slate-600">
                Berlaku sampai: {sales.planExpiresAt ? formatDateTime(sales.planExpiresAt) : "Tanpa batas"}
              </p>
              {upgradeUrl && upgradeLabel ? (
                <a href={upgradeUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-blue-600 hover:text-blue-700">
                  {upgradeLabel}
                </a>
              ) : null}
              {plan.isExpired && (
                <p className="text-sm text-red-600">Paket kedaluwarsa, fitur dibatasi ke Growth sampai diperpanjang.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm text-slate-700">
              <div>
                Mobil: {counts.cars} / {plan.maxCars}
              </div>
              <div>
                Testimoni: {counts.testimonials} / {plan.maxTestimonials === null ? "Unlimited" : plan.maxTestimonials}
              </div>
              <div>Promo: {plan.canUsePromos ? "Aktif" : "Terkunci"}</div>
              <div>Subdomain: {plan.canUseCustomSubdomain ? "Aktif" : "Tidak aktif"}</div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total Mobil" value={counts.cars} icon={icons.cars} />
        <Stat label="Promo Aktif" value={counts.promos} icon={icons.promos} />
        <Stat label="Testimoni" value={counts.testimonials} icon={icons.testimonials} />
        <Stat label="Leads Terbaru" value={leads.length} icon={icons.leads} />
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Leads terbaru</h2>
          <button type="button" onClick={() => invalidateDashboardCache(["dash:stats"])} className="text-sm text-blue-600 hover:text-blue-700">
            Refresh
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {leads.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada leads masuk.</p>
          ) : (
            leads.map((lead) => (
              <div key={lead.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">{lead.name}</p>
                  <p className="text-xs text-slate-500">{formatDate(lead.createdAt)}</p>
                </div>
                <p className="text-xs text-slate-600">Telp: {lead.phone}</p>
                {lead.carInterest && <p className="text-xs text-slate-600">Minat: {lead.carInterest}</p>}
                {lead.message && <p className="text-sm text-slate-700">"{lead.message}"</p>}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

export default function DashboardPageClient() {
  const { data, error, isLoading, refetch } = useCachedJson<DashboardInitialOverviewResponse>(
    "dash:init:overview",
    "/api/dashboard/initial?page=overview",
    { staleTimeMs: 300_000 }
  );
  const salesId = data?.data?.stats?.sales?.id ?? null;
  const upgradeLabel = getUpgradeCtaLabel(data?.data?.stats?.plan?.effectivePlan);
  const { data: salesDetail } = useCachedJson<SalesResponse>(
    typeof salesId === "number" && salesId > 0 ? `dash:sales:${salesId}` : "dash:sales:none",
    typeof salesId === "number" && salesId > 0 ? `/api/sales/${salesId}` : "/api/sales/0",
    { staleTimeMs: 60_000, enabled: !!upgradeLabel && typeof salesId === "number" && salesId > 0 }
  );

  useEffect(() => {
    if (!data?.ok) return;
    if (!data.data?.stats) return;
    setDashboardCache("dash:stats", data.data.stats);
  }, [data]);

  if (isLoading) return <DashboardHomeSkeleton />;
  if (error) return <DashboardPageClientLegacy />;
  if (!data?.ok) return <DashboardPageClientLegacy />;
  if (!data.data?.stats) return <EditErrorState title="Gagal memuat ringkasan" error={"Data tidak tersedia."} onRetry={refetch} />;

  const { counts, sales, plan, leads } = data.data.stats;
  const upgradeUrl = buildUpgradeWhatsAppUrl({
    effectivePlan: plan?.effectivePlan,
    salesName: salesDetail?.name,
    salesSlug: salesDetail?.slug ?? sales?.slug
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ringkasan</h1>
          <p className="text-sm text-slate-600">Pantau katalog, promo, testimoni, dan leads terbaru.</p>
        </div>
        {sales && (
          <Link href={`https://${sales.slug}.mobilhub.id`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
            Lihat profil publik →
          </Link>
        )}
      </div>

      {sales && plan && (
        <Card className="bg-gradient-to-r from-slate-50 to-white">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-slate-500">Paket aktif</p>
              <p className="text-lg font-semibold text-slate-900">
                {plan.label || PLAN_CONFIGS[plan.effectivePlan as keyof typeof PLAN_CONFIGS]?.label} {plan.isExpired ? "(Expired)" : ""}
              </p>
              <p className="text-sm text-slate-600">
                Berlaku sampai: {sales.planExpiresAt ? formatDateTime(sales.planExpiresAt) : "Tanpa batas"}
              </p>
              {upgradeUrl && upgradeLabel ? (
                <a href={upgradeUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-blue-600 hover:text-blue-700">
                  {upgradeLabel}
                </a>
              ) : null}
              {plan.isExpired && (
                <p className="text-sm text-red-600">Paket kedaluwarsa, fitur dibatasi ke Growth sampai diperpanjang.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm text-slate-700">
              <div>
                Mobil: {counts.cars} / {plan.maxCars}
              </div>
              <div>
                Testimoni: {counts.testimonials} / {plan.maxTestimonials === null ? "Unlimited" : plan.maxTestimonials}
              </div>
              <div>Promo: {plan.canUsePromos ? "Aktif" : "Terkunci"}</div>
              <div>Subdomain: {plan.canUseCustomSubdomain ? "Aktif" : "Tidak aktif"}</div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total Mobil" value={counts.cars} icon={icons.cars} />
        <Stat label="Promo Aktif" value={counts.promos} icon={icons.promos} />
        <Stat label="Testimoni" value={counts.testimonials} icon={icons.testimonials} />
        <Stat label="Leads Terbaru" value={leads.length} icon={icons.leads} />
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Leads terbaru</h2>
          <button type="button" onClick={() => invalidateDashboardCache(["dash:stats"])} className="text-sm text-blue-600 hover:text-blue-700">
            Refresh
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {leads.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada leads masuk.</p>
          ) : (
            leads.map((lead) => (
              <div key={lead.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">{lead.name}</p>
                  <p className="text-xs text-slate-500">{formatDate(lead.createdAt)}</p>
                </div>
                <p className="text-xs text-slate-600">Telp: {lead.phone}</p>
                {lead.carInterest && <p className="text-xs text-slate-600">Minat: {lead.carInterest}</p>}
                {lead.message && <p className="text-sm text-slate-700">"{lead.message}"</p>}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
