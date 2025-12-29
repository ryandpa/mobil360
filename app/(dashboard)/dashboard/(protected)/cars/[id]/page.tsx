import EditCarPageClient from "./page-client";

export default async function EditCarPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const { id } = (await params) as any;
  const carId = Number(id);
  return <EditCarPageClient id={carId} />;
}
