"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import Card from "../../../../../components/ui/card";
import Button from "../../../../../components/ui/button";
import LinkButton from "../../../../../components/ui/link-button";
import { formatDate } from "../../../../../lib/utils";
import { useCachedJson } from "../../../../../components/dashboard/data-cache";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";
import { buildUpgradeWhatsAppUrl, getUpgradeCtaLabel } from "../../../../../lib/upgrade-whatsapp";

const DeleteButton = dynamic(() => import("../../../../../components/forms/delete-button"), {
  ssr: false,
  loading: () => <span className="inline-block h-9 w-20 rounded-xl bg-slate-100" aria-hidden="true" />
});

type PromoRow = {
  id: number;
  title: string;
  description: string;
  validUntil: string | null;
};

type StatsResponse = { sales: { id: number; slug: string } | null; plan: { canUsePromos: boolean; effectivePlan: string } | null };
type SalesResponse = { id: number; name: string; slug: string };

export default function PromosPageClient() {
  const { data: promos, error: promosError, isLoading: promosLoading, refetch: refetchPromos } =
    useCachedJson<PromoRow[]>("dash:promos:list", "/api/promos", { staleTimeMs: 120_000 });
  const { data: stats } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000 });

  const promosLocked = stats?.plan ? !stats.plan.canUsePromos : false;
  const upgradeLabel = getUpgradeCtaLabel(stats?.plan?.effectivePlan);
  const salesId = stats?.sales?.id ?? null;
  const { data: sales } = useCachedJson<SalesResponse>(
    typeof salesId === "number" && salesId > 0 ? `dash:sales:${salesId}` : "dash:sales:none",
    typeof salesId === "number" && salesId > 0 ? `/api/sales/${salesId}` : "/api/sales/0",
    { staleTimeMs: 60_000, enabled: promosLocked && !!upgradeLabel && typeof salesId === "number" && salesId > 0 }
  );
  const upgradeUrl = buildUpgradeWhatsAppUrl({
    effectivePlan: stats?.plan?.effectivePlan,
    salesName: sales?.name,
    salesSlug: sales?.slug ?? stats?.sales?.slug
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Promo</h1>
          <p className="text-sm text-slate-600">Tambahkan deskripsi promo menarik tanpa simulasi kredit.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {promos ? (
            <Link href="/dashboard/promos/new">
              <Button disabled={promosLocked}>Tambah Promo</Button>
            </Link>
          ) : (
            <div className="h-10 w-28 rounded-xl bg-slate-100" aria-hidden="true" />
          )}
          {promos && promosLocked && (
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <p className="text-xs text-red-600">Fitur promo terkunci di paket Anda.</p>
              {upgradeUrl && upgradeLabel ? (
                <LinkButton href={upgradeUrl} target="_blank" rel="noreferrer" variant="primary">
                  {upgradeLabel}
                </LinkButton>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {promosLoading ? (
          <SkeletonTable
            columns={[
              { key: "title", widthClass: "w-32" },
              { key: "desc", widthClass: "w-48" },
              { key: "until", widthClass: "w-24" },
              { key: "action", widthClass: "w-16", align: "right" }
            ]}
            rows={8}
          />
        ) : promosError ? (
          <EditErrorState title="Gagal memuat promo" error={promosError} onRetry={refetchPromos} />
        ) : !promos ? (
          <EditErrorState title="Gagal memuat promo" error={"Data tidak tersedia."} onRetry={refetchPromos} />
        ) : promos.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada promo.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Judul</th>
                <th className="px-3 py-2">Deskripsi</th>
                <th className="px-3 py-2">Berlaku sampai</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((promo) => (
                <tr key={promo.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{promo.title}</td>
                  <td className="px-3 py-2 text-slate-700">{promo.description}</td>
                  <td className="px-3 py-2 text-slate-700">{promo.validUntil ? formatDate(promo.validUntil) : "-"}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <LinkButton href={`/dashboard/promos/${promo.id}`}>Edit</LinkButton>
                    <DeleteButton url={`/api/promos/${promo.id}`} label="Hapus" />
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
