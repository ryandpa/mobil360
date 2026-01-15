"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import LandingSignupForm from "../forms/landing-signup-form";
import { formatCurrencyIDR, formatDate } from "../../lib/utils";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";

export type SalesWithRelations = {
  id: number;
  name: string;
  city: string;
  slug: string;
  photoUrl: string | null;
  bio: string | null;
  cars: {
    id: number;
    name: string;
    brand: string;
    model: string;
    year: number;
    priceOtr: number;
    imageUrl: string | null;
    promoEnabled: boolean;
    promoLabel: string | null;
    promoPrice: number | null;
    promoStartAt: Date | null;
    promoEndAt: Date | null;
  }[];
};

// Nav item untuk header
const NAV_ITEMS = [
  { id: "keunggulan", label: "Keunggulan" },
  { id: "harga", label: "Harga" },
  { id: "sales", label: "Sales Pilihan" }
];

const PACKAGES = [
  {
    id: "growth",
    planKey: "growth",
    name: "Growth",
    icon: "📈",
    originalPrice: "Rp 149.000",
    price: "Rp 99.000 / bulan",
    tagline: "Cocok untuk sales yang mulai mengumpulkan dan mengelola lead.",
    priceNote: "Limit 10 mobil • 6 foto/mobil",
    recommended: false,
    features: [
      "1 website aktif",
      "Maksimal 10 listing mobil",
      "Maksimal 6 foto per mobil",
      "Dashboard leads (lihat lead masuk)",
      "Bagikan link website ke calon pembeli",
      "Tanpa promo permobil",
      "Tanpa custom subdomain"
    ]
  },
  {
    id: "business",
    planKey: "business",
    name: "Business",
    icon: "🏢",
    originalPrice: "Rp 249.000",
    price: "Rp 199.000 / bulan",
    tagline: "Untuk sales aktif yang ingin menjaga setiap peluang agar tidak terlewat.",
    priceNote: "Limit 50 mobil • 10 foto/mobil",
    recommended: true,
    features: [
      "1 website sales aktif",
      "Maksimal 50 listing mobil",
      "Maksimal 10 foto per mobil",
      "Dapat menambah promo permobil",
      "Dapat subdomain (namasales.mobilhub)",
      "Dashboard Leads lengkap",
      "Update status lead",
      "Follow-up lead langsung dari dashboard",
      "Filter & sortir leads",
      "Export leads",
      "Bagikan link website ke calon pembeli"
    ]
  },
  {
    id: "enterprise",
    planKey: "enterprise",
    name: "Enterprise",
    icon: "🏬",
    originalPrice: "Rp 399.000",
    price: "Rp 299.000 / bulan",
    tagline: "Untuk sales dengan banyak stok dan traffic tinggi yang butuh kontrol lebih detail.",
    priceNote: "Limit 300 mobil • 20 foto/mobil",
    recommended: false,
    features: [
      "1 website sales aktif",
      "Maksimal 300 listing mobil",
      "Maksimal 20 foto per mobil",
      "Dapat menambah promo permobil",
      "Dapat subdomain (namasales.mobilhub)",
      "Dashboard Leads lengkap",
      "Update status lead",
      "Follow-up lead langsung dari dashboard",
      "Filter & sortir leads",
      "Export leads",
      "Bagikan link website ke calon pembeli"
    ]
  }
];


type PlanKey = "growth" | "business" | "enterprise";

function isPromoActive(
  car: Pick<SalesWithRelations["cars"][number], "promoEnabled" | "promoStartAt" | "promoEndAt">,
  now: Date
) {
  if (!car.promoEnabled) return false;
  if (car.promoStartAt && car.promoStartAt > now) return false;
  if (car.promoEndAt && car.promoEndAt < now) return false;
  return true;
}

const LeadForm = dynamic(() => import("../forms/lead-form"), { ssr: false });

export default function HomeContent({ salesList, serverNowIso }: { salesList: SalesWithRelations[]; serverNowIso: string }) {
  const searchParams = useSearchParams();
  const initialPlanFromUrl = (searchParams.get("plan") as PlanKey | null) || "growth";
  const [selectedPlan, setSelectedPlan] = useState<PlanKey>(initialPlanFromUrl);
  const serverNow = new Date(serverNowIso);
  const [contactOpen, setContactOpen] = useState<null | { salesId: number; name: string; slug: string }>(null);

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPackageInfo, setShowPackageInfo] = useState(false);

  const [isManualScroll, setIsManualScroll] = useState(false);

  const scrollToSection = (id: string) => {
    const section = document.getElementById(id);
    if (!section) return;

    setIsManualScroll(true);
    setActiveId(id); // langsung set aktif

    const headerOffset = 80; // kira2 tinggi navbar
    const elementPosition = section.getBoundingClientRect().top + window.scrollY;
    const offsetPosition = elementPosition - headerOffset;

    window.scrollTo({
      top: offsetPosition,
      behavior: "smooth"
    });

    // Lepas lock setelah animasi scroll selesai
    window.setTimeout(() => {
      setIsManualScroll(false);
    }, 900); // 0.9s cukup aman untuk smooth scroll
  };

  const handleSelectPlan = (plan: PlanKey) => {
    setSelectedPlan(plan);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("plan", plan);
      // update URL + hash #daftar tanpa reload
      window.history.replaceState(
        {},
        "",
        `${url.pathname}?${url.searchParams.toString()}#daftar`
      );

      const section = document.getElementById("form-register");
      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!contactOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContactOpen(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contactOpen]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (isManualScroll) return; // lagi scroll manual, jangan ubah activeId

        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visible?.target?.id) {
          setActiveId(visible.target.id);
        }
      },
      {
        rootMargin: "-45% 0px -45% 0px",
        threshold: [0.1, 0.3, 0.6]
      }
    );

    NAV_ITEMS.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [isManualScroll]);

  const fadeIn = {
    initial: { opacity: 1, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: "easeOut" }
  };

  const sectionFade = {
    initial: { opacity: 1, y: 30 },
    whileInView: { opacity: 1, y: 0 },
    transition: { duration: 0.5 },
    viewport: { once: true, amount: 0.3 }
  };

  const stepVariant = {
    hidden: { opacity: 1, x: 80 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        type: "spring",
        stiffness: 160,
        damping: 20,
        bounce: 0.35,
      },
    },
  };

  const steps = [
    {
      number: "1",
      title: "Input stok mobil yang siap dijual",
      desc: "nama, merk, model, tahun, harga, dan detail penting lainnya"
    },
    {
      number: "2",
      title: "Atur penawaran agar lebih menarik calon pembeli",
      desc: "harga, promo jika ada, dan informasi pendukung"
    },
    {
      number: "3",
      title: "Bagikan link digital showroom kamu untuk kumpulkan lead",
      desc: "Semua calon pembeli masuk ke satu dashboard untuk dikelola"
    }
  ];

  return (
    <div className="bg-[var(--m360-bg)] text-[var(--m360-deep-black)]">
      {showPackageInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Arti nama paket</h3>
            <p className="mt-1 text-sm text-slate-600">
              Nama paket adalah penanda tingkat fitur. Anda bisa mulai dari Growth, lalu upgrade kapan saja.
            </p>
            <div className="mt-4 space-y-2 text-sm text-slate-700">
              <p><span className="font-semibold">Growth</span>: Cocok untuk sales yang mulai mengumpulkan dan mengelola lead.</p>
              <p><span className="font-semibold">Business</span>: cocok untuk sales aktif yang ingin menjaga setiap peluang.</p>
              <p><span className="font-semibold">Enterprise</span>: untuk showroom besar dengan kapasitas lebih tinggi.</p>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200"
                onClick={() => setShowPackageInfo(false)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {/* HEADER */}
      <motion.header
        initial={{ y: -10, opacity: 1 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className={`
            sticky top-0 z-30 backdrop-blur-xl border-b border-white/10
            transition-all duration-300 relative overflow-hidden
            ${isScrolled ? "shadow-lg" : "shadow-sm"}
        `}
      >
        {/* Background gradient ungu */}
        <div
          className={`
            pointer-events-none absolute inset-0 -z-10
            bg-gradient-to-r
            from-[var(--m360-dark-purple)]
            via-[var(--m360-royal-purple)]
            to-[var(--m360-electric-violet)]
            ${isScrolled ? "opacity-95" : "opacity-85"}
            transition-opacity duration-300
            `}
        />

        {/* Animated gradient border bawah header */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden">
          <div
            className="h-full w-[200%] bg-gradient-to-r from-[#0b2a4a] via-[#123a63] via-[#e84b5f] to-[#3bb0ff]
                        animate-[m360GradientBorder_6s_linear_infinite]"
          />
        </div>

        <div
          className={`
            container flex items-center justify-between
            transition-all duration-300
            ${isScrolled ? "py-2.5" : "py-4"}
            `}
        >
          {/* Logo */}
          <Link href="/" className="hover:opacity-90 transition flex items-center">
            <Image
              src="/img/logo-white-mobilhub-new.png"
              alt="MobilHub Logo"
              width={150}       // sesuaikan
              height={18}       // sesuaikan
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-6 text-sm font-medium sm:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveId(item.id);
                    scrollToSection(item.id);
                  }}
                  className={`
                    relative transition-colors
                    text-white
                    ${isActive ? "opacity-100 text-[var(--m360-electric-violet)]" : "opacity-80 hover:opacity-100"}
                    after:absolute after:left-0 after:-bottom-1 after:h-[2px]
                    after:w-0 after:bg-[var(--m360-electric-violet)]
                    after:transition-all after:duration-300
                    hover:after:w-full
                    ${isActive ? "after:w-full" : ""}
                    `}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* CTA desktop */}
          <button
            type="button"
            onClick={() => handleSelectPlan(selectedPlan)}
            className="hidden sm:inline-flex items-center justify-center rounded-full
                        bg-[var(--m360-electric-violet)] px-5 py-2 text-xs font-semibold text-white shadow-sm
                        hover:bg-[var(--m360-royal-purple)] hover:shadow-[0_4px_14px_rgba(140,80,255,0.4)]
                        transition-all"
          >
            Daftar sekarang
          </button>

          {/* Hamburger mobile */}
          <button
            type="button"
            className="sm:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/90 hover:bg-white/10 transition"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            <span className="relative flex h-3.5 w-4 flex-col justify-between">
              <span
                className={`
                    h-[2px] w-full rounded-full bg-white transition-transform duration-200
                    ${menuOpen ? "translate-y-[5px] rotate-45" : ""}
                `}
              />
              <span
                className={`
                    h-[2px] w-full rounded-full bg-white transition-opacity duration-150
                    ${menuOpen ? "opacity-0" : "opacity-80"}
                `}
              />
              <span
                className={`
                    h-[2px] w-full rounded-full bg-white transition-transform duration-200
                    ${menuOpen ? "-translate-y-[5px] -rotate-45" : ""}
                `}
              />
            </span>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="sm:hidden border-t border-white/10 bg-[var(--m360-dark-purple)]/95">
            <div className="container flex flex-col gap-2 py-3">
              {NAV_ITEMS.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      setActiveId(item.id);
                      scrollToSection(item.id);
                    }}
                    className={`
                        text-sm py-1.5
                        text-white
                        ${isActive ? "opacity-100 text-[var(--m360-electric-violet)]" : "opacity-80 hover:opacity-100"}
                    `}
                  >
                    {item.label}
                  </a>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setTimeout(() => {
                    handleSelectPlan(selectedPlan);
                  }, 350);
                }}
                className="mt-2 inline-flex items-center justify-center rounded-full
                            bg-[var(--m360-electric-violet)] px-4 py-2 text-xs font-semibold text-white
                            hover:bg-[var(--m360-royal-purple)] transition"
              >
                Daftar sekarang
              </button>
            </div>
          </div>
        )}
      </motion.header>


      {/* MAIN */}
      <main className="flex flex-col">
        {/* Hero */}
        <section className="section order-1 bg-gradient-to-b from-[var(--m360-lavender-grey)]/80 to-[var(--m360-bg)]">
          <div className="container grid gap-8 lg:grid-cols-2 lg:items-center">
            <motion.div {...fadeIn} className="space-y-4">
              <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-bold leading-tight text-[var(--m360-deep-black)]">
                Closing <span className="text-[var(--m360-royal-purple)]">Lebih</span> <span className="text-[var(--m360-royal-purple)]">Banyak</span>
              </h1>
              <p className="text-lg sm:text-xl font-bold text-[var(--m360-deep-black)]">Karena peluang terjaga dan follow-up leads terkontrol</p>
              <p className="text-base text-[var(--m360-cool-grey)]">
                Semua lead terkumpul rapi dalam satu dashboard. Follow-up jelas dan terarah. Kamu fokus ngejar closing, bukan kehilangan peluang.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectPlan(selectedPlan)}
                  className="rounded-lg bg-[var(--m360-electric-violet)] px-5 py-3 text-sm font-semibold text-white shadow hover:bg-[var(--m360-royal-purple)] transition"
                >
                  Daftar Sekarang
                </button>
                <a
                  href="#sales"
                  className="rounded-lg border border-[var(--m360-royal-purple)] px-5 py-3 text-sm font-semibold text-[var(--m360-royal-purple)] hover:bg-[var(--m360-lavender-grey)] transition"
                >
                  Lihat Contoh Profil
                </a>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm text-[var(--m360-cool-grey)] sm:grid-cols-4">
                {[
                  { title: "Fast", desc: "Optimasi mobile." },
                  { title: "Secure", desc: "Login terproteksi." },
                  { title: "Leads", desc: "Form & WhatsApp." }
                ].map((item) => (
                  <div key={item.title}>
                    <p className="text-2xl font-bold text-[var(--m360-deep-black)]">{item.title}</p>
                    <p>{item.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
            {/* Kanan hero: step tanpa card, animasi dari kanan */}
            <motion.div
              className="relative z-10 w-full max-w-md ml-auto"
              initial="hidden"
              animate="visible"
              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.12 } } }}
            >
              {/* Glow lembut di belakang area step */}
              <div className="pointer-events-none absolute inset-0 rounded-[40px] bg-[var(--m360-electric-violet)]/14 blur-3xl" />

              <div className="relative z-10 space-y-4 rounded-[32px] px-6 py-5">
                <p className="text-sm font-semibold text-[var(--m360-royal-purple)] mb-0.5">
                  Dashboard MobilHub
                </p>
                <h3 className="text-xl font-bold text-[var(--m360-royal-purple)]">
                  Kelola peluang &amp; follow-up Leads dalam satu tempat
                </h3>

                <div className="space-y-3 pt-2">
                  {steps.map((step) => (
                    <motion.div
                      key={step.number}
                      variants={stepVariant}
                      whileHover={{
                        scale: 1.02,
                        y: -2,
                        transition: { type: "spring", stiffness: 260, damping: 18 },
                      }}
                      className="flex items-start gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm
                                hover:shadow-[0_8px_22px_-6px_rgba(120,60,200,0.25)]
                                hover:bg-white/95
                                transition-all duration-300"
                    >
                      <div className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--m360-royal-purple)] text-xs font-semibold text-white">
                        {step.number}
                      </div>
                      <div className="text-sm">
                        <p className="font-semibold text-[var(--m360-deep-black)]">
                          {step.title}
                        </p>
                        <p className="text-[13px] text-[var(--m360-cool-grey)]">
                          {step.desc}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>

          </div>
        </section>

        {/* Sales list */}
        <motion.section id="sales" className="section order-4" {...sectionFade}>
          <div className="container space-y-8">
            {/* Heading */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">
                  Sales pilihan
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[var(--m360-deep-black)]">
                  Contoh Digital Showroom
                </h2>
                <p className="mt-1 text-sm text-[var(--m360-cool-grey)]">
                  Contoh Digital Showroom untuk menampilkan stok mobil dan menangkap peluang closing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectPlan(selectedPlan)}
                className="text-sm font-semibold text-[var(--m360-electric-violet)] hover:text-[var(--m360-royal-purple)]"
              >
                Buat profil Anda
              </button>
            </div>

            {/* Cards */}
            <div className="grid gap-6 md:grid-cols-3">
              {salesList.map((sales, idx) => (
                <motion.div
                  key={sales.id}
                  initial={{ opacity: 1, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  whileHover={{ y: -6 }}
                  className="group flex h-full flex-col rounded-3xl border border-[var(--m360-soft-silver)] bg-white/80 p-4 sm:p-5 shadow-sm backdrop-blur-sm transition-all duration-300 hover:shadow-[0_18px_45px_-24px_rgba(55,18,90,0.6)]"
                >
                  <div className="flex h-full flex-col">
                    {/* Header sales */}
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img
                          src={sales.photoUrl || "https://placehold.co/80x80?text=Sales"}
                          alt={sales.name}
                          className="h-14 w-14 rounded-full object-cover ring-2 ring-[var(--m360-lavender-grey)]"
                        />
                        <span className="absolute -bottom-1 -right-1 rounded-full bg-[var(--m360-electric-violet)] px-2 py-[2px] text-[10px] font-semibold text-white shadow-sm">
                          Sales
                        </span>
                      </div>
                      <div>
                        <p className="text-base font-semibold text-[var(--m360-deep-black)]">
                          {sales.name}
                        </p>
                        <p className="text-xs text-[var(--m360-cool-grey)]">{sales.city}</p>
                      </div>
                    </div>

                    {/* Bio */}
                    <p className="mt-4 line-clamp-2 overflow-hidden text-sm text-[var(--m360-cool-grey)]">
                      {sales.bio || "Sales terpercaya siap membantu Anda menemukan mobil terbaik."}
                    </p>

                    {/* Cars */}
                    <div className="mt-4 space-y-2 pt-1 min-h-[152px]">
                      {sales.cars.map((car) => {
                        const promoActive = isPromoActive(car, serverNow);
                        const showPromoPrice = promoActive && typeof car.promoPrice === "number" && car.promoPrice > 0;
                        return (
                          <a
                            key={car.id}
                            href={`https://${sales.slug}.mobilhub.id/car/${car.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="block cursor-pointer rounded-2xl border border-sky-100 bg-sky-50 px-3 py-3 text-sm transition-all duration-300 hover:border-sky-200 hover:bg-sky-100/60 hover:shadow-[0_6px_18px_-10px_rgba(2,132,199,0.22)]"
                          >
                            <div className="flex items-start gap-3">
                              <img
                                src={car.imageUrl || "https://placehold.co/96x96?text=Mobil"}
                                alt={car.name}
                                className="h-12 w-12 flex-none rounded-xl object-cover ring-1 ring-sky-200/70"
                                loading="lazy"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="line-clamp-2 font-semibold text-[var(--m360-deep-black)] leading-snug">
                                    {car.brand} {car.name} {car.model} {car.year}
                                  </p>
                                  {promoActive ? (
                                    <span className="flex-none rounded-full bg-rose-100 px-2 py-[2px] text-[10px] font-semibold text-rose-700">
                                      {car.promoLabel || "Promo"}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 truncate text-[11px] text-[var(--m360-cool-grey)]">{car.name}</p>
                                <div className="mt-1 flex items-baseline gap-2">
                                  {showPromoPrice ? (
                                    <>
                                      <span className="text-xs text-slate-500 line-through">{formatCurrencyIDR(car.priceOtr)}</span>
                                      <span className="text-sm font-semibold text-sky-700">{formatCurrencyIDR(car.promoPrice!)}</span>
                                    </>
                                  ) : (
                                    <span className="text-sm font-semibold text-sky-700">{formatCurrencyIDR(car.priceOtr)}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </a>
                        );
                      })}
                    </div>

                    <div className="mt-auto grid gap-2 pt-4 sm:grid-cols-2">
                      <a
                        href={`https://${sales.slug}.mobilhub.id`}
                        className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--m360-electric-violet)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--m360-royal-purple)]"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Kunjungi
                      </a>
                      <button
                        type="button"
                        className="inline-flex w-full items-center justify-center rounded-xl bg-[#25D366] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
                        onClick={() => setContactOpen({ salesId: sales.id, name: sales.name, slug: sales.slug })}
                      >
                        Kontak
                      </button>
                    </div>

                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>


        {/* Feature highlights */}
        <motion.section id="keunggulan" className="section order-2 bg-[var(--m360-bg)]" {...sectionFade}>
          <div className="container space-y-6">
            <div className="text-center space-y-2">
              <p className="text-sm font-semibold uppercase tracking-wide text-[var(--m360-royal-purple)]">Keunggulan</p>
              <h2 className="text-2xl font-bold text-[var(--m360-deep-black)]">Kenapa MobilHub bantu closing lebih banyak?</h2>
              <p className="text-sm text-[var(--m360-cool-grey)]">
                Peluang lebih terjaga, follow-up lebih jelas, dan kerja sales lebih terarah.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  title: "Stok jelas & siap dijual",
                  desc: "Foto, spesifikasi, dan harga tampil rapi agar calon pembeli cepat paham dan tidak ragu.",
                  icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
                      <circle cx="7" cy="17" r="2" />
                      <circle cx="17" cy="17" r="2" />
                    </svg>
                  )
                },
                {
                  title: "Follow-up terkontrol",
                  desc: "Semua lead masuk ke satu dashboard sehingga tidak ada peluang yang terlewat.",
                  icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="7" height="9" x="3" y="3" rx="1" />
                      <rect width="7" height="5" x="14" y="3" rx="1" />
                      <rect width="7" height="9" x="14" y="12" rx="1" />
                      <rect width="7" height="5" x="3" y="16" rx="1" />
                    </svg>
                  )
                },
                {
                  title: "Sales lebih meyakinkan",
                  desc: "Mempunyai digital showroom dan informasi jelas, membantu calon pembeli lebih yakin untuk lanjut.",
                  icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <polyline points="16 11 18 13 22 9" />
                    </svg>
                  )
                }
              ].map((item, idx) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 1, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  whileHover={{ y: -4 }}
                  className="card space-y-3 border-[var(--m360-lavender-grey)] p-5"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--m360-lavender-grey)] text-[var(--m360-royal-purple)]">
                    {item.icon}
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--m360-deep-black)]">{item.title}</h3>
                  <p className="text-sm text-[var(--m360-cool-grey)]">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Harga */}
        <motion.section
          id="harga"
          className="section order-3 bg-[var(--m360-bg)]"
          {...sectionFade}
        >
          <div className="container max-w-6xl mx-auto space-y-10">

            {/* Heading */}
            <div className="text-center space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">
                Paket berlangganan
              </p>
              <h2 className="text-2xl font-bold text-[var(--m360-deep-black)]">
                Pilih paket sesuai kebutuhan closing Anda
              </h2>
              <p className="text-sm text-[var(--m360-cool-grey)] max-w-2xl mx-auto">
                Semua paket membantu mengumpulkan lead dan mengatur follow-up agar peluang tetap terjaga.
              </p>
              <button
                type="button"
                onClick={() => setShowPackageInfo(true)}
                className="text-xs font-semibold text-[var(--m360-royal-purple)] underline underline-offset-4 hover:text-[var(--m360-electric-violet)]"
              >
                Apa arti nama paket (Growth/Business/Enterprise)?
              </button>
            </div>

            {/* Cards */}
            <div className="grid gap-6 md:grid-cols-3 md:items-end">
              {PACKAGES.map((pkg, idx) => {
                const isPopular = pkg.recommended;

                return (
                  <motion.div
                    key={pkg.id}
                    initial={{ opacity: 1, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                    className={`
                    relative flex h-full flex-col rounded-3xl border bg-white/80 p-6 backdrop-blur-md
                    transition-all duration-300
                    ${isPopular
                        ? "scale-[1.05] border-[var(--m360-electric-violet)] shadow-[0_20px_45px_-20px_rgba(88,28,135,0.55)] z-10"
                        : "border-[var(--m360-soft-silver)] hover:shadow-[0_18px_40px_-22px_rgba(55,18,90,0.35)]"}
                    `}
                  >
                    {/* Popular Badge */}
                    {isPopular && (
                      <div className="absolute -top-3 right-4 rounded-full bg-[var(--m360-electric-violet)] px-3 py-1 text-[10px] font-semibold text-white shadow-lg">
                        ⭐ Paling Populer
                      </div>
                    )}

                    {/* Modern Icon */}
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--m360-lavender-grey)]/50">
                      {pkg.id === "growth" && (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[var(--m360-electric-violet)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeWidth="2" d="M3 17l6-6 4 4 8-8" />
                        </svg>
                      )}
                      {pkg.id === "business" && (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[var(--m360-electric-violet)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeWidth="2" d="M3 21V8a2 2 0 012-2h3V3h8v3h3a2 2 0 012 2v13" />
                        </svg>
                      )}
                      {pkg.id === "enterprise" && (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[var(--m360-electric-violet)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeWidth="2" d="M3 19h18M4 19V9a1 1 0 011-1h3v11m5 0V4h3v15m5 0V12h-3v7" />
                        </svg>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-semibold text-[var(--m360-deep-black)]">{pkg.name}</h3>
                    <p className="text-xs text-[var(--m360-cool-grey)]">{pkg.tagline}</p>

                    {/* Price */}
                    <p className="mt-4 mb-1 text-sm text-[var(--m360-cool-grey)] line-through">{pkg.originalPrice}</p>
                    <p className="text-base font-semibold text-[var(--m360-electric-violet)]">
                      {pkg.price}
                    </p>
                    <p className="text-xs text-[var(--m360-cool-grey)]">{pkg.priceNote}</p>

                    {/* Features */}
                    <ul className="mt-4 flex-1 space-y-2 text-sm text-[var(--m360-cool-grey)]">
                      {pkg.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <div className="flex h-5 items-center shrink-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--m360-electric-violet)]" />
                          </div>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA */}
                    <button
                      type="button"
                      onClick={() => handleSelectPlan(pkg.planKey as PlanKey)}
                      className={`
                        mt-6 inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-semibold transition-all
                        ${isPopular
                          ? "bg-[var(--m360-electric-violet)] text-white hover:bg-[var(--m360-royal-purple)] shadow-lg"
                          : "border border-[var(--m360-soft-silver)] text-[var(--m360-royal-purple)] hover:border-[var(--m360-electric-violet)] hover:text-[var(--m360-electric-violet)]"}
                    `}
                    >
                      Pilih paket {pkg.name}
                    </button>
                  </motion.div>
                );
              })}
            </div>

          </div>
        </motion.section>

        {/* Signup */}
        <motion.section
          id="daftar"
          className="section scroll-mt-32 order-5 text-white relative overflow-hidden bg-gradient-to-br from-[var(--m360-dark-purple)] via-[var(--m360-royal-purple)] to-[var(--m360-electric-violet)]"
          initial={{ opacity: 0.85, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
        >
          <div className="container grid gap-8 lg:grid-cols-2 lg:items-center">
            <motion.div
              initial={{ opacity: 1, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45 }}
              className="space-y-4"
            >
              <p className="text-sm uppercase tracking-wide text-white/80">Daftar sales</p>
              <h3 className="text-2xl font-bold">Mulai profil sales Anda, aktifkan saat siap closing.</h3>
              <p className="text-sm text-white/85">
                Isi data singkat, pilih paket. Akun akan aktif setelah pembayaran dikonfirmasi admin.
              </p>
              <div className="grid gap-3 text-sm text-white/85 sm:grid-cols-2">
                <div className="rounded-xl border border-white/20 bg-white/5 px-3 py-2">
                  <p className="font-semibold text-white">Lead terpusat</p>
                  <p>Semua minat pembeli masuk ke satu dashboard.</p>
                </div>
                <div className="rounded-xl border border-white/20 bg-white/5 px-3 py-2">
                  <p className="font-semibold text-white">Katalog rapi</p>
                  <p>Stok mobil jelas, mudah dilihat calon pembeli.</p>
                </div>
                <div className="rounded-xl border border-white/20 bg-white/5 px-3 py-2">
                  <p className="font-semibold text-white">Promo & penawaran</p>
                  <p>Dorong minat beli dengan promo yang tepat.</p>
                </div>
                <div className="rounded-xl border border-white/20 bg-white/5 px-3 py-2">
                  <p className="font-semibold text-white">Support awal</p>
                  <p>Tim kami bantu Anda mulai dengan cepat.</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              id="form-register"
              initial={{ opacity: 1, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45 }}
              className="scroll-mt-28 rounded-2xl bg-[var(--m360-bg)] p-6 text-[var(--m360-grey-900)] shadow-lg ring-1 ring-[var(--m360-grey-300)]"
            >
              <LandingSignupForm />
            </motion.div>
          </div>
        </motion.section>
      </main>

      <a
        href={`https://wa.me/6287881965858?text=${encodeURIComponent(
          "Halo MobilHub, saya mau tanya soal paket dan cara mulai. Saya tertarik untuk coba MobilHub."
        )}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat WhatsApp MobilHub"
        title="Chat WhatsApp MobilHub"
        className="fixed bottom-6 right-6 z-40 hidden h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:bg-[#1EBE5D] motion-safe:animate-bounce lg:inline-flex"
      >
        <span className="sr-only">WhatsApp</span>
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <path
            fill="currentColor"
            d="M20.52 3.49A11.89 11.89 0 0012.06 0C5.5.03.18 5.37.2 11.93c0 2.1.56 4.15 1.62 5.95L0 24l6.28-1.65a11.88 11.88 0 005.73 1.46h.01c6.56 0 11.9-5.34 11.92-11.9a11.85 11.85 0 00-3.42-8.42zM12.01 21.8h-.01a9.9 9.9 0 01-5.05-1.39l-.36-.21-3.73.98.99-3.64-.23-.37a9.88 9.88 0 01-1.52-5.25c-.02-5.46 4.4-9.91 9.86-9.93a9.88 9.88 0 017.01 2.91 9.86 9.86 0 012.91 7.01c-.02 5.46-4.48 9.89-9.87 9.89zm5.73-7.83c-.31-.16-1.84-.91-2.13-1.02-.29-.11-.5-.16-.71.16-.21.31-.82 1.02-1 1.23-.19.21-.37.23-.68.08-.31-.16-1.32-.49-2.51-1.56-.93-.83-1.56-1.86-1.74-2.17-.18-.31-.02-.48.14-.64.14-.14.31-.37.47-.55.16-.18.21-.31.31-.52.11-.21.06-.39-.03-.55-.08-.16-.71-1.7-.97-2.33-.26-.63-.52-.54-.71-.55-.18-.01-.39-.01-.6-.01-.21 0-.55.08-.84.39-.29.31-1.1 1.07-1.1 2.61 0 1.54 1.13 3.03 1.29 3.24.16.21 2.22 3.39 5.37 4.75.75.32 1.33.51 1.78.65.75.24 1.44.21 1.98.13.6-.09 1.84-.75 2.1-1.47.26-.71.26-1.31.18-1.47-.08-.16-.29-.26-.6-.42z"
          />
        </svg>
      </a>

      {contactOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Tutup"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setContactOpen(null)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:max-h-[80vh] sm:w-[520px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Kirim pesan ke {contactOpen.name}</p>
                <p className="text-xs text-slate-500">Sales akan menghubungi Anda secepatnya.</p>
              </div>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                onClick={() => setContactOpen(null)}
              >
                Tutup
              </button>
            </div>

            <div className="mt-4">
              <LeadForm salesId={contactOpen.salesId} source="home-sales-card-modal" onSuccess={() => setContactOpen(null)} />
            </div>
          </div>
        </div>
      )}

      <footer className="bg-[var(--m360-dark-purple)] py-8 text-white">
        <div className="container flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between text-white/85">
          <div className="space-y-1">
            <p className="text-lg font-semibold text-white">MobilHub</p>
            <p className="text-sm">Platform profil sales mobil dengan katalog, promo, dan leads terintegrasi.</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a href="#keunggulan" className="hover:text-[var(--m360-electric-violet)]">
              Keunggulan
            </a>
            <a href="#harga" className="hover:text-[var(--m360-electric-violet)]">
              Harga
            </a>
            <a href="#sales" className="hover:text-[var(--m360-electric-violet)]">
              Contoh Profil
            </a>
            <a href="#daftar" className="hover:text-[var(--m360-electric-violet)]">
              Daftar
            </a>
            <Link href="/faq" className="hover:text-[var(--m360-electric-violet)]">
              FAQ
            </Link>
            <Link href="/terms" className="hover:text-[var(--m360-electric-violet)]">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[var(--m360-electric-violet)]">
              Privacy
            </Link>
            <Link href="/dashboard/login" className="hover:text-[var(--m360-electric-violet)]">
              Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

