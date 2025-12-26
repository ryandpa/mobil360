import { notFound } from "next/navigation";
import SalesDealerPage from "../../../components/public/sales-dealer-page";
import SalesMobileMenu from "../../../components/public/sales-mobile-menu";
import SalesHeaderLinks from "../../../components/public/sales-header-links";
import LeadForm from "../../../components/forms/lead-form";
import SEOHead from "../../../components/seo/seo-head";
import { prisma } from "../../../lib/prisma";
import { formatDate } from "../../../lib/utils";
import { headers } from "next/headers";
import { buildSalesJsonLd } from "../../../lib/seo";

export const revalidate = 60;

const ROOT_DOMAIN = process.env.ROOT_DOMAIN ?? "mobilhub.id";

function hostnameFromHost(host: string) {
  return (host || "").split(":")[0].toLowerCase();
}

export default async function SalesProfilePage({ params }: { params: Promise<{ salesSlug: string }> }) {
  const { salesSlug } = await params;

  const started = performance.now();
  const sales = await prisma.sales.findFirst({
    where: { slug: salesSlug, paymentStatus: "paid" },
    select: {
      id: true,
      name: true,
      city: true,
      dealership: true,
      bio: true,
      photoUrl: true,
      whatsapp: true,
      phone: true,
      slug: true,
      plan: true,
      promos: {
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, description: true, validUntil: true, createdAt: true }
      },
      testimonials: {
        orderBy: { createdAt: "desc" },
        select: { id: true, photoUrl: true, customerName: true, rating: true, message: true, createdAt: true }
      }
    }
  });

  if (!sales) notFound();

  const carsCount = await prisma.car.count({
    where: { salesId: sales.id, isAvailable: true }
  });

  if (process.env.PERF_LOG === "1") {
    const ms = performance.now() - started;
    // eslint-disable-next-line no-console
    console.log("[perf] public sales page (server) sales+counts", { ms: Math.round(ms), salesSlug });
  }

  const cityLabel = sales.city ? ` ${sales.city}` : "";
  const title = `Sales Mobil${cityLabel} - ${sales.name}`;
  const description = `Hubungi ${sales.name}, sales mobil${cityLabel}. Lihat katalog mobil, promo, dan testimoni.`;
  const canonicalUrl = `https://${ROOT_DOMAIN}/sales/${sales.slug}`;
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
        noIndex={isSubdomainRequest}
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
              promosCount: sales.promos.length,
              testimonialsCount: sales.testimonials.length,
              carsCount
            }}
            salesSlug={sales.slug}
            whatsappMessage={whatsappMessage}
          />

          {/* PROMO & TESTIMONI */}
          <section id="promo-testimoni" className="section scroll-mt-24 bg-[var(--m360-bg)] pt-8 sm:pt-16">
            <div className="container space-y-6">
              {/* Promo */}
              <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">Promo</p>
                    <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">Promo aktif</h2>
                  </div>
                  <span className="text-sm text-[var(--m360-cool-grey)]">{sales.promos.length} promo</span>
                </div>
                {sales.promos.length === 0 ? (
                  <p className="text-sm text-[var(--m360-cool-grey)]">Belum ada promo.</p>
                ) : (
                  <div className="space-y-3">
                    {sales.promos.map(
                      (promo: { id: number; title: string; description: string; validUntil: Date | null }) => (
                        <div
                          key={promo.id}
                          className="card space-y-1 rounded-2xl border border-[var(--m360-lavender-grey)] bg-[var(--m360-bg)]/90 px-4 py-3 hover:-translate-y-0.5 hover:shadow-md transition"
                        >
                          <p className="text-sm md:text-base font-semibold text-[var(--m360-deep-black)]">{promo.title}</p>
                          <p className="text-sm text-[var(--m360-cool-grey)]">{promo.description}</p>
                          {promo.validUntil && (
                            <p className="text-xs text-[var(--m360-cool-grey)]">
                              Berlaku hingga {formatDate(promo.validUntil)}
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
              {/* Testimoni */}
              <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">Testimoni</p>
                    <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">Testimoni pelanggan</h2>
                  </div>
                  <span className="text-sm text-[var(--m360-cool-grey)]">{sales.testimonials.length} testimoni</span>
                </div>
                {sales.testimonials.length === 0 ? (
                  <p className="text-sm text-[var(--m360-cool-grey)]">Belum ada testimoni.</p>
                ) : (
                  <div className="grid gap-3">
                    {sales.testimonials.map(
                      (t: { id: number; photoUrl: string | null; customerName: string; rating: number; message: string }) => (
                        <div
                          key={t.id}
                          className="card flex gap-3 rounded-2xl border border-[var(--m360-lavender-grey)] bg-[var(--m360-bg)]/90 px-4 py-3"
                        >
                          {t.photoUrl ? (
                            <img
                              src={t.photoUrl}
                              alt={t.customerName}
                              className="h-12 w-12 rounded-full object-cover ring-1 ring-[var(--m360-soft-silver)]"
                            />
                          ) : (
                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[var(--m360-lavender-grey)] ring-1 ring-[var(--m360-soft-silver)]">
                              <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-[var(--m360-cool-grey)]" aria-hidden="true">
                                <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" stroke="currentColor" strokeWidth="2" />
                                <path d="M4 20a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                              </svg>
                            </div>
                          )}
                          <div className="space-y-1">
                            <p className="font-semibold text-[var(--m360-deep-black)]">{t.customerName}</p>
                            <p className="text-xs text-amber-500">{"★".repeat(t.rating)}</p>
                            <p className="text-sm text-[var(--m360-cool-grey)]">{t.message}</p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">Pesan</p>
                  <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">Kirim pesan</h2>
                  <p className="mt-1 text-sm text-[var(--m360-cool-grey)]">Isi form untuk dihubungi sales.</p>
                </div>
                <LeadForm salesId={sales.id} source="public-testimoni-inline" />
              </div>
            </div>
            </div>
          </section>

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
