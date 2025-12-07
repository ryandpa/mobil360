import Link from "next/link";
import Card from "../../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../../lib/auth";
import { prisma } from "../../../../../../../lib/prisma";
import { notFound } from "next/navigation";
import PlanForm from "../../../../../../../components/forms/plan-form";
import { formatDateTime } from "../../../../../../../lib/utils";
import { getPlanConfigForSales, PLAN_CONFIGS } from "../../../../../../../lib/planConfig";

export default async function SalesPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();
  if (session.user.role !== "admin" && session.user.role !== "owner") {
    return <div className="text-sm text-red-600">Hanya admin/owner yang dapat mengubah paket.</div>;
  }

  const { id } = await params;
  const salesId = Number(id);
  const sales = await prisma.sales.findUnique({ where: { id: salesId } });
  if (!sales) notFound();
  const planConfig = getPlanConfigForSales(sales);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Paket Sales</h1>
          <p className="text-sm text-slate-600">Atur paket dan masa berlaku untuk {sales.name}.</p>
        </div>
        <Link href="/dashboard/sales" className="text-sm text-blue-600 hover:text-blue-700">
          Kembali ke daftar sales
        </Link>
      </div>

      <Card className="space-y-2">
        <p className="text-sm text-slate-700">
          Paket aktif: <span className="font-semibold">{PLAN_CONFIGS[planConfig.id].label}</span>
        </p>
        <p className="text-sm text-slate-700">
          Berlaku sampai: {sales.planExpiresAt ? formatDateTime(sales.planExpiresAt) : "Tanpa batas"}
        </p>
        <p className="text-xs text-slate-500">{PLAN_CONFIGS[planConfig.id].description}</p>
      </Card>

      <Card>
        <PlanForm salesId={sales.id} plan={planConfig.id} planExpiresAt={sales.planExpiresAt?.toISOString() ?? null} />
      </Card>
    </div>
  );
}
