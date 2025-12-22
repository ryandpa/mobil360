import { notFound, redirect } from "next/navigation";
import PromoForm from "../../../../../../components/forms/promo-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";
import { prisma } from "../../../../../../lib/prisma";

export default async function EditPromoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();

  const { id } = await params;
  const promoId = Number(id);
  if (!Number.isInteger(promoId) || promoId <= 0) {
    notFound();
  }

  let promo: {
    id: number;
    salesId: number;
    title: string;
    description: string;
    validUntil: Date | null;
    createdAt: Date;
    updatedAt: Date;
  } | null = null;

  try {
    promo = await prisma.promo.findUnique({
      where: { id: promoId },
      select: {
        id: true,
        salesId: true,
        title: true,
        description: true,
        validUntil: true,
        createdAt: true,
        updatedAt: true
      }
    });
  } catch {
    notFound();
  }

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
