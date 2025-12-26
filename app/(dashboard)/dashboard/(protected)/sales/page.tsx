import Link from "next/link";
import Card from "../../../../../components/ui/card";
import { prisma } from "../../../../../lib/prisma";
import { requireAuth } from "../../../../../lib/auth";
import SalesForm from "../../../../../components/forms/sales-form";
import SalesInviteActions from "../../../../../components/admin/sales-invite-actions";

export default async function SalesAdminPage() {
  const session = await requireAuth();
  if (session.user.role !== "admin") {
    return (
      <div className="text-sm text-red-600">
        Hanya admin yang dapat mengelola data sales.
      </div>
    );
  }

  const salesList = await prisma.sales.findMany({
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Sales</h1>
          <p className="text-sm text-slate-600">Tambah sales baru dan lihat daftar sales aktif.</p>
        </div>
      </div>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Tambah Sales</h2>
        <SalesForm />
      </Card>

      <Card className="overflow-x-auto">
        {salesList.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada sales terdaftar.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Telepon</th>
                <th className="px-3 py-2">Kota</th>
                <th className="px-3 py-2">Slug</th>
                <th className="px-3 py-2">Profil</th>
                <th className="px-3 py-2">Paket</th>
                <th className="px-3 py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {salesList.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{s.name}</td>
                  <td className="px-3 py-2 text-slate-700">{s.email || "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{s.phone}</td>
                  <td className="px-3 py-2 text-slate-700">{s.city}</td>
                  <td className="px-3 py-2 text-slate-700">{s.slug}</td>
                  <td className="px-3 py-2 text-blue-600 hover:text-blue-700">
                    <Link href={`/${s.slug}`} target="_blank">
                      Buka profil
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-blue-600 hover:text-blue-700">
                    <Link href={`/dashboard/sales/${s.id}/plan`}>Kelola paket</Link>
                  </td>
                  <td className="px-3 py-2">
                    <SalesInviteActions salesId={s.id} email={s.email} />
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
