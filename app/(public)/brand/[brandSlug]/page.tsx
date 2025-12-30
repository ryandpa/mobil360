import { prisma } from "../../../../lib/prisma";
import SEOHead from "../../../../components/seo/seo-head";
import { absoluteUrl } from "../../../../lib/seo";
import { slugToTitle } from "../../../../lib/slug";
import CarCard, { CarWithImages } from "../../../../components/sales/car-card";

type CarWithSales = CarWithImages & {
  sales?: { id: number; name: string; slug: string; city: string; photoUrl: string | null; plan?: string; planExpiresAt?: Date | string | null };
};

export const revalidate = 60;

export default async function BrandPage({ params }: { params: Promise<{ brandSlug: string }> }) {
  const { brandSlug } = await params;
  const brandName = slugToTitle(brandSlug);

  const cars = (await prisma.car.findMany({
    where: {
      brand: { equals: brandName, mode: "insensitive" }
    },
    include: {
      sales: true,
      images: { orderBy: { order: "asc" } }
    },
    orderBy: { createdAt: "desc" }
  })) as CarWithSales[];

  // derive unique sales from cars
  const salesMap = new Map<number, { id: number; name: string; slug: string; city: string; photoUrl: string | null }>();
  cars.forEach((car: CarWithSales) => {
    if (car.sales) {
      salesMap.set(car.sales.id, {
        id: car.sales.id,
        name: car.sales.name,
        slug: car.sales.slug,
        city: car.sales.city,
        photoUrl: car.sales.photoUrl
      });
    }
  });
  const salesList = Array.from(salesMap.values());

  const title = `Mobil ${brandName} di Indonesia – Katalog & Sales`;
  const description =
    cars.length > 0
      ? `Lihat katalog mobil ${brandName} dari para sales terpercaya. Temukan unit baru dan bekas, promo, dan kontak sales.`
      : `Informasi sales dan katalog mobil ${brandName}.`;
  const canonicalPath = `/brand/${brandSlug}`;
  const ogImage = cars[0]?.imageUrl || "/images/og-default.jpg";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Katalog Mobil ${brandName}`,
    itemListElement: cars.map((car: CarWithSales, index: number) => ({
      "@type": "Product",
      position: index + 1,
      name: `${car.brand} ${car.model} ${car.year}`,
      url: absoluteUrl(`/${car.sales?.slug ?? ""}`),
      brand: car.brand,
      offers: {
        "@type": "Offer",
        price: car.priceOtr,
        priceCurrency: "IDR",
        availability: car.isAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
      }
    }))
  };

  return (
    <>
      <SEOHead title={title} description={description} canonicalPath={canonicalPath} ogImage={ogImage} jsonLd={jsonLd} />
      <div className="bg-[var(--m360-bg-soft)]">
        <section className="section bg-gradient-to-b from-blue-50 to-slate-50">
          <div className="container space-y-4">
            <h1 className="text-3xl font-bold text-slate-900">Mobil {brandName}</h1>
            <p className="text-sm text-slate-600">
              Katalog mobil {brandName} yang dipasarkan oleh sales terpercaya di MobilHub.
            </p>
            <p className="text-xs text-slate-500">Total unit: {cars.length}</p>
          </div>
        </section>

        <section className="section">
          <div className="container space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Katalog Mobil</h2>
            {cars.length === 0 ? (
              <p className="text-sm text-slate-600">Belum ada mobil {brandName} yang terdaftar.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {cars.map((car: CarWithImages) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="section bg-white">
          <div className="container space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Sales yang menjual {brandName}</h2>
            {salesList.length === 0 ? (
              <p className="text-sm text-slate-600">Belum ada sales terdaftar untuk brand ini.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {salesList.map((sales) => (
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
      </div>
    </>
  );
}
