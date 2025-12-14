import Link from "next/link";
import Stat from "../../../../components/ui/stat";
import Card from "../../../../components/ui/card";
import { formatDate, formatDateTime } from "../../../../lib/utils";
import { prisma } from "../../../../lib/prisma";
import { requireAuth } from "../../../../lib/auth";
import { getPlanConfigForSales, getEffectivePlan, PLAN_CONFIGS } from "../../../../lib/planConfig";

export default async function DashboardPage() {
  const session = await requireAuth();
  const salesId = session.user.role === "admin" ? undefined : session.user.salesId;

  const [cars, promos, testimonials, leads, sales] = await Promise.all([
    prisma.car.count({ where: salesId ? { salesId } : {} }),
    prisma.promo.count({ where: salesId ? { salesId } : {} }),
    prisma.testimonial.count({ where: salesId ? { salesId } : {} }),
    prisma.lead.findMany({
      where: salesId ? { salesId } : {},
      take: 5,
      orderBy: { createdAt: "desc" }
    }),
    salesId ? prisma.sales.findUnique({ where: { id: salesId } }) : null
  ]);

  const planConfig = sales ? getPlanConfigForSales(sales) : null;
  const effectivePlan = sales ? getEffectivePlan(sales) : null;
  const isExpired = sales?.planExpiresAt ? new Date(sales.planExpiresAt) < new Date() : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ringkasan</h1>
          <p className="text-sm text-slate-600">Pantau katalog, promo, testimoni, dan leads terbaru.</p>
        </div>
        {sales && (
          <Link href={`/${sales.slug}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
            Lihat profil publik →
          </Link>
        )}
      </div>

      {sales && planConfig && effectivePlan && (
        <Card className="bg-gradient-to-r from-slate-50 to-white">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-slate-500">Paket aktif</p>
              <p className="text-lg font-semibold text-slate-900">
                {PLAN_CONFIGS[effectivePlan].label} {isExpired ? "(Expired)" : ""}
              </p>
              <p className="text-sm text-slate-600">
                Berlaku sampai: {sales.planExpiresAt ? formatDateTime(sales.planExpiresAt) : "Tanpa batas"}
              </p>
              {isExpired && (
                <p className="text-sm text-red-600">Paket kedaluwarsa, fitur dibatasi ke Growth sampai diperpanjang.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm text-slate-700">
              <div>Mobil: {cars} / {planConfig.maxCars}</div>
              <div>
                Testimoni: {testimonials} / {planConfig.maxTestimonials === null ? "Unlimited" : planConfig.maxTestimonials}
              </div>
              <div>Promo: {planConfig.canUsePromos ? "Aktif" : "Terkunci"}</div>
              <div>Subdomain: {planConfig.canUseCustomSubdomain ? "Boleh" : "Tidak tersedia"}</div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total Mobil" value={cars} />
        <Stat label="Promo Aktif" value={promos} />
        <Stat label="Testimoni" value={testimonials} />
        <Stat label="Leads Terbaru" value={leads.length} />
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Leads terbaru</h2>
          <Link href="/dashboard" className="text-sm text-blue-600 hover:text-blue-700">
            Refresh
          </Link>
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
