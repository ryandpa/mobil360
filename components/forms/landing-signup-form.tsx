"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";
import { useCsrfToken } from "../lib/use-csrf-token";

type PlanKey = "growth" | "business" | "enterprise";

const planOptions = [
  { id: "growth", label: "Growth" },
  { id: "business", label: "Business" },
  { id: "enterprise", label: "Enterprise" }
] as const;

const minimumPaymentByPlan: Record<PlanKey, string> = {
  growth: "Rp 99.000",
  business: "Rp 199.000",
  enterprise: "Rp 299.000"
};

async function safeJson(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const CITIES = [
  "Jakarta Selatan", "Jakarta Pusat", "Jakarta Barat", "Jakarta Utara", "Jakarta Timur",
  "Tangerang Selatan", "Tangerang", "Bekasi", "Depok", "Bogor",
  "Bandung", "Surabaya", "Semarang", "Yogyakarta", "Malang", "Bali / Denpasar",
  "Medan", "Palembang", "Makassar", "Pekanbaru", "Lampung",
  "Samarinda", "Balikpapan", "Banjarmasin", "Pontianak", "Manado",
  "Kota Lainnya"
];

export default function LandingSignupForm() {
  const searchParams = useSearchParams();
  const { csrfToken, loading: csrfLoading, refresh } = useCsrfToken();

  const getPlanFromUrl = (): PlanKey => {
    const p = searchParams.get("plan");
    if (p === "growth" || p === "business" || p === "enterprise") return p;
    return "growth";
  };

  const [form, setForm] = useState({
    name: "",
    phone: "",
    whatsapp: "",
    email: "",
    city: "",
    dealership: "",
    plan: getPlanFromUrl(),
    bio: ""
  });

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [submittedPlan, setSubmittedPlan] = useState<PlanKey>(getPlanFromUrl());
  const [showCityDropdown, setShowCityDropdown] = useState(false);

  const csrfReady = useMemo(() => !!csrfToken && !csrfLoading, [csrfToken, csrfLoading]);

  useEffect(() => {
    const planFromUrl = getPlanFromUrl();
    setForm((prev) => ({ ...prev, plan: planFromUrl }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const update =
    (key: keyof typeof form) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setForm({ ...form, [key]: e.target.value });

  const updatePhoneCombined = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "");
    setForm((prev) => ({ ...prev, phone: value, whatsapp: value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    setStatus("loading");
    try {
      let tokenToSend = csrfToken;

      if (!tokenToSend) {
        await refresh();
        throw new Error("Form sedang menyiapkan token keamanan. Silakan klik 'Daftar sekarang' sekali lagi.");
      }

      const res = await fetch("/api/sales-signups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": tokenToSend
        },
        body: JSON.stringify({
          ...form,
          bio: form.bio.slice(0, 200), // Auto-truncate untuk pendaftaran cepat
          hp: ""
        })
      });

      const data = await safeJson(res);

      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data ? (data as any).error : null;
        throw new Error(msg || (typeof data === "string" ? data : "") || "Gagal mendaftar");
      }

      setStatus("success");
      setSubmittedPlan(form.plan);
      setShowSuccessPopup(true);

      setForm({
        name: "",
        phone: "",
        whatsapp: "",
        email: "",
        city: "",
        dealership: "",
        plan: getPlanFromUrl(),
        bio: ""
      });
    } catch (err: any) {
      setStatus("error");
      setError(err?.message || "Terjadi kesalahan");
    }
  };

  return (
    <>
      {showSuccessPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/5">
            {/* Header */}
            <div className="border-b border-slate-100 px-8 py-6">
              <h3 className="text-2xl font-semibold tracking-tight text-slate-900">
                Pendaftaran berhasil 🎉
              </h3>
              <p className="mt-1 text-base leading-relaxed text-slate-600">
                Berikut info pembayaran dan aktivasi akun Anda.
              </p>
            </div>

            {/* Body */}
            <div className="px-8 py-6">
              <div className="space-y-4 text-[15px] leading-relaxed text-slate-700">
                <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
                  <p className="text-slate-700">
                    Pembayaran:{" "}
                    <span className="font-semibold text-slate-900">
                      {minimumPaymentByPlan[submittedPlan]}
                    </span>{" "}
                    <span className="text-slate-500">
                      (paket {submittedPlan})
                    </span>
                  </p>
                </div>

                <div className="space-y-2">
                  <p>
                    <span className="font-semibold text-slate-900">Verifikasi</span>{" "}
                    maksimal{" "}
                    <span className="font-semibold text-slate-900">1×24 jam</span>{" "}
                    setelah klik “Daftar Sekarang”.
                  </p>
                  <p>
                    Silakan kirim bukti pembayaran ke{" "}
                    <span className="font-semibold text-slate-900">admin MobilHub</span>{" "}
                    untuk aktivasi akun.
                  </p>
                </div>

                {/* WhatsApp Admin CTA */}
                <a
                  href="https://wa.me/6287881965858"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-[#1EBE5D] focus:outline-none focus:ring-2 focus:ring-[#25D366]/40"
                >
                  {/* WA icon (inline svg) */}
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M20.52 3.48A11.91 11.91 0 0 0 12.02 0C5.4 0 .02 5.38.02 12c0 2.12.55 4.2 1.6 6.03L0 24l6.14-1.6A11.93 11.93 0 0 0 12.02 24C18.64 24 24 18.62 24 12a11.9 11.9 0 0 0-3.48-8.52Zm-8.5 18.52c-1.93 0-3.82-.5-5.49-1.45l-.4-.23-3.65.95.97-3.55-.26-.41A9.93 9.93 0 0 1 2.02 12c0-5.51 4.49-10 10-10 2.67 0 5.18 1.04 7.07 2.93A9.93 9.93 0 0 1 22.02 12c0 5.51-4.49 10-10 10Zm5.48-7.52c-.3-.15-1.77-.87-2.05-.97-.28-.1-.48-.15-.68.15-.2.3-.78.97-.96 1.17-.18.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.8-1.49-1.79-1.66-2.09-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.68-1.63-.93-2.24-.24-.58-.49-.5-.68-.51h-.58c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.08-.12-.28-.2-.58-.35Z" />
                  </svg>
                  Chat Admin MobilHub di WhatsApp
                </a>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-8 py-5">
              <Button type="button" variant="secondary" onClick={() => setShowSuccessPopup(false)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}


      <form className="grid gap-3 md:grid-cols-2" onSubmit={submit}>
        {/* honeypot */}
        <input type="text" name="hp" value="" onChange={() => { }} className="hidden" aria-hidden="true" />

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">
            Nama <span className="text-red-500">*</span>
          </label>
          <Input required value={form.name} onChange={update("name")} />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">
            Email <span className="text-red-500">*</span>
          </label>
          <Input required type="email" value={form.email} onChange={update("email")} />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">
            Nomor WhatsApp / Telepon <span className="text-red-500">*</span>
          </label>
          <Input required value={form.whatsapp} onChange={updatePhoneCombined} inputMode="numeric" placeholder="Contoh: 0812xxxxxxx" />
          <p className="text-[11px] text-slate-500">Satu nomor ini akan digunakan untuk telepon &amp; WhatsApp.</p>
        </div>

        <div className="space-y-2 relative">
          <label className="text-sm font-medium text-slate-700">
            Kota <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Input
              required
              value={form.city} // We use the input value direct for search/display
              onChange={(e) => {
                setForm({ ...form, city: e.target.value });
                setShowCityDropdown(true);
              }}
              onFocus={() => setShowCityDropdown(true)}
              onBlur={() => setTimeout(() => setShowCityDropdown(false), 200)} // Delay to allow click
              placeholder="Ketik atau pilih kota..."
              autoComplete="off"
            />
            {showCityDropdown && (
              <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                {CITIES.filter(c =>
                  c.toLowerCase().includes(form.city.toLowerCase())
                ).map((city) => (
                  <button
                    key={city}
                    type="button"
                    className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 text-slate-700"
                    onClick={() => {
                      setForm({ ...form, city: city });
                      setShowCityDropdown(false);
                    }}
                  >
                    {city}
                  </button>
                ))}
                {CITIES.filter(c => c.toLowerCase().includes(form.city.toLowerCase())).length === 0 && (
                  <div className="px-4 py-2 text-sm text-slate-500">Kota tidak ditemukan</div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">
            Paket <span className="text-red-500">*</span>
          </label>
          <select className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" value={form.plan} onChange={update("plan")}>
            {planOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Dealer (opsional)</label>
          <Input value={form.dealership} onChange={update("dealership")} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-medium text-slate-700">Bio (opsional)</label>
          <Textarea rows={3} value={form.bio} onChange={update("bio")} placeholder="Ceritakan layanan Anda" maxLength={200} />
          <p className="text-xs text-slate-500 text-right">
            {form.bio.length}/200 karakter
          </p>
        </div>

        {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}

        {status === "success" && (
          <p className="text-sm text-emerald-700 md:col-span-2">Pendaftaran berhasil. Admin akan menghubungi Anda untuk aktivasi.</p>
        )}

        {!csrfReady && (
          <p className="text-[11px] text-slate-500 md:col-span-2">
            Menyiapkan keamanan form...
          </p>
        )}

        <div className="md:col-span-2">
          <Button type="submit" disabled={status === "loading" || !csrfReady}>
            {status === "loading" ? "Mengirim..." : "Daftar sekarang"}
          </Button>
        </div>
      </form>
    </>
  );
}
