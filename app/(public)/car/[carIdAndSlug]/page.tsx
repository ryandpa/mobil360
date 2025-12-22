import { notFound } from "next/navigation";
import { prisma } from "../../../../lib/prisma";
import SEOHead from "../../../../components/seo/seo-head";
import { absoluteUrl } from "../../../../lib/seo";
import { toSlug } from "../../../../lib/slug";
import { CarImageSlider } from "../../../../components/sales/car-image-slider";
import { formatCurrencyIDR } from "../../../../lib/utils";
import { url } from "inspector";
import { string } from "zod";

export const revalidate = 60;

function parseCarId(carIdAndSlug: string): number | null {
  const idPart = carIdAndSlug.split("-")[0];
  const id = Number(idPart);
  return Number.isFinite(id) ? id : null;
}

export default async function CarDetailPage({ params }: { params: Promise<{ carIdAndSlug: string }> }) {
  const { carIdAndSlug } = await params;
  const carId = parseCarId(carIdAndSlug);
  if (!carId) notFound();

  const car = await prisma.car.findUnique({
    where: { id: carId },
    include: {
      sales: true,
      images: { orderBy: { order: "asc" } }
    }
  });

  if (!car) notFound();

  const carSlug = toSlug(`${car.brand} ${car.model} ${car.year} ${car.sales?.city ?? ""}`);
  const canonicalPath = `/car/${car.id}-${carSlug}`;
  const title = `${car.brand} ${car.model} ${car.year} di ${car.sales?.city ?? "Indonesia"} – Info & Harga`;
  const description = `Lihat detail ${car.brand} ${car.model} ${car.year} di ${car.sales?.city ?? "Indonesia"}. Hubungi ${car.sales?.name ?? "sales"} untuk info harga, stok, dan test drive.`;
  const rawImages = [
    ...(car.imageUrl ? [{ url: car.imageUrl }] : []),
    ...(car.images?.map((img: { url: string }) => ({ url: img.url })) ?? [])
  ];
  const sliderImages = rawImages.filter(
    (img, index, self) => self.findIndex((x) => x.url === img.url) === index
  );
  const ogImage = sliderImages[0]?.url || "/images/og-default.jpg";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    name: `${car.brand} ${car.model} ${car.year}`,
    brand: car.brand,
    model: car.model,
    vehicleModelDate: car.year?.toString(),
    url: absoluteUrl(canonicalPath),
    image: car.images?.map((img: { url: string }) => img.url) ?? (car.imageUrl ? [car.imageUrl] : undefined),
    offers: car.priceOtr
      ? {
          "@type": "Offer",
          price: car.priceOtr,
          priceCurrency: "IDR",
          availability: car.isAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: absoluteUrl(canonicalPath)
        }
      : undefined,
    seller: car.sales
      ? {
          "@type": "AutoDealer",
          name: `${car.sales.name} - Sales Mobil`,
          url: absoluteUrl(`/${car.sales.slug}`),
          address: car.sales.city
            ? {
                "@type": "PostalAddress",
                addressLocality: car.sales.city,
                addressRegion: "Indonesia"
              }
            : undefined,
          telephone: car.sales.phone || undefined
        }
      : undefined
  };

  return (
    <>
      <SEOHead title={title} description={description} canonicalPath={canonicalPath} ogImage={ogImage} jsonLd={jsonLd} />
      <div className="bg-[var(--m360-bg-soft)]">
        <section className="py-10">
          <div className="container grid gap-8 lg:grid-cols-2">
            <div className="space-y-4">
              <CarImageSlider images={sliderImages} alt={`${car.brand} ${car.model}`} />
              <div className="flex flex-wrap gap-2">
                {car.brand && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">Brand: {car.brand}</span>}
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                  Transmisi: {car.transmission}
                </span>
                {car.year && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">Tahun: {car.year}</span>}
                {car.color && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">Warna: {car.color}</span>}
                {car.sales?.city && (
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                    Area: {car.sales.city}
                  </span>
                )}
                {car.sales?.dealership && (
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                    Dealer: {car.sales.dealership}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wide text-slate-500">{car.isAvailable ? "Tersedia" : "Tidak tersedia"}</p>
                <h1 className="text-3xl font-bold text-slate-900">
                  {car.brand} {car.model} {car.year}
                </h1>
                <p className="text-lg font-semibold text-blue-700">{formatCurrencyIDR(car.priceOtr)} (harga cash)</p>
                <p className="text-sm text-slate-600">{car.name}</p>
              </div>

              {car.description && (
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold text-slate-900">Tentang mobil ini</h2>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{car.description}</p>
                </div>
              )}

              <div className="space-y-3 rounded-xl bg-[var(--m360-bg-soft)] p-4 ring-1 ring-slate-100">
                <div className="flex items-center gap-3">
                  <img
                    src={car.sales?.photoUrl || "https://placehold.co/64x64?text=Sales"}
                    alt={car.sales?.name || "Sales"}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{car.sales?.name}</p>
                    <p className="text-xs text-slate-600">{car.sales?.city}</p>
                    {car.sales?.dealership && <p className="text-xs text-slate-600">{car.sales.dealership}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {car.sales?.whatsapp && (
                    <a
                      href={`https://wa.me/${car.sales.whatsapp}?text=Halo%20${encodeURIComponent(
                        car.sales.name || ""
                      )}%2C%20saya%20tertarik%20dengan%20${encodeURIComponent(`${car.brand} ${car.model} ${car.year}`)}`}
                      className="flex-1 rounded-lg bg-[#25D366] px-4 py-2 text-center text-sm font-semibold text-white shadow hover:bg-[#1EBE5D]"
                    >
                      Chat WhatsApp
                    </a>
                  )}
                  {car.sales?.phone && (
                    <a
                      href={`tel:${car.sales.phone}`}
                      className="flex-1 rounded-lg bg-white px-4 py-2 text-center text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200"
                    >
                      Telepon Sales
                    </a>
                  )}
                </div>
                {car.sales?.email && <p className="text-xs text-slate-600">Email: {car.sales.email}</p>}
                {car.sales?.slug && (
                  <a
                    href={`/${car.sales.slug}`}
                    className="text-sm font-semibold text-blue-700 hover:underline"
                  >
                    ← Kembali ke profil sales
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
