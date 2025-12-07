import { notFound } from "next/navigation";
import ActivateSales from "../../../../../../../components/admin/activate-sales";
import Card from "../../../../../../../components/ui/card";
import { prisma } from "../../../../../../../lib/prisma";
import { requireAuth } from "../../../../../../../lib/auth";
import { formatDate } from "../../../../../../../lib/utils";

export default async function SalesUnpaidDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();
  if (session.user.role !== "admin" && session.user.role !== "owner") {
    return <p className="text-sm text-red-600">Hanya admin/owner yang dapat mengakses halaman ini.</p>;
  }
  const { id } = await params;
  const salesId = Number(id);
  const sales = await prisma.sales.findUnique({
    where: { id: salesId },
    include: {
      promos: true,
      cars: true
    }
  });
  if (!sales) notFound();
  if (sales.paymentStatus === "paid") {
    return <p className="text-sm text-emerald-700">Sales sudah aktif.</p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Review Pendaftaran Sales</h1>
        <p className="text-sm text-slate-600">Pastikan data sesuai lalu aktifkan akun.</p>
      </div>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{sales.name}</h2>
        <div className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
          <p><span className="font-medium">Email:</span> {sales.email ?? "-"}</p>
          <p><span className="font-medium">WhatsApp:</span> {sales.whatsapp}</p>
          <p><span className="font-medium">Telepon:</span> {sales.phone}</p>
          <p><span className="font-medium">Kota:</span> {sales.city}</p>
          <p><span className="font-medium">Slug:</span> {sales.slug}</p>
          <p><span className="font-medium">Plan diminta:</span> {sales.plan}</p>
          <p><span className="font-medium">Tanggal daftar:</span> {formatDate(sales.createdAt)}</p>
          <p><span className="font-medium">Dealer:</span> {sales.dealership ?? "-"}</p>
        </div>
        {sales.bio && <p className="text-sm text-slate-700">Bio: {sales.bio}</p>}
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Aktifkan & Tandai PAID</h3>
        <ActivateSales salesId={sales.id} email={sales.email ?? ""} defaultPlan={sales.plan as any} />
      </Card>
    </div>
  );
}
