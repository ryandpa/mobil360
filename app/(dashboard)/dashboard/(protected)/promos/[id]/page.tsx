import { notFound, redirect } from "next/navigation";
import PromoForm from "../../../../../../components/forms/promo-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";
import { prisma } from "../../../../../../lib/prisma";

export default async function EditPromoPage({ params }: { params: { id: string } }) {
  const session = await requireAuth();
  const promo = await prisma.promo.findUnique({ where: { id: Number(params.id) } });
  if (!promo) notFound();
  if (session.user.role !== "admin" && promo.salesId !== session.user.salesId) {
    redirect("/dashboard/promos");
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Edit Promo</h1>
      <Card>
        <PromoForm promo={promo} submitUrl={`/api/promos/${promo.id}`} method="PATCH" />
      </Card>
    </div>
  );
}
