import SalesUnpaidDetailClient from "./page-client";

export default async function SalesUnpaidDetail({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const { id } = (await params) as any;
  const salesId = Number(id);
  return <SalesUnpaidDetailClient id={salesId} />;
}
