import Link from "next/link";
import Card from "../../../../../components/ui/card";
import Button from "../../../../../components/ui/button";
import DeleteButton from "../../../../../components/forms/delete-button";
import { prisma } from "../../../../../lib/prisma";
import { formatDate } from "../../../../../lib/utils";
import { requireAuth } from "../../../../../lib/auth";
import { getPlanConfigForSales } from "../../../../../lib/planConfig";

export default async function PromosPage() {
  const session = await requireAuth();
  const salesId = session.user.role === "admin" ? undefined : session.user.salesId;
  const promos = await prisma.promo.findMany({
    where: salesId ? { salesId } : {},
    orderBy: { createdAt: "desc" }
  });
  const sales = salesId ? await prisma.sales.findUnique({ where: { id: salesId } }) : null;
  const planConfig = sales ? getPlanConfigForSales(sales) : null;
  const promosLocked = planConfig ? !planConfig.canUsePromos : false;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Promo</h1>
          <p className="text-sm text-slate-600">Tambahkan deskripsi promo menarik tanpa simulasi kredit.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Link href="/dashboard/promos/new">
            <Button disabled={promosLocked}>Tambah Promo</Button>
          </Link>
          {promosLocked && <p className="text-xs text-red-600">Fitur promo terkunci di paket Anda.</p>}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {promos.length === 0 ? (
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
                    <Link href={`/dashboard/promos/${promo.id}`} className="text-blue-600 hover:text-blue-700">
                      Edit
                    </Link>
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
