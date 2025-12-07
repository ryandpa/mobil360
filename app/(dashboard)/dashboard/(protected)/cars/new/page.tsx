import CarForm from "../../../../../../components/forms/car-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";
import { prisma } from "../../../../../../lib/prisma";

export default async function NewCarPage() {
  const session = await requireAuth();
  const sales = session.user.salesId ? await prisma.sales.findUnique({ where: { id: session.user.salesId } }) : null;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Tambah Mobil</h1>
      <Card>
        <CarForm submitUrl="/api/cars" plan={sales?.plan} />
      </Card>
    </div>
  );
}
