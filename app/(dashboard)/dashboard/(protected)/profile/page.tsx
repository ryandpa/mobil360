import Card from "../../../../../components/ui/card";
import ProfileForm from "../../../../../components/forms/profile-form";
import { prisma } from "../../../../../lib/prisma";
import { requireAuth } from "../../../../../lib/auth";
import { notFound } from "next/navigation";

export default async function ProfilePage() {
  const session = await requireAuth();
  if (!session.user.salesId) {
    notFound();
  }
  const sales = await prisma.sales.findUnique({ where: { id: session.user.salesId } });
  if (!sales) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Profil Sales</h1>
      <Card>
        <ProfileForm sales={sales} />
      </Card>
    </div>
  );
}
