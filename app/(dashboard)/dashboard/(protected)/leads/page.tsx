import Card from "../../../../../components/ui/card";
import { prisma } from "../../../../../lib/prisma";
import { formatDateTime } from "../../../../../lib/utils";
import { requireAuth } from "../../../../../lib/auth";

export default async function LeadsPage() {
  const session = await requireAuth();
  const salesId = session.user.role === "admin" ? undefined : session.user.salesId;

  const leads = await prisma.lead.findMany({
    where: salesId ? { salesId } : {},
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
        <p className="text-sm text-slate-600">Daftar prospek masuk dari formulir atau WhatsApp.</p>
      </div>
      <Card className="overflow-x-auto">
        {leads.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada leads masuk.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Kontak</th>
                <th className="px-3 py-2">Kota</th>
                <th className="px-3 py-2">Minat</th>
                <th className="px-3 py-2">Pesan</th>
                <th className="px-3 py-2">Sumber</th>
                <th className="px-3 py-2">Tanggal &amp; Jam</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{lead.name}</td>
                  <td className="px-3 py-2 text-slate-700">
                    {lead.phone}
                    {lead.email ? ` / ${lead.email}` : ""}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{lead.city || "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{lead.carInterest || "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{lead.message || "-"}</td>
                  <td className="px-3 py-2 text-slate-700">{lead.source}</td>
                  <td className="px-3 py-2 text-slate-700">{formatDateTime(lead.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
