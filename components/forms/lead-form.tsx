"use client";

import { FormEvent, useEffect, useState } from "react";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";
import { leadSchema } from "../../lib/validation";

const CITIES = [
  "Jakarta Selatan", "Jakarta Pusat", "Jakarta Barat", "Jakarta Utara", "Jakarta Timur",
  "Tangerang Selatan", "Tangerang", "Bekasi", "Depok", "Bogor",
  "Bandung", "Surabaya", "Semarang", "Yogyakarta", "Malang", "Bali / Denpasar",
  "Medan", "Palembang", "Makassar", "Pekanbaru", "Lampung",
  "Samarinda", "Balikpapan", "Banjarmasin", "Pontianak", "Manado",
  "Kota Lainnya"
];

export default function LeadForm({
  salesId,
  source,
  prefill,
  prefillNonce,
  onSuccess
}: {
  salesId: number;
  source: string;
  prefill?: { carInterest?: string; message?: string } | null;
  prefillNonce?: number;
  onSuccess?: () => void;
}) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "",
    carInterest: "",
    message: ""
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [csrfToken, setCsrfToken] = useState<string>("");
  const [showCityDropdown, setShowCityDropdown] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // CSRF belum siap → jangan kirim dulu
    if (!csrfToken) {
      setError("Form sedang menyiapkan keamanan. Coba lagi dalam 1–2 detik.");
      return;
    }

    const payload = {
      ...form,
      salesId,
      source,
      hp: "",
      csrfToken,
      email: form.email || null,
      city: form.city || null,
      carInterest: form.carInterest || null,
      message: form.message || null
    };

    // Hanya untuk validasi di client, tapi yang dikirim tetap payload (supaya csrfToken ikut)
    const parsed = leadSchema.safeParse(payload);
    if (!parsed.success) {
      setError("Periksa kembali data yang diisi.");
      return;
    }

    setStatus("loading");
    setError(null);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // PENTING: kirim payload, BUKAN parsed.data (supaya csrfToken & hp tidak hilang)
        body: JSON.stringify(payload)
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json?.error || "Gagal mengirim pesan");
      }

      setStatus("success");
      setForm({
        name: "",
        phone: "",
        email: "",
        city: "",
        carInterest: "",
        message: ""
      });
      if (onSuccess) window.setTimeout(onSuccess, 600);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      setStatus("error");
    }
  };

  // Fetch CSRF token on mount
  useEffect(() => {
    const loadCsrf = async () => {
      try {
        const res = await fetch("/api/csrf", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json().catch(() => ({}));
        if (json?.token) setCsrfToken(json.token);
      } catch {
        // ignore
      }
    };
    loadCsrf();
  }, []);

  useEffect(() => {
    if (!prefill || !prefillNonce) return;
    setForm((prev) => ({
      ...prev,
      carInterest: typeof prefill.carInterest === "string" ? prefill.carInterest : prev.carInterest,
      message: typeof prefill.message === "string" ? prefill.message : prev.message
    }));
  }, [prefillNonce, prefill]);

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      {/* honeypot */}
      <input
        type="text"
        name="hp"
        value=""
        onChange={() => { }}
        className="hidden"
        aria-hidden="true"
      />
      <input type="hidden" name="csrfToken" value={csrfToken} />

      <Input
        placeholder="Nama lengkap *"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        required
      />
      <Input
        placeholder="Nomor telepon *"
        value={form.phone}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, "");
          setForm({ ...form, phone: val });
        }}
        inputMode="numeric"
        required
      />
      <Input
        placeholder="Email (opsional)"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        type="email"
      />

      <div className="relative">
        <Input
          placeholder="Kota (opsional)"
          value={form.city}
          onChange={(e) => {
            setForm({ ...form, city: e.target.value });
            setShowCityDropdown(true);
          }}
          onFocus={() => setShowCityDropdown(true)}
          onBlur={() => setTimeout(() => setShowCityDropdown(false), 200)}
          autoComplete="off"
        />
        {showCityDropdown && (
          <div className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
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
      <Input
        placeholder="Minat mobil *"
        value={form.carInterest}
        onChange={(e) => setForm({ ...form, carInterest: e.target.value })}
        required
      />
      <Textarea
        placeholder="Pesan singkat"
        rows={3}
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
      />

      {error && <p className="text-sm text-red-600">{error}</p>}
      {status === "success" && (
        <p className="text-sm text-emerald-600">
          Terima kasih! Kami akan menghubungi Anda.
        </p>
      )}

      {!csrfToken && (
        <p className="text-[11px] text-slate-500">
          Menyiapkan keamanan form...
        </p>
      )}

      <Button type="submit" className="w-full" disabled={status === "loading" || !csrfToken}>
        {status === "loading" ? "Mengirim..." : "Kirim"}
      </Button>
    </form>
  );
}
