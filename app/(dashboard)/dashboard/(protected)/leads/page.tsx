import Card from "../../../../../components/ui/card";
import { prisma } from "../../../../../lib/prisma";
import { requireAuth } from "../../../../../lib/auth";
import LeadsTable from "../../../../../components/leads/leads-table";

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
        <LeadsTable
          initialLeads={leads.map((l) => ({
            id: l.id,
            name: l.name,
            phone: l.phone,
            email: l.email ?? null,
            city: l.city ?? null,
            carInterest: l.carInterest ?? null,
            message: l.message ?? null,
            source: l.source,
            status: l.status,
            createdAt: l.createdAt.toISOString(),
            lastContactedAt: l.lastContactedAt ? l.lastContactedAt.toISOString() : null
          }))}
        />
      </Card>
    </div>
  );
}
