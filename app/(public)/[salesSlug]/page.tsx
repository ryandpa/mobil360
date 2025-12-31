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
import { getPublicActivePromoCarsCount, getPublicCarsCount, getPublicSalesBase } from "../../../lib/public-sales-cache";
import { getEffectivePlan } from "../../../lib/planConfig";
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
  const sales = await getPublicSalesBase(salesSlug);

  if (!sales) notFound();

  const planId = getEffectivePlan(sales as any);
  const [carsCount, promoCarsCount] = await Promise.all([
    getPublicCarsCount(sales.id),
    getPublicActivePromoCarsCount(sales.id, planId)
  ]);

  const initial = await (async () => {
    try {
      return await getPublicSalesInitial({ salesSlug: sales.slug, limitParam: "24" });
    } catch {
      return null;
    }
  })();

  if (process.env.PERF_LOG === "1") {
    const ms = performance.now() - started;
    // eslint-disable-next-line no-console
    console.log("[perf] public sales page (server) sales+counts", { ms: Math.round(ms), salesSlug });
  }

  const cityLabel = sales.city ? ` ${sales.city}` : "";
  const title = `Sales Mobil${cityLabel} - ${sales.name}`;
  const description = `Hubungi ${sales.name}, sales mobil${cityLabel}. Lihat katalog mobil, promo, dan testimoni.`;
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
  const isRootDomainRequest = hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`;
  const isSubdomainRequest = hostname.endsWith(`.${ROOT_DOMAIN}`) && !isRootDomainRequest;

  const whatsappMessage = encodeURIComponent(
    "Hi, saya dapat info dari web mobilhub.id dan tertarik dengan mobil yang Anda jual."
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
      />

      <div className="min-h-screen bg-[var(--m360-bg)] text-[var(--m360-deep-black)] flex flex-col">
        {/* HEADER + NAV */}
        <header className="border-b border-white/10 bg-[var(--m360-dark-purple)] text-white sticky top-0 z-30 backdrop-blur">
          <div className="container flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3">
              <a href="/" className="hover:opacity-90 transition">
                <img src="/img/logo-white-mobilhub-new.png" alt="MobilHub" className="h-5 w-auto" />
              </a>
              <span className="hidden h-6 w-px bg-white/20 sm:inline-block" />
              <span className="hidden text-[11px] text-white/70 sm:inline">Profil sales resmi MobilHub</span>
            </div>

            <SalesHeaderLinks
              className="hidden items-center gap-4 text-[11px] font-medium text-white sm:flex"
              linkClassName="!text-white hover:!text-[var(--m360-primary)] transition"
              items={[
                { href: "#profil", label: "Profil" },
                { href: "#lihat-mobil", label: "Lihat Mobil" },
                { href: "#promo-testimoni", label: "Promo & Testimoni" },
                { href: "#kontak", label: "Kontak" }
              ]}
            />

            <div className="sm:hidden">
              <SalesMobileMenu
                items={[
                  { href: "#profil", label: "Profil" },
                  { href: "#lihat-mobil", label: "Lihat Mobil" },
                  { href: "#promo-testimoni", label: "Promo & Testimoni" },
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
              plan: planId,
              promosCount: sales._count.promos,
              testimonialsCount: sales._count.testimonials,
              carsCount,
              promoCarsCount
            }}
            salesSlug={sales.slug}
            whatsappMessage={whatsappMessage}
            initialCars={initial?.cars ?? []}
            initialNextCursor={initial?.nextCursor ?? null}
          />

          <Suspense fallback={<SalesPromoTestimoniSkeleton />}>
            <SalesPromoTestimoni salesId={sales.id} salesName={sales.name} />
          </Suspense>

          {/* CONTACT (removed: info already present in header CTAs) */}
          <div id="kontak" className="h-0 scroll-mt-24" />
        </main>

        {/* FOOTER */}
        <footer className="border-t border-[var(--m360-soft-silver)] bg-[var(--m360-bg)] py-4">
          <div className="container flex flex-col items-center justify-between gap-2 text-[11px] text-[var(--m360-cool-grey)] sm:flex-row">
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
