import EditPromoPageClient from "./page-client";

export default async function EditPromoPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const { id } = (await params) as any;
  const promoId = Number(id);
  return <EditPromoPageClient id={promoId} />;
}
