import PromoForm from "../../../../../../components/forms/promo-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";

export default async function NewPromoPage() {
  await requireAuth();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Tambah Promo</h1>
      <Card>
        <PromoForm submitUrl="/api/promos" />
      </Card>
    </div>
  );
}
