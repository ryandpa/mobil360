import { notFound } from "next/navigation";
import LeadForm from "../../../components/forms/lead-form";
import CarCard, { CarWithImages } from "../../../components/sales/car-card";
import SEOHead from "../../../components/seo/seo-head";
import { prisma } from "../../../lib/prisma";
import { getEffectivePlan, PLAN_CONFIGS } from "../../../lib/planConfig";
import { absoluteUrl } from "../../../lib/seo";
import { toSlug } from "../../../lib/slug";
import { formatDate } from "../../../lib/utils";

export const revalidate = 30;

export default async function SalesProfilePage({ params }: { params: Promise<{ salesSlug: string }> }) {
  const { salesSlug } = await params;

  const sales = await prisma.sales.findFirst({
    where: { slug: salesSlug, paymentStatus: "paid" },
    include: {
      cars: {
        where: { isAvailable: true },
        orderBy: { createdAt: "desc" },
        include: { images: { orderBy: { order: "asc" } } }
      },
      promos: { orderBy: { createdAt: "desc" } },
      testimonials: { orderBy: { createdAt: "desc" } }
    }
  });

  if (!sales) notFound();

  const planId = getEffectivePlan(sales);
  const planLabel = PLAN_CONFIGS[planId].label;

  const brandSet = new Set<string>();
  sales.cars.forEach((car: CarWithImages) => {
    if (car.brand) brandSet.add(car.brand);
  });
  const brandList = Array.from(brandSet);

  const title = `Sales Mobil ${sales.city} – ${sales.name}`;
  const description = `Hubungi ${sales.name}, sales mobil di ${sales.city}. Lihat katalog mobil, promo, dan testimoni.`;
  const canonicalPath = `/${sales.slug}`;
  const ogImage = sales.photoUrl || "/images/og-default.jpg";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: `${sales.name} - Sales Mobil`,
    url: absoluteUrl(canonicalPath),
    image: sales.photoUrl || undefined,
    address: sales.city
      ? {
          "@type": "PostalAddress",
          addressLocality: sales.city,
          addressRegion: "Indonesia"
        }
      : undefined,
    telephone: sales.phone || undefined,
    areaServed: sales.city || undefined,
    brand: sales.dealership || undefined
  };

  const whatsappMessage = encodeURIComponent(
    "Hi, saya dapat info dari web mobil360.web.id dan tertarik dengan mobil yang Anda jual."
  );

  return (
    <>
      <SEOHead
        title={title}
        description={description}
        canonicalPath={canonicalPath}
        ogImage={ogImage}
        jsonLd={jsonLd}
      />

      <div className="min-h-screen bg-[var(--m360-bg)] text-[var(--m360-deep-black)] flex flex-col">
        {/* HEADER + NAV */}
        <header className="border-b border-white/10 bg-[var(--m360-dark-purple)] text-white sticky top-0 z-30 backdrop-blur">
          <div className="container flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3">
              <a href="/" className="hover:opacity-90 transition">
                <img src="/img/logo-white.png" alt="Mobil360" className="h-5 w-auto" />
              </a>
              <span className="hidden h-6 w-px bg-white/20 sm:inline-block" />
              <span className="hidden text-[11px] text-white/70 sm:inline">
                Profil sales resmi Mobil360
              </span>
            </div>

            <nav className="hidden items-center gap-4 text-[11px] font-medium text-white sm:flex">
              <a href="#profil" className="text-white hover:text-[var(--m360-primary)] transition">
                Profil
              </a>
              <a href="#katalog" className="text-white hover:text-[var(--m360-primary)] transition">
                Katalog Mobil
              </a>
              <a
                href="#promo-testimoni"
                className="text-white hover:text-[var(--m360-primary)] transition"
              >
                Promo &amp; Testimoni
              </a>
              <a href="#kontak" className="text-white hover:text-[var(--m360-primary)] transition">
                Kontak
              </a>
            </nav>

            <a
              href="/?plan=growth#daftar"
              className="rounded-full bg-[var(--m360-royal-purple)] px-3 py-1.5 text-[11px] sm:text-xs font-semibold shadow-sm hover:bg-[var(--m360-electric-violet)] transition"
            >
              Buat profil Anda
            </a>
          </div>
        </header>

        {/* MAIN */}
        <main className="flex-1">
          {/* Hero / Profil */}
          <section
            id="profil"
            className="section bg-gradient-to-b from-[var(--m360-dark-purple)] via-[var(--m360-royal-purple)]/95 to-[var(--m360-bg)]"
          >
            <div className="container grid gap-6 lg:grid-cols-3 lg:items-start">
              {/* Kartu profil */}
              <div className="lg:col-span-2 space-y-4 rounded-3xl bg-white/90 p-6 shadow-[0_18px_45px_-24px_rgba(37,15,70,0.6)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                  <img
                    src={sales.photoUrl || "https://placehold.co/96x96?text=Sales"}
                    alt={sales.name}
                    className="h-20 w-20 rounded-full object-cover ring-2 ring-[var(--m360-lavender-grey)]"
                  />
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--m360-lavender-grey)]/60 px-3 py-1 text-[11px] font-semibold text-[var(--m360-royal-purple)]">
                        {planLabel}
                      </span>
                      <span className="rounded-full bg-[var(--m360-bg)] px-3 py-1 text-[11px] font-semibold text-[var(--m360-cool-grey)] ring-1 ring-[var(--m360-soft-silver)]/80">
                        Mobil360
                      </span>
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold text-[var(--m360-deep-black)]">
                      {sales.name}
                    </h1>
                    <p className="text-sm text-[var(--m360-cool-grey)]">
                      {sales.dealership || "Sales Mobil"} • {sales.city}
                    </p>
                    {sales.email && (
                      <p className="text-xs text-[var(--m360-cool-grey)]">{sales.email}</p>
                    )}
                  </div>
                </div>

                <p className="text-sm md:text-base leading-relaxed text-[var(--m360-cool-grey)]">
                  {sales.bio || "Sales mobil terpercaya, siap membantu Anda menemukan mobil terbaik tanpa ribet."}
                </p>

                <div className="flex flex-wrap gap-3">
                  {sales.whatsapp && (
                    <a
                      href={`https://wa.me/${sales.whatsapp}?text=${whatsappMessage}`}
                      className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-600 transition"
                    >
                      Chat WhatsApp
                    </a>
                  )}
                  {sales.phone && (
                    <a
                      href={`tel:${sales.phone}`}
                      className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[var(--m360-deep-black)] shadow-sm ring-1 ring-[var(--m360-soft-silver)] hover:bg-[var(--m360-lavender-grey)]/50 transition"
                    >
                      Telepon Sales
                    </a>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl bg-[var(--m360-bg)] px-3 py-2.5 ring-1 ring-[var(--m360-soft-silver)]/70">
                    <p className="text-xs text-[var(--m360-cool-grey)]">Unit tersedia</p>
                    <p className="text-xl font-semibold text-[var(--m360-deep-black)]">
                      {sales.cars.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--m360-bg)] px-3 py-2.5 ring-1 ring-[var(--m360-soft-silver)]/70">
                    <p className="text-xs text-[var(--m360-cool-grey)]">Promo aktif</p>
                    <p className="text-xl font-semibold text-[var(--m360-deep-black)]">
                      {sales.promos.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--m360-bg)] px-3 py-2.5 ring-1 ring-[var(--m360-soft-silver)]/70">
                    <p className="text-xs text-[var(--m360-cool-grey)]">Testimoni</p>
                    <p className="text-xl font-semibold text-[var(--m360-deep-black)]">
                      {sales.testimonials.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--m360-bg)] px-3 py-2.5 ring-1 ring-[var(--m360-soft-silver)]/70">
                    <p className="text-xs text-[var(--m360-cool-grey)]">Kota</p>
                    <p className="text-xl font-semibold text-[var(--m360-deep-black)]">
                      {sales.city}
                    </p>
                  </div>
                </div>
              </div>

              {/* Lead form samping */}
              <div className="rounded-3xl bg-white/95 p-6 shadow-[0_18px_45px_-26px_rgba(37,15,70,0.7)] ring-1 ring-[var(--m360-soft-silver)]">
                <h3 className="text-lg font-semibold text-[var(--m360-deep-black)]">
                  Tinggalkan pesan
                </h3>
                <p className="mb-4 text-sm text-[var(--m360-cool-grey)]">
                  Sales akan menghubungi Anda secepatnya.
                </p>
                <LeadForm salesId={sales.id} source="profile" />
              </div>
            </div>
          </section>

          {/* KATALOG MOBIL */}
          <section id="katalog" className="section">
            <div className="container space-y-6">
              <div className="rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1 px-4 py-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">
                      Katalog mobil
                    </p>
                    <h2 className="text-2xl font-semibold text-[var(--m360-deep-black)]">
                      Unit tersedia
                    </h2>
                    <p className="text-sm text-[var(--m360-cool-grey)]">
                      {sales.cars.length} unit • {sales.city}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:items-end">
                    {brandList.length > 0 && (
                      <div className="flex flex-wrap gap-2 justify-start sm:justify-end">
                        {brandList.map((brand) => (
                          <span
                            key={brand}
                            className="rounded-full bg-[var(--m360-lavender-grey)]/50 px-3 py-1 text-xs font-semibold text-[var(--m360-royal-purple)] ring-1 ring-[var(--m360-lavender-grey)]"
                          >
                            {brand}
                          </span>
                        ))}
                      </div>
                    )}
                    <span className="text-[11px] text-[var(--m360-cool-grey)]">
                      Semua harga adalah harga cash / OTR.
                    </span>
                  </div>
                </div>

                {sales.cars.length === 0 ? (
                  <p className="mt-4 text-sm text-[var(--m360-cool-grey)]">
                    Belum ada mobil yang ditambahkan.
                  </p>
                ) : (
                  <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {sales.cars.map((car: CarWithImages) => (
                      <div key={car.id} className="h-full">
                        {/* CarCard sudah punya layout sendiri, kita biarkan,
                            cuma dibungkus biar grid rapi */}
                        <CarCard car={car} showBrandLinks={false} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* PROMO & TESTIMONI */}
          <section id="promo-testimoni" className="section bg-[var(--m360-bg)]">
            <div className="container grid gap-6 lg:grid-cols-2">
              {/* Promo */}
              <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">
                      Promo
                    </p>
                    <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">
                      Promo aktif
                    </h2>
                  </div>
                  <span className="text-sm text-[var(--m360-cool-grey)]">
                    {sales.promos.length} promo
                  </span>
                </div>
                {sales.promos.length === 0 ? (
                  <p className="text-sm text-[var(--m360-cool-grey)]">
                    Belum ada promo.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {sales.promos.map(
                      (promo: {
                        id: number;
                        title: string;
                        description: string;
                        validUntil: Date | null;
                      }) => (
                        <div
                          key={promo.id}
                          className="card space-y-1 rounded-2xl border border-[var(--m360-lavender-grey)] bg-[var(--m360-bg)]/90 px-4 py-3 hover:-translate-y-0.5 hover:shadow-md transition"
                        >
                          <p className="text-sm md:text-base font-semibold text-[var(--m360-deep-black)]">
                            {promo.title}
                          </p>
                          <p className="text-sm text-[var(--m360-cool-grey)]">
                            {promo.description}
                          </p>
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

              {/* Testimoni */}
              <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">
                      Testimoni
                    </p>
                    <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">
                      Testimoni pelanggan
                    </h2>
                  </div>
                  <span className="text-sm text-[var(--m360-cool-grey)]">
                    {sales.testimonials.length} testimoni
                  </span>
                </div>
                {sales.testimonials.length === 0 ? (
                  <p className="text-sm text-[var(--m360-cool-grey)]">
                    Belum ada testimoni.
                  </p>
                ) : (
                  <div className="grid gap-3">
                    {sales.testimonials.map(
                      (t: {
                        id: number;
                        photoUrl: string | null;
                        customerName: string;
                        rating: number;
                        message: string;
                      }) => (
                        <div
                          key={t.id}
                          className="card flex gap-3 rounded-2xl border border-[var(--m360-lavender-grey)] bg-[var(--m360-bg)]/90 px-4 py-3"
                        >
                          {t.photoUrl && (
                            <img
                              src={t.photoUrl}
                              alt={t.customerName}
                              className="h-12 w-12 rounded-full object-cover ring-1 ring-[var(--m360-soft-silver)]"
                            />
                          )}
                          <div className="space-y-1">
                            <p className="font-semibold text-[var(--m360-deep-black)]">
                              {t.customerName}
                            </p>
                            <p className="text-xs text-amber-500">
                              {"★".repeat(t.rating)}
                            </p>
                            <p className="text-sm text-[var(--m360-cool-grey)]">
                              {t.message}
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* CONTACT */}
          <section id="kontak" className="section">
            <div className="container grid gap-6 lg:grid-cols-2">
              <div className="card rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <h3 className="text-lg font-semibold text-[var(--m360-deep-black)]">
                  Hubungi langsung
                </h3>
                <p className="text-sm text-[var(--m360-cool-grey)]">
                  Hubungi langsung, silakan hubungi nomor di bawah.
                </p>
                <div className="mt-4 space-y-2 text-sm text-[var(--m360-cool-grey)]">
                  {sales.phone && <p>Telepon: {sales.phone}</p>}
                  {sales.whatsapp && <p>WhatsApp: {sales.whatsapp}</p>}
                  {sales.email && <p>Email: {sales.email}</p>}
                  {sales.city && <p>Kota: {sales.city}</p>}
                </div>
              </div>
              <div className="card rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <h3 className="text-lg font-semibold text-[var(--m360-deep-black)]">
                  Kirim pesan cepat
                </h3>
                <LeadForm salesId={sales.id} source="profile-section" />
              </div>
            </div>
          </section>
        </main>

        {/* FOOTER */}
        <footer className="border-t border-[var(--m360-soft-silver)] bg-[var(--m360-bg)] py-4">
          <div className="container flex flex-col items-center justify-between gap-2 text-[11px] text-[var(--m360-cool-grey)] sm:flex-row">
            <span>
              © {new Date().getFullYear()} Mobil360. Semua hak cipta dilindungi.
            </span>
            <span>
              Powered by{" "}
              <a
                href="https://mobil360.web.id"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[var(--m360-royal-purple)] hover:text-[var(--m360-electric-violet)]"
              >
                mobil360.web.id
              </a>
            </span>
          </div>
        </footer>

        {/* FLOATING WHATSAPP */}
        {sales.whatsapp && (
          <a
            href={`https://wa.me/${sales.whatsapp}?text=${whatsappMessage}`}
            className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-3 py-2 text-xs font-semibold text-white shadow-lg hover:bg-emerald-600 transition transform hover:-translate-y-0.5 animate-bounce"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-base">
              💬
            </span>
            <span className="hidden sm:inline">
              Chat via WhatsApp
            </span>
          </a>
        )}
      </div>
    </>
  );
}
