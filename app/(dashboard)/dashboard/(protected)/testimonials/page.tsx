import Link from "next/link";
import Card from "../../../../../components/ui/card";
import Button from "../../../../../components/ui/button";
import DeleteButton from "../../../../../components/forms/delete-button";
import { prisma } from "../../../../../lib/prisma";
import { requireAuth } from "../../../../../lib/auth";
import { getPlanConfigForSales } from "../../../../../lib/planConfig";

export default async function TestimonialsPage() {
  const session = await requireAuth();
  const salesId = session.user.role === "admin" ? undefined : session.user.salesId;
  const testimonials = await prisma.testimonial.findMany({
    where: salesId ? { salesId } : {},
    orderBy: { createdAt: "desc" }
  });
  const sales = salesId ? await prisma.sales.findUnique({ where: { id: salesId } }) : null;
  const planConfig = sales ? getPlanConfigForSales(sales) : null;
  const reachedLimit =
    planConfig && planConfig.maxTestimonials !== null ? testimonials.length >= planConfig.maxTestimonials : false;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Testimoni</h1>
          <p className="text-sm text-slate-600">Tambah testimoni pelanggan untuk meningkatkan kepercayaan.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Link href="/dashboard/testimonials/new">
            <Button disabled={reachedLimit}>Tambah Testimoni</Button>
          </Link>
          {reachedLimit && (
            <p className="text-xs text-red-600">Kuota testimoni paket Anda sudah penuh.</p>
          )}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {testimonials.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada testimoni.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Rating</th>
                <th className="px-3 py-2">Pesan</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {testimonials.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{item.customerName}</td>
                  <td className="px-3 py-2 text-slate-700">{item.rating} / 5</td>
                  <td className="px-3 py-2 text-slate-700">{item.message}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <Link href={`/dashboard/testimonials/${item.id}`} className="text-blue-600 hover:text-blue-700">
                      Edit
                    </Link>
                    <DeleteButton url={`/api/testimonials/${item.id}`} label="Hapus" />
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
