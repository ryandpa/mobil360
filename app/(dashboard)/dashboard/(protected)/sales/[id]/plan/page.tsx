import SalesPlanPageClient from "./page-client";

export default async function SalesPlanPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const { id } = (await params) as any;
  const salesId = Number(id);
  return <SalesPlanPageClient id={salesId} />;
}
