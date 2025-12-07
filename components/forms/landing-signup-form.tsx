"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";

type PlanKey = "growth" | "business" | "enterprise";

const planOptions = [
  { id: "growth", label: "Growth" },
  { id: "business", label: "Business" },
  { id: "enterprise", label: "Enterprise" }
] as const;

export default function LandingSignupForm() {
  const searchParams = useSearchParams();

  const getPlanFromUrl = (): PlanKey => {
    const p = searchParams.get("plan");
    if (p === "growth" || p === "business" || p === "enterprise") return p;
    return "growth"; // default kalau user belum pilih apa-apa
  };

  const [form, setForm] = useState({
    name: "",
    phone: "",
    whatsapp: "",
    email: "",
    city: "",
    dealership: "",
    plan: getPlanFromUrl(),
    bio: "",
    csrfToken: ""
  });

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const csrfReady = !!form.csrfToken;

  // Ambil token CSRF dari /api/csrf
  const loadCsrf = async () => {
    try {
      const res = await fetch("/api/csrf");
      const json = await res.json();
      if (json?.token) {
        setForm((prev) => ({ ...prev, csrfToken: json.token }));
      }
    } catch {
      // bisa diabaikan, nanti submit diblok kalau belum ready
    }
  };

  useEffect(() => {
    loadCsrf();
  }, []);

  // sinkronkan paket dengan ?plan= di URL
  useEffect(() => {
    const planFromUrl = getPlanFromUrl();
    setForm((prev) => ({ ...prev, plan: planFromUrl }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const update =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm({ ...form, [key]: e.target.value });

  // Telepon & WhatsApp digabung jadi 1 field
  const updatePhoneCombined = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setForm((prev) => ({
      ...prev,
      phone: value,
      whatsapp: value
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // kalau token belum siap, jangan kirim dulu
    if (!form.csrfToken) {
      await loadCsrf();
      setError("Form sedang menyiapkan token keamanan. Silakan coba lagi sebentar.");
      return;
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/sales-signups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": form.csrfToken // kirim juga di header, lebih aman
        },
        body: JSON.stringify({ ...form, hp: "" })
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Gagal mendaftar");

      setStatus("success");
      setForm((prev) => ({
        name: "",
        phone: "",
        whatsapp: "",
        email: "",
        city: "",
        dealership: "",
        plan: getPlanFromUrl(), // tetap respect plan dari URL (misal enterprise)
        bio: "",
        csrfToken: prev.csrfToken // tetap pakai token yang sudah ada
      }));
    } catch (err: any) {
      setStatus("error");
      setError(err.message || "Terjadi kesalahan");
    }
  };

  return (
    <form className="grid gap-3 md:grid-cols-2" onSubmit={submit}>
      {/* honeypot */}
      <input type="text" name="hp" value="" onChange={() => {}} className="hidden" aria-hidden="true" />
      <input type="hidden" name="csrfToken" value={form.csrfToken} />

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Nama</label>
        <Input required value={form.name} onChange={update("name")} />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Email</label>
        <Input required type="email" value={form.email} onChange={update("email")} />
      </div>

      {/* Nomor gabungan: WA + Telepon */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Nomor WhatsApp / Telepon</label>
        <Input
          required
          value={form.whatsapp}
          onChange={updatePhoneCombined}
          placeholder="Contoh: 0812xxxxxxx"
        />
        <p className="text-[11px] text-slate-500">
          Satu nomor ini akan digunakan untuk telepon &amp; WhatsApp.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Kota</label>
        <Input required value={form.city} onChange={update("city")} />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Paket</label>
        <select
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={form.plan}
          onChange={update("plan")}
        >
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
        <Textarea
          rows={3}
          value={form.bio}
          onChange={update("bio")}
          placeholder="Ceritakan layanan Anda"
        />
      </div>

      {error && (
        <p className="text-sm text-red-600 md:col-span-2">
          {error}
        </p>
      )}

      {status === "success" && (
        <p className="text-sm text-emerald-700 md:col-span-2">
          Pendaftaran berhasil. Admin akan menghubungi Anda untuk aktivasi.
        </p>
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
  );
}
