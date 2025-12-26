import { notFound, redirect } from "next/navigation";
import SalesProfilePage from "../../../(public)/[salesSlug]/page";

export const revalidate = 60;

export default async function SalesTenantPage({
  params
}: {
  params: Promise<{ slug: string; tenantPath?: string[] }>;
}) {
  const { slug, tenantPath } = await params;

  if (tenantPath && tenantPath.length > 0) {
    const [first, second] = tenantPath;
    if ((first === "mobil" || first === "car") && second) {
      redirect(`/car/${second}`);
    }
    notFound();
  }

  return <SalesProfilePage params={Promise.resolve({ salesSlug: slug })} />;
}

