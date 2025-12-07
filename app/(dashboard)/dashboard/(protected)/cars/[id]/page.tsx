import { notFound, redirect } from "next/navigation";
import CarForm from "../../../../../../components/forms/car-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";
import { prisma } from "../../../../../../lib/prisma";

export default async function EditCarPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();
  const { id: idParam } = await params;
  const carId = Number(idParam);
  const car = await prisma.car.findUnique({
    where: { id: carId },
    include: { images: { orderBy: { order: "asc" } }, sales: true }
  });
  if (!car) notFound();
  if (session.user.role !== "admin" && car.salesId !== session.user.salesId) {
    redirect("/dashboard/cars");
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Edit Mobil</h1>
      <Card>
        <CarForm car={car} submitUrl={`/api/cars/${car.id}`} method="PATCH" plan={car.sales?.plan} />
      </Card>
    </div>
  );
}
