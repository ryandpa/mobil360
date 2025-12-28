import Link from "next/link";
import Card from "../../../../../components/ui/card";
import Button from "../../../../../components/ui/button";
import { prisma } from "../../../../../lib/prisma";
import { formatCurrencyIDR } from "../../../../../lib/utils";
import DeleteButton from "../../../../../components/forms/delete-button";
import LinkButton from "../../../../../components/ui/link-button";
import { requireAuth } from "../../../../../lib/auth";
import { getPlanConfigForSales } from "../../../../../lib/planConfig";

export default async function CarsPage() {
  const session = await requireAuth();
  const salesId = session.user.role === "admin" ? undefined : session.user.salesId;
  const cars = await prisma.car.findMany({
    where: salesId ? { salesId } : {},
    orderBy: { createdAt: "desc" }
  });
  const sales = salesId ? await prisma.sales.findUnique({ where: { id: salesId } }) : null;
  const planConfig = sales ? getPlanConfigForSales(sales) : null;
  const reachedLimit = planConfig ? cars.length >= planConfig.maxCars : false;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Katalog Mobil</h1>
          <p className="text-sm text-slate-600">Kelola stok mobil beserta harga OTR.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Link href="/dashboard/cars/new">
            <Button disabled={reachedLimit}>Tambah Mobil</Button>
          </Link>
          {reachedLimit && (
            <p className="text-xs text-red-600">Kuota mobil Anda sudah mencapai batas paket.</p>
          )}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {cars.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada mobil ditambahkan.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Brand</th>
                <th className="px-3 py-2">Tahun</th>
                <th className="px-3 py-2">Harga OTR</th>
                <th className="px-3 py-2">Transmisi</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {cars.map((car) => (
                <tr key={car.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{car.name}</td>
                  <td className="px-3 py-2 text-slate-700">
                    {car.brand} / {car.model}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{car.year}</td>
                  <td className="px-3 py-2 font-semibold text-slate-700">{formatCurrencyIDR(car.priceOtr)}</td>
                  <td className="px-3 py-2 text-slate-700">
                    {car.transmission ? (car.transmission === "MANUAL" ? "Manual" : "Automatic") : "-"}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{car.isAvailable ? "Tersedia" : "Tidak tersedia"}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <LinkButton href={`/dashboard/cars/${car.id}`}>Edit</LinkButton>
                    <DeleteButton url={`/api/cars/${car.id}`} label="Hapus" />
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
