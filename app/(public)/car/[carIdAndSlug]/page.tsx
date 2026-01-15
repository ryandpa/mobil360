import { notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import Image from "next/image";
import SEOHead from "../../../../components/seo/seo-head";
import { absoluteUrl, siteConfig } from "../../../../lib/seo";
import { toSlug } from "../../../../lib/slug";
import { formatCurrencyIDR } from "../../../../lib/utils";
import CarShareButton from "../../../../components/public/car-share-button";
import CarDetailTabs, { type EquipmentSection, type SpecSection } from "../../../../components/public/car-detail-tabs";
import RichTextRenderer from "../../../../components/ui/rich-text-renderer";
import CarImageGrid from "../../../../components/public/car-image-grid";
import CarQuickSpecs from "../../../../components/public/car-quick-specs";
import OverflowCheck from "../../../../components/dev/overflow-check";
import WhatsAppTrackedLink from "../../../../components/public/whatsapp-tracked-link";
import { getCarDetailById, getOtherCarsBySales } from "../../../../lib/car-detail-cache";
import SalesMobileMenu from "../../../../components/public/sales-mobile-menu";
import CarDetailStickyBar from "../../../../components/public/car-detail-sticky-bar";
import { normalizePhoneToWaDigits } from "../../../../lib/phone";
import PromoCountdown from "../../../../components/public/promo-countdown";
import { isPromoActive } from "../../../../lib/promo";
import { getEffectivePlan } from "../../../../lib/planConfig";
import PromoBadge from "../../../../components/ui/promo-badge";
import SalesFooter from "../../../../components/public/sales-footer";

export const revalidate = 60;

function toOriginOrNull(raw: string | null | undefined) {
  if (!raw) return null;
  if (!raw.startsWith("http")) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

function normalizeSpecs(input: unknown): SpecSection[] {
  if (!Array.isArray(input)) return [];
  const sections: SpecSection[] = [];
  for (const section of input) {
    if (!section || typeof section !== "object") continue;
    const title = typeof (section as any).title === "string" ? (section as any).title.trim() : "";
    const itemsRaw = (section as any).items;
    const items: Array<{ label: string; value: string }> = [];
    if (Array.isArray(itemsRaw)) {
      for (const row of itemsRaw) {
        const label = typeof row?.label === "string" ? row.label.trim() : "";
        const value = typeof row?.value === "string" ? row.value.trim() : "";
        if (label && value) items.push({ label, value });
      }
    }
    if (title && items.length) sections.push({ title, items });
  }
  return sections;
}

function normalizeEquipments(input: unknown): EquipmentSection[] {
  if (!Array.isArray(input)) return [];
  const sections: EquipmentSection[] = [];
  for (const section of input) {
    if (!section || typeof section !== "object") continue;
    const title = typeof (section as any).title === "string" ? (section as any).title.trim() : "";
    const itemsRaw = (section as any).items;
    const items: Array<{ label: string; value: string }> = [];
    if (Array.isArray(itemsRaw)) {
      for (const row of itemsRaw) {
        if (typeof row === "string" && row.trim()) {
          items.push({ label: row.trim(), value: "Ada" });
        } else if (typeof row === "object" && row) {
          const label = typeof row.label === "string" ? row.label.trim() : "";
          const value = typeof row.value === "string" ? row.value.trim() : "";
          if (label && value) items.push({ label, value });
        }
      }
    }
    if (title && items.length) sections.push({ title, items });
  }
  return sections;
}

function parseCarId(carIdAndSlug: string): number | null {
  const idPart = carIdAndSlug.split("-")[0];
  const id = Number(idPart);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function formatIndonesianDate(input: Date | string | null | undefined): string {
  if (!input) return "-";
  const d = typeof input === "string" ? new Date(input) : input;
  if (!Number.isFinite(d.getTime())) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta"
    }).format(d);
  } catch {
    return "-";
  }
}

export default async function CarDetailPage({ params }: { params: Promise<{ carIdAndSlug: string }> }) {
  const { carIdAndSlug } = await params;
  const carId = parseCarId(carIdAndSlug);
  if (!carId) notFound();

  const requestHost = (await headers()).get("host") ?? "";
  const hostname = requestHost.split(":")[0]?.toLowerCase() ?? "";
  const rootDomain = siteConfig.domain.toLowerCase();
  const isSubdomainHost = hostname.endsWith(`.${rootDomain}`) && hostname !== rootDomain && hostname !== `www.${rootDomain}`;

  const car = await getCarDetailById(carId);

  if (!car) notFound();

  const otherCars = await getOtherCarsBySales(car.salesId, car.id);

  const carSlug = toSlug(`${car.brand} ${car.model} ${car.year} ${car.sales?.city ?? ""}`);
  const canonicalPath = `/car/${car.id}-${carSlug}`;
  const canonicalUrl = absoluteUrl(canonicalPath);

  const baseKeywords = [
    // Spesifikasi & Riset
    `Spesifikasi ${car.brand} ${car.model}`,
    `Review ${car.brand} ${car.model}`,
    `Konsumsi BBM ${car.brand} ${car.model}`,
    `Kelebihan dan Kekurangan ${car.brand} ${car.model}`,

    // Harga & Penawaran
    `Harga OTR ${car.sales?.city ?? "Indonesia"}`,
    `Harga Cash ${car.brand} ${car.model}`,
    `Promo ${car.brand} ${car.model} Terbaru`,
    `Harga Murah`,
    `Diskon ${car.brand} ${car.model}`,

    // Lokasi & Akses
    `Dealer ${car.brand} Terdekat`,
    `Test Drive ${car.brand} ${car.model}`,
    `Ready Stock ${car.brand} ${car.model}`
  ].join(", ");

  let title = `Jual ${car.year} ${car.brand} ${car.name} ${car.model} Harga Cash & Promo - ${car.sales?.city ?? "Indonesia"}`;
  let description = `Cek spesifikasi ${car.brand} ${car.model} ${car.year}, review, dan konsumsi BBM. Dapatkan harga OTR ${car.sales?.city ?? "Indonesia"} termurah, ready stock, dan cash kompetitif hanya di MobilHub. Hubungi ${car.sales?.name ?? "Sales"} sekarang.`;
  let keywords = `Jual ${car.brand} ${car.model}, Harga ${car.brand} ${car.model}, ${baseKeywords}`;

  if (isSubdomainHost) {
    title = `Promo Spesial ${car.year} ${car.brand} ${car.name} ${car.model} - Hubungi ${car.sales?.name ?? "Sales"}`;
    description = `Dapatkan promo diskon dan bonus menarik ${car.brand} ${car.model} ${car.year} dari ${car.sales?.name ?? "Sales"} di ${car.sales?.city ?? "Indonesia"}. Ready stock siap test drive, transaksi aman, pelayanan terbaik. Chat WA sekarang!`;
    keywords = `Promo ${car.brand} ${car.model}, Sales ${car.brand} Terpercaya, ${baseKeywords}`;
  }

  const rawImages = [
    ...(car.imageUrl ? [{ url: car.imageUrl }] : []),
    ...(car.images?.map((img: { url: string }) => ({ url: img.url })) ?? [])
  ];
  const sliderImages = rawImages.filter(
    (img, index, self) => self.findIndex((x) => x.url === img.url) === index
  );
  const ogImage = sliderImages[0]?.url || "/images/og-default.jpg";

  const preconnectOrigins = Array.from(
    new Set([toOriginOrNull(process.env.NEXT_PUBLIC_SUPABASE_URL), toOriginOrNull(sliderImages[0]?.url)].filter(Boolean) as string[])
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    name: `${car.brand} ${car.model} ${car.year}`,
    brand: car.brand,
    model: car.model,
    vehicleModelDate: car.year?.toString(),
    url: canonicalUrl,
    image: car.images?.map((img: { url: string }) => img.url) ?? (car.imageUrl ? [car.imageUrl] : undefined),
    offers: car.priceOtr
      ? {
        "@type": "Offer",
        price: car.priceOtr,
        priceCurrency: "IDR",
        availability: car.isAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: canonicalUrl
      }
      : undefined,
    seller: car.sales
      ? {
        "@type": "AutoDealer",
        name: `${car.sales.name} - Sales Mobil`,
        url: absoluteUrl(`/sales/${car.sales.slug}`),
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

  const backToSalesHref = isSubdomainHost ? "/" : car.sales?.slug ? `/sales/${car.sales.slug}` : "/";
  const salesNavBase = backToSalesHref || "/";
  const waDigits = normalizePhoneToWaDigits(car.sales?.whatsapp ?? null);

  const specs = normalizeSpecs((car as any).specs);
  const equipments = normalizeEquipments((car as any).equipments);
  const sellerNotes = typeof (car as any).sellerNotes === "string" ? (car as any).sellerNotes : null;
  const aboutText = car.description || null;
  const updatedDate = formatIndonesianDate(car.updatedAt);
  const carInterest = `${car.brand} ${car.model} ${car.year}`;
  const planId = getEffectivePlan(car.sales as any);
  const promoActive = planId !== "growth" && isPromoActive(car as any);
  const promoPrice = typeof (car as any).promoPrice === "number" ? (car as any).promoPrice : null;
  const showPromoPrice = promoActive && typeof promoPrice === "number" && promoPrice > 0;

  const sourceUrl = "MobilHub";
  const carWaMessage = `Halo ${car.sales?.name ?? "Sales"}, saya dapat info dari web ${sourceUrl} dan tertarik dengan ${carInterest}.`;

  return (
    <>
      <SEOHead
        title={title}
        description={description}
        canonicalPath={canonicalPath}
        ogImage={ogImage}
        jsonLd={jsonLd}
        dnsPrefetch={preconnectOrigins}
        preconnect={preconnectOrigins}
        preloadImages={sliderImages[0]?.url ? [sliderImages[0].url] : undefined}
        keywords={keywords}
      />
      <div className="min-h-screen bg-[var(--m360-bg-soft)] text-[var(--m360-deep-black)] flex flex-col">
        <header className="border-b border-white/10 bg-[var(--m360-dark-purple)] text-white sticky top-0 z-30 backdrop-blur">
          <div className="container flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3">
              <a href={salesNavBase} className="hover:opacity-90 transition" aria-label="Profil sales">
                <img src="/img/logo-white-mobilhub-new.png" alt="MobilHub" className="h-5 w-auto" />
              </a>
              <span className="hidden h-6 w-px bg-white/20 sm:inline-block" />
              <span className="hidden text-[11px] text-white/70 sm:inline">Digital Showroom Resmi</span>
            </div>

            <nav className="hidden items-center gap-4 text-[11px] font-medium text-white sm:flex">
              {[
                { href: `${salesNavBase}#home`, label: "Home" },
                { href: `${salesNavBase}#lihat-mobil`, label: "Lihat Mobil" },
                { href: `${salesNavBase}#promo-testimoni`, label: "Testimoni" },
                { href: `${salesNavBase}#kontak`, label: "Kontak" }
              ].map((item) => (
                <a key={item.href} href={item.href} className="!text-white hover:!text-[var(--m360-primary)] transition">
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="sm:hidden">
              <SalesMobileMenu
                items={[
                  { href: `${salesNavBase}#profil`, label: "Profil" },
                  { href: `${salesNavBase}#lihat-mobil`, label: "Lihat Mobil" },
                  { href: `${salesNavBase}#promo-testimoni`, label: "Testimoni" },
                  { href: `${salesNavBase}#kontak`, label: "Kontak" }
                ]}
              />
            </div>
          </div>
        </header>

        <main className="flex-1">
          <section className="py-10 pb-28 lg:pb-10">
            <div className="container min-w-0">
              <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
                {/* Row A (desktop): full width header + gallery */}
                <div className="w-full max-w-full min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 lg:col-span-2">
                  <div className="p-6">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                      {car.isAvailable ? "Tersedia" : "Tidak tersedia"}
                    </p>
                    <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <h1 className="text-3xl font-bold text-slate-900">
                        {car.year} {car.brand} {car.name} {car.model}
                      </h1>
                      <div className="hidden sm:flex sm:flex-col sm:items-end sm:gap-1">
                        <Link href={backToSalesHref} className="mb-1 text-sm font-semibold text-blue-700 hover:underline">
                          ← Kembali ke Home
                        </Link>
                        <CarShareButton title={`${car.year} ${car.brand} ${car.name} ${car.model}`} />
                      </div>
                    </div>
                    {promoActive && ((car as any).promoLabel || (car as any).promoText) ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {(car as any).promoLabel ? (
                          <PromoBadge label={(car as any).promoLabel} shimmer className="text-[11px] font-bold" />
                        ) : null}
                        {(car as any).promoText ? (
                          <span className="text-sm font-semibold text-slate-700">{(car as any).promoText}</span>
                        ) : null}
                      </div>
                    ) : null}

                    {showPromoPrice ? (
                      <div className="mt-2 space-y-0.5">
                        <p className="text-sm font-semibold text-slate-500 line-through">{formatCurrencyIDR(car.priceOtr)}</p>
                        <p className="text-lg font-semibold text-red-600">{formatCurrencyIDR(promoPrice!)}</p>
                      </div>
                    ) : (
                      <p className="mt-2 text-lg font-semibold text-slate-600">{formatCurrencyIDR(car.priceOtr)}</p>
                    )}

                    {planId === "enterprise" && promoActive ? (
                      <div className="mt-2">
                        <PromoCountdown startAt={(car as any).promoStartAt ?? null} endAt={(car as any).promoEndAt ?? null} />
                      </div>
                    ) : null}
                    <p className="mt-2 text-sm text-slate-600">Diperbarui pada: {updatedDate}</p>
                  </div>

                  <div className="px-6 pb-6">
                    <CarImageGrid images={sliderImages} alt={`${car.year} ${car.brand} ${car.model}`} />
                  </div>
                </div>

                {/* Row B: main content + sidebar */}
                <div className="w-full max-w-full min-w-0 space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 lg:col-start-1">
                  <CarQuickSpecs
                    vehicleCondition={(car as any).vehicleCondition ?? null}
                    year={car.year}
                    color={car.color ?? null}
                    powertrain={(car as any).powertrain ?? null}
                    transmission={(car as any).transmission ?? null}
                    mileageKm={(car as any).mileageKm ?? null}
                    passengerCount={(car as any).passengerCount ?? null}
                    engineCapacityCc={(car as any).engineCapacityCc ?? null}
                  />

                  <div className="space-y-2">
                    <h2 className="text-lg font-semibold text-slate-900">Tentang mobil ini</h2>
                    {aboutText ? (
                      <RichTextRenderer content={aboutText} />
                    ) : (
                      <p className="text-sm text-slate-600">Belum ada deskripsi.</p>
                    )}
                  </div>

                  <CarDetailTabs sellerNotes={sellerNotes} specs={specs} equipments={equipments} />

                  <div className="sm:hidden">
                    <CarShareButton title={`${car.year} ${car.brand} ${car.name} ${car.model}`} url={canonicalUrl} />
                  </div>
                </div>

                <div className="w-full max-w-full min-w-0 lg:col-start-2">
                  <div className="w-full max-w-full space-y-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
                    <div className="flex items-center gap-3">
                      <img
                        src={car.sales?.photoUrl || "https://placehold.co/64x64?text=Sales"}
                        alt={car.sales?.name || "Sales"}
                        className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{car.sales?.name}</p>
                        <p className="text-xs text-slate-600">{car.sales?.city}</p>
                        {car.sales?.dealership && <p className="text-xs text-slate-600">{car.sales.dealership}</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {waDigits && car.sales?.name ? (
                        <WhatsAppTrackedLink
                          salesId={car.salesId}
                          carId={car.id}
                          entrypoint="CAR_DETAIL"
                          waUrl={`https://wa.me/${waDigits}?text=${encodeURIComponent(carWaMessage)}`}
                          className="flex-1 rounded-lg bg-[#25D366] px-4 py-2 text-center text-sm font-semibold text-white shadow hover:bg-[#1EBE5D]"
                        >
                          Chat WhatsApp
                        </WhatsAppTrackedLink>
                      ) : null}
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
                      <Link
                        href={backToSalesHref}
                        className="text-sm font-semibold text-blue-700 hover:underline"
                      >
                        ← Kembali ke Home
                      </Link>
                    )}
                  </div>

                  <div className="mt-4 w-full max-w-full min-w-0 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
                    <p className="text-sm font-semibold text-slate-900">Kendaraan lain dari sales ini</p>

                    {otherCars.length ? (
                      <div className="mt-3 space-y-2">
                        {otherCars.map((other) => {
                          const otherSlug = toSlug(`${other.brand} ${other.name} ${other.model} ${other.year} ${car.sales?.city ?? ""}`);
                          const href = `/car/${other.id}-${otherSlug}`;
                          const thumbUrl =
                            other.images?.[0]?.url || other.imageUrl || "https://placehold.co/96x96?text=Mobil";
                          const otherPromoActive = planId !== "growth" && isPromoActive(other as any);
                          const otherPromoPrice = typeof (other as any).promoPrice === "number" ? (other as any).promoPrice : null;
                          const otherShowPromoPrice =
                            otherPromoActive && typeof otherPromoPrice === "number" && otherPromoPrice > 0;

                          return (
                            <Link
                              key={other.id}
                              href={href}
                              className="flex w-full min-w-0 items-center gap-3 rounded-xl p-2 hover:bg-slate-50"
                            >
                              <Image
                                src={thumbUrl}
                                alt={`${other.year} ${other.brand} ${other.model}`}
                                width={64}
                                height={64}
                                className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-100"
                                loading="lazy"
                                fetchPriority="low"
                                unoptimized
                              />
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-sm font-semibold text-slate-900 line-clamp-1">
                                  {other.year} {other.brand} {other.name} {other.model}
                                </p>
                                {otherShowPromoPrice ? (
                                  <div className="space-y-0.5">
                                    <PromoBadge shimmer label={(other as any).promoLabel} className="text-[9px] px-2 py-0.5" />
                                    {(other as any).promoText ? (
                                      <p className="line-clamp-1 text-[11px] font-medium text-slate-500">
                                        {(other as any).promoText}
                                      </p>
                                    ) : null}
                                  </div>
                                ) : null}
                                {otherShowPromoPrice ? (
                                  <div className="mt-0.5 space-y-0.5">
                                    <p className="truncate text-[11px] font-semibold text-slate-500 line-through">
                                      {formatCurrencyIDR(other.priceOtr)}
                                    </p>
                                    <p className="truncate text-xs font-semibold text-red-600">
                                      {formatCurrencyIDR(otherPromoPrice!)}
                                    </p>
                                  </div>
                                ) : (
                                  <p className="mt-0.5 truncate text-xs font-semibold text-slate-600">{formatCurrencyIDR(other.priceOtr)}</p>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-slate-600">Belum ada kendaraan lain.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
          {process.env.NODE_ENV === "development" ? <OverflowCheck /> : null}

          <CarDetailStickyBar
            salesId={car.salesId}
            salesName={car.sales?.name ?? "Sales"}
            salesWhatsapp={car.sales?.whatsapp ?? null}
            salesPhone={car.sales?.phone ?? null}
            carId={car.id}
            carInterest={carInterest}
          />
        </main>

        {waDigits && car.sales?.name ? (
          <WhatsAppTrackedLink
            salesId={car.salesId}
            carId={car.id}
            entrypoint="FLOATING_WA"
            waUrl={`https://wa.me/${waDigits}?text=${encodeURIComponent(carWaMessage)}`}
            className="fixed bottom-6 right-6 z-40 hidden h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:bg-[#1EBE5D] motion-safe:animate-bounce lg:inline-flex"
          >
            <span className="sr-only">WhatsApp</span>
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
              <path
                fill="currentColor"
                d="M20.52 3.49A11.89 11.89 0 0012.06 0C5.5.03.18 5.37.2 11.93c0 2.1.56 4.15 1.62 5.95L0 24l6.28-1.65a11.88 11.88 0 005.73 1.46h.01c6.56 0 11.9-5.34 11.92-11.9a11.85 11.85 0 00-3.42-8.42zM12.01 21.8h-.01a9.9 9.9 0 01-5.05-1.39l-.36-.21-3.73.98.99-3.64-.23-.37a9.88 9.88 0 01-1.52-5.25c-.02-5.46 4.4-9.91 9.86-9.93a9.88 9.88 0 017.01 2.91 9.86 9.86 0 012.91 7.01c-.02 5.46-4.48 9.89-9.87 9.89zm5.73-7.83c-.31-.16-1.84-.91-2.13-1.02-.29-.11-.5-.16-.71.16-.21.31-.82 1.02-1 1.23-.19.21-.37.23-.68.08-.31-.16-1.32-.49-2.51-1.56-.93-.83-1.56-1.86-1.74-2.17-.18-.31-.02-.48.14-.64.14-.14.31-.37.47-.55.16-.18.21-.31.31-.52.11-.21.06-.39-.03-.55-.08-.16-.71-1.7-.97-2.33-.26-.63-.52-.54-.71-.55-.18-.01-.39-.01-.6-.01-.21 0-.55.08-.84.39-.29.31-1.1 1.07-1.1 2.61 0 1.54 1.13 3.03 1.29 3.24.16.21 2.22 3.39 5.37 4.75.75.32 1.33.51 1.78.65.75.24 1.44.21 1.98.13.6-.09 1.84-.75 2.1-1.47.26-.71.26-1.31.18-1.47-.08-.16-.29-.26-.6-.42z"
              />
            </svg>
          </WhatsAppTrackedLink>
        ) : null}

        <div className="pb-[72px] lg:pb-0">
          <SalesFooter />
        </div>
      </div>
    </>
  );
}
