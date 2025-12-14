import Link from "next/link";
import { prisma } from "../../../../../../lib/prisma";
import { requireAuth } from "../../../../../../lib/auth";
import Card from "../../../../../../components/ui/card";

type SalesRow = {
  id: number;
  name: string;
  email: string | null;
  whatsapp: string | null;
  city: string | null;
  plan: string | null;
  createdAt: Date;
};


export default async function SalesUnpaidPage() {
  const session = await requireAuth();
  if (session.user.role !== "admin" && session.user.role !== "owner") {
    return <p className="text-sm text-red-600">Hanya admin/owner yang dapat mengakses halaman ini.</p>;
  }

  const salesList: SalesRow[] = await prisma.sales.findMany({
    where: { paymentStatus: "unpaid" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      whatsapp: true,
      city: true,
      plan: true,
      createdAt: true
    }
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-slate-900">Sales Unpaid</h1>
        <p className="text-sm text-slate-600">Tinjau pendaftaran baru dan aktifkan setelah pembayaran.</p>
      </div>

      <Card className="overflow-x-auto">
        {salesList.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada pendaftaran baru.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">WhatsApp</th>
                <th className="px-3 py-2">Kota</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Tanggal</th>
                <th className="px-3 py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {salesList.map((s: SalesRow) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{s.name}</td>
                  <td className="px-3 py-2 text-slate-700">{s.email ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{s.whatsapp ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{s.city ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-700 capitalize">{s.plan ?? "-"}</td>
                  <td className="px-3 py-2 text-slate-500">
                    {new Date(s.createdAt).toLocaleDateString("id-ID")}
                  </td>
                  <td className="px-3 py-2 text-blue-600 hover:text-blue-700">
                    <Link href={`/dashboard/admin/sales-unpaid/${s.id}`}>Review</Link>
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
