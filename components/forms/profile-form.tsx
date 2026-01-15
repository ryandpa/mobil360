"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";
import { profileSchema } from "../../lib/validation";
import ImageUpload from "./image-upload";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";
import { invalidateDashboardCache } from "../dashboard/data-cache";

// Type lokal yang match dengan model Sales di schema.prisma
type Sales = {
  id: number;
  name: string;
  phone: string;
  whatsapp: string;
  email: string | null;
  city: string;
  dealership: string | null;
  photoUrl: string | null;
  telegramChatId: string | null;
  bio: string | null;
};

const CITIES = [
  "Jakarta Selatan", "Jakarta Pusat", "Jakarta Barat", "Jakarta Utara", "Jakarta Timur",
  "Tangerang Selatan", "Tangerang", "Bekasi", "Depok", "Bogor",
  "Bandung", "Surabaya", "Semarang", "Yogyakarta", "Malang", "Bali / Denpasar",
  "Medan", "Palembang", "Makassar", "Pekanbaru", "Lampung",
  "Samarinda", "Balikpapan", "Banjarmasin", "Pontianak", "Manado",
  "Kota Lainnya"
];

export default function ProfileForm({ sales }: { sales: Sales }) {
  const router = useRouter();
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();
  const [form, setForm] = useState({
    name: sales.name,
    phone: sales.phone,
    whatsapp: sales.whatsapp,
    email: sales.email || "",
    city: sales.city,
    dealership: sales.dealership || "",
    photoUrl: sales.photoUrl || "",
    bio: sales.bio || "",
    telegramChatId: sales.telegramChatId || ""
  });
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = profileSchema.safeParse({
      ...form,
      dealership: form.dealership || null,
      photoUrl: form.photoUrl || null,
      bio: form.bio || null,
      telegramChatId: form.telegramChatId || null
    });
    if (!parsed.success) {
      setError("Periksa data profil.");
      return;
    }
    setLoading(true);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const res = await fetch(`/api/sales/${sales.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({
          ...parsed.data,
          email: undefined, // email tidak boleh diubah oleh sales
          csrfToken: token
        })
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "Gagal memperbarui profil");
      }
      toast.success("Berhasil disimpan");
      invalidateDashboardCache(["dash:sales:", "dash:stats"]);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      toast.error(err.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Nama</label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div className="space-y-2 relative">
          <label className="text-sm font-medium text-slate-700">Kota</label>
          <div className="relative">
            <Input
              value={form.city}
              onChange={(e) => {
                setForm({ ...form, city: e.target.value });
                setShowCityDropdown(true);
              }}
              onFocus={() => setShowCityDropdown(true)}
              onBlur={() => setTimeout(() => setShowCityDropdown(false), 200)}
              required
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
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Telepon</label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">WhatsApp</label>
          <Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} required />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Telegram Chat ID (Notifikasi)</label>
          <div className="flex gap-2">
            <Input
              value={form.telegramChatId || ""}
              const handleCheckTelegram= () => {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            if (isMobile) {
              // Mobile: Buka langsung via Link Universal (App / Store)
              window.open('https://t.me/userinfobot', '_blank');
    } else {
              // Desktop: Paksa buka versi Web (ala WhatsApp Web)
              window.open('https://web.telegram.org/k/#@userinfobot', '_blank');
    }
  };

            return (
            <form className="space-y-4" onSubmit={handleSubmit}>
              {/* ... (Previous fields preserved in structure, focusing on the Telegram section below) ... */}

              {/* We are replacing the component, but wait, replace_file_content replaces a block. 
          I need to be careful not to wipe out the whole form if I only target the button. 
          Let's target specifically the Telegram Input Section or the Button onClick.
      */}

              {/* RETRYING WITH SAFER TARGETING */}

          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Dealer (opsional)</label>
            <Input value={form.dealership} onChange={(e) => setForm({ ...form, dealership: e.target.value })} />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Email (diatur oleh admin)</label>
            <Input value={form.email} type="email" disabled readOnly />
            <p className="text-xs text-slate-500">
              Hubungi admin jika perlu mengubah email. Sales hanya bisa mengganti password lewat admin.
            </p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <ImageUpload
            label="Foto Profil"
            name="sales-photo"
            value={form.photoUrl}
            folderType="sales"
            onChange={(url) => setForm({ ...form, photoUrl: url })}
            helpText="Unggah foto profil sales (otomatis di-kompres)."
          />
          <div className="space-y-2 md:col-span-1 col-span-1">
            <label className="text-sm font-medium text-slate-700">Bio</label>
            <Textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Ceritakan pengalaman dan layanan Anda."
            />
            <p className="text-xs text-right mt-1">
              {form.bio.length > 200 ? (
                <span className="text-red-600 font-medium">
                  Kelebihan {form.bio.length - 200} karakter (maksimal 200)
                </span>
              ) : (
                <span className="text-slate-500">{form.bio.length}/200 karakter</span>
              )}
            </p>
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading || form.bio.length > 200}>
          {loading ? "Menyimpan..." : "Simpan Profil"}
        </Button>
    </form>
  );
}
