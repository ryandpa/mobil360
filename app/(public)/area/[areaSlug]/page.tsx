import { prisma } from "../../../../lib/prisma";
import SEOHead from "../../../../components/seo/seo-head";
import { absoluteUrl } from "../../../../lib/seo";
import { slugToTitle } from "../../../../lib/slug";
import CarCard, { CarWithImages } from "../../../../components/sales/car-card";

type SalesWithCars = {
  id: number;
  name: string;
  slug: string;
  city: string;
  photoUrl: string | null;
  phone?: string | null;
  plan?: string;
  planExpiresAt?: Date | string | null;
  cars: CarWithImages[];
};

export const revalidate = 60;

export default async function AreaPage({ params }: { params: Promise<{ areaSlug: string }> }) {
  const { areaSlug } = await params;
  const areaName = slugToTitle(areaSlug);

  const salesList = (await prisma.sales.findMany({
    where: { city: { equals: areaName, mode: "insensitive" } },
    select: {
      id: true,
      name: true,
      slug: true,
      city: true,
      photoUrl: true,
      phone: true,
      plan: true,
      planExpiresAt: true,
      cars: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          brand: true,
          model: true,
          year: true,
          priceOtr: true,
          promoEnabled: true,
          promoLabel: true,
          promoText: true,
          promoPrice: true,
          promoStartAt: true,
          promoEndAt: true,
          vehicleCondition: true,
          powertrain: true,
          mileageKm: true,
          engineCapacityCc: true,
          transmission: true,
          passengerCount: true,
          color: true,
          description: true,
          imageUrl: true,
          isAvailable: true,
          images: { orderBy: { order: "asc" }, select: { id: true, url: true, order: true } }
        }
      }
    },
    orderBy: { createdAt: "desc" }
  })) as SalesWithCars[];

  const cars: CarWithImages[] = salesList.flatMap((s: SalesWithCars) =>
    s.cars.map((car) => ({
      ...car,
      sales: {
        slug: s.slug,
        city: s.city,
        plan: s.plan ?? null,
        planExpiresAt: s.planExpiresAt ?? null
      }
    }))
  );

  const title = `Sales & Mobil di ${areaName} – Cari Mobil di ${areaName}`;
  const description =
    salesList.length > 0
      ? `Temukan sales mobil dan katalog mobil di ${areaName}. Hubungi sales terpercaya dan lihat unit yang tersedia.`
      : `Informasi sales dan mobil di area ${areaName}.`;
  const canonicalPath = `/area/${areaSlug}`;
  const ogImage = cars[0]?.imageUrl || salesList[0]?.photoUrl || "/images/og-default.jpg";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Daftar Sales Mobil di ${areaName}`,
    itemListElement: salesList.map((sales: SalesWithCars, index: number) => ({
      "@type": "AutoDealer",
      position: index + 1,
      name: `${sales.name} - Sales Mobil`,
      url: absoluteUrl(`/${sales.slug}`),
      address: sales.city
        ? {
            "@type": "PostalAddress",
            addressLocality: sales.city,
            addressRegion: "Indonesia"
          }
        : undefined,
      telephone: sales.phone || undefined
    }))
  };

  return (
    <>
      <SEOHead title={title} description={description} canonicalPath={canonicalPath} ogImage={ogImage} jsonLd={jsonLd} />
      <div className="bg-[var(--m360-bg-soft)]">
        <section className="section bg-gradient-to-b from-blue-50 to-slate-50">
          <div className="container space-y-4">
            <h1 className="text-3xl font-bold text-slate-900">Sales & Mobil di {areaName}</h1>
            <p className="text-sm text-slate-600">
              Daftar sales dan katalog mobil yang melayani area {areaName}.
            </p>
            <p className="text-xs text-slate-500">Total sales: {salesList.length} · Total mobil: {cars.length}</p>
          </div>
        </section>

        <section className="section">
          <div className="container space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Sales di {areaName}</h2>
            {salesList.length === 0 ? (
              <p className="text-sm text-slate-600">Belum ada sales yang terdaftar di area ini.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {salesList.map((sales: SalesWithCars) => (
                  <a
                    key={sales.id}
                    href={`/${sales.slug}`}
                    className="card flex items-center gap-3 p-3 hover:-translate-y-1 hover:shadow"
                  >
                    <img
                      src={sales.photoUrl || "https://placehold.co/64x64?text=Sales"}
                      alt={sales.name}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{sales.name}</p>
                      <p className="text-xs text-slate-600">{sales.city}</p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="section bg-white">
          <div className="container space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Katalog Mobil di {areaName}</h2>
            {cars.length === 0 ? (
              <p className="text-sm text-slate-600">Belum ada mobil terdaftar di area ini.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {cars.map((car: CarWithImages) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
