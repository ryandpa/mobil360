import { notFound } from "next/navigation";
import SalesDealerPage from "../../../components/public/sales-dealer-page";
import SalesMobileMenu from "../../../components/public/sales-mobile-menu";
import SalesHeaderLinks from "../../../components/public/sales-header-links";
import SEOHead from "../../../components/seo/seo-head";
import SalesPromoTestimoni from "../../../components/public/sales-promo-testimoni";
import SalesPromoTestimoniSkeleton from "../../../components/public/sales-promo-testimoni-skeleton";
import { headers } from "next/headers";
import { buildSalesJsonLd } from "../../../lib/seo";
import { Suspense } from "react";
// Remove unused imports and add getPublicSalesInitial
import { getPublicSalesInitial } from "../../../lib/public-sales-initial";

export const revalidate = 60;

const ROOT_DOMAIN = process.env.ROOT_DOMAIN ?? "mobilhub.id";

function hostnameFromHost(host: string) {
  return (host || "").split(":")[0].toLowerCase();
}

function toOriginOrNull(raw: string | null | undefined) {
  if (!raw) return null;
  if (!raw.startsWith("http")) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export default async function SalesProfilePage({ params }: { params: Promise<{ salesSlug: string }> }) {
  const { salesSlug } = await params;

  const started = performance.now();

  // Use getPublicSalesInitial to fetch sales data + initial cars batch in one go (or via its internal transaction)
  // This ensures the page has "initialCars" populated server-side.
  const initialData = await getPublicSalesInitial({ salesSlug });

  if (!initialData || !initialData.sales) notFound();

  // Map returned data to variable names expected by the rest of the file
  const { sales, cars, nextCursor, totalCars, promoCarsCount } = initialData;
  const carsCount = totalCars;

  if (process.env.PERF_LOG === "1") {
    const ms = performance.now() - started;
    // eslint-disable-next-line no-console
    console.log("[perf] public sales page (server) initial load", { ms: Math.round(ms), salesSlug, carCount: cars.length });
  }

  const cityLabel = sales.city ? ` ${sales.city}` : "";
  const title = `Promo & Harga Sales Mobil${cityLabel} - Hubungi ${sales.name} | MobilHub`;

  // SEO 4 Pillars Strategy (Aggregated from Inventory)
  const uniqueModels = Array.from(new Set(cars.map(c => `${c.brand} ${c.model}`))).slice(0, 3);
  const modelsString = uniqueModels.join(", ");
  const brandString = sales.dealership || uniqueModels[0]?.split(" ")[0] || "Mobil";

  const description = `Dapatkan penawaran terbaik ${brandString} di${cityLabel} dari ${sales.name}. Promo diskon spesial ${modelsString}, ready stock, test drive, dan harga cash kompetitif (transparan & aman). Hubungi sekarang!`;

  const baseKeywords = [
    // 1. Specs & Research
    `Spesifikasi ${modelsString}`,
    `Review ${brandString}`,

    // 2. Price & Offers
    `Harga OTR ${sales.city ?? "Indonesia"}`,
    `Harga Cash ${brandString}`,
    `Promo ${brandString} Terbaru`,
    `Diskon ${brandString}`,

    // 3. Comp / Best
    `Mobil SUV Terbaik ${new Date().getFullYear()}`,

    // 4. Location
    `Dealer ${brandString} Terdekat`,
    `Test Drive ${brandString} ${sales.city ?? ""}`,
    `Ready Stock ${brandString}`
  ].join(", ");

  const keywords = `Sales ${brandString} ${sales.city ?? ""}, ${baseKeywords}, ${sales.name}`;

  const canonicalUrl = `https://${sales.slug}.${ROOT_DOMAIN}/`;
  const ogImage = sales.photoUrl || "/images/og-default.jpg";
  const jsonLd = buildSalesJsonLd({
    name: sales.name,
    city: sales.city,
    slug: sales.slug,
    phone: sales.phone,
    whatsapp: sales.whatsapp,
    photoUrl: sales.photoUrl,
    brand: sales.dealership
  });

  const preconnectOrigins = Array.from(
    new Set([toOriginOrNull(process.env.NEXT_PUBLIC_SUPABASE_URL), toOriginOrNull(sales.photoUrl)].filter(Boolean) as string[])
  );

  const h = await headers();
  const hostname = hostnameFromHost(h.get("host") || "");
  // const isRootDomainRequest = hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`;
  // const isSubdomainRequest = hostname.endsWith(`.${ROOT_DOMAIN}`) && !isRootDomainRequest;

  // For public sales profile, we usually display source as "MobilHub" or specific if needed.
  // The layout/logic allows passing sourceUrl.
  const sourceUrl = "MobilHub";

  const whatsappMessage = encodeURIComponent(
    `Hi, saya dapat info dari web ${sourceUrl} dan tertarik dengan mobil yang Anda jual.`
  );

  return (
    <>
      <SEOHead
        title={title}
        description={description}
        canonicalUrl={canonicalUrl}
        ogImage={ogImage}
        jsonLd={jsonLd}
        noIndex={false}
        dnsPrefetch={preconnectOrigins}
        preconnect={preconnectOrigins}
        keywords={keywords}
      />

      <div className="min-h-screen bg-[var(--m360-bg)] text-[var(--m360-deep-black)] flex flex-col">
        {/* HEADER + NAV */}
        <header className="border-b border-white/10 bg-[var(--m360-dark-purple)] text-white sticky top-0 z-30 backdrop-blur">
          <div className="mx-auto w-full max-w-7xl px-4 flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3">
              <a href="/" className="hover:opacity-90 transition">
                <img src="/img/logo-white-mobilhub-new.png" alt="MobilHub" className="h-5 w-auto" />
              </a>
              <span className="hidden h-6 w-px bg-white/20 sm:inline-block" />
              <span className="hidden text-[11px] text-white/70 sm:inline">Digital Showroom Resmi</span>
            </div>

            <SalesHeaderLinks
              className="hidden items-center gap-4 text-[11px] font-medium text-white lg:flex"
              linkClassName="!text-white hover:!text-[var(--m360-primary)] transition"
              items={[
                { href: "#home", label: "Home" },
                { href: "#lihat-mobil", label: "Lihat Mobil" },
                { href: "#promo-testimoni", label: "Testimoni" },
                { href: "#kontak", label: "Kontak" }
              ]}
            />

            <div className="lg:hidden">
              <SalesMobileMenu
                items={[
                  { href: "#profil", label: "Home" },
                  { href: "#lihat-mobil", label: "Lihat Mobil" },
                  { href: "#promo-testimoni", label: "Testimoni" },
                  { href: "#kontak", label: "Kontak" }
                ]}
              />
            </div>
          </div>
        </header>

        {/* MAIN */}
        <main className="flex-1">
          <SalesDealerPage
            sales={{
              id: sales.id,
              name: sales.name,
              city: sales.city,
              dealership: sales.dealership,
              bio: sales.bio,
              photoUrl: sales.photoUrl,
              whatsapp: sales.whatsapp,
              phone: sales.phone,
              plan: sales.plan,
              promosCount: sales.promosCount,
              testimonialsCount: sales.testimonialsCount,
              carsCount,
              promoCarsCount
            }}
            salesSlug={sales.slug}
            whatsappMessage={whatsappMessage}
            sourceUrl={sourceUrl}
            initialCars={cars}
            initialNextCursor={nextCursor}
          />

          <Suspense fallback={<SalesPromoTestimoniSkeleton />}>
            <SalesPromoTestimoni salesId={sales.id} salesName={sales.name} />
          </Suspense>

          {/* CONTACT (removed: info already present in header CTAs) */}
          <div id="kontak" className="h-0 scroll-mt-24" />
        </main>

        {/* FOOTER */}
        <footer className="border-t border-[var(--m360-soft-silver)] bg-[var(--m360-bg)] py-4 pb-[72px] lg:pb-4">
          <div className="mx-auto w-full max-w-7xl px-4 flex flex-col items-center justify-between gap-2 text-[11px] text-[var(--m360-cool-grey)] sm:flex-row">
            <span>© {new Date().getFullYear()} MobilHub. Semua hak cipta dilindungi.</span>
            <a
              href="https://mobilhub.id"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 font-semibold text-[var(--m360-royal-purple)] hover:text-[var(--m360-electric-violet)]"
            >
              <span>Powered by</span>
              <img src="/img/logo-gradation-mobilhub.png" alt="MobilHub" className="h-5 w-auto" />
            </a>
          </div>
        </footer>

      </div>
    </>
  );
}
