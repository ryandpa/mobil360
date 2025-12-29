"use client";

import { useState } from "react";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";
import { profileSchema, salesSlugSchema } from "../../lib/validation";
import { z } from "zod";
import ImageUpload from "./image-upload";
import { useCsrfToken } from "../lib/use-csrf-token";
import { invalidateDashboardCache } from "../dashboard/data-cache";

const salesCreateSchema = profileSchema.extend({
  email: z.string().email(),
  slug: salesSlugSchema,
  dealership: z.string().optional().nullable()
});

export default function SalesForm() {
  const { csrfToken, refresh } = useCsrfToken();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    whatsapp: "",
    email: "",
    city: "",
    dealership: "",
    photoUrl: "",
    bio: "",
    slug: ""
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = salesCreateSchema.safeParse({
      ...form,
      dealership: form.dealership || null,
      photoUrl: form.photoUrl || null,
      bio: form.bio || null
    });
    if (!parsed.success) {
      setError("Data tidak valid. Lengkapi kolom wajib.");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const token = csrfToken || (await refresh());
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ ...parsed.data, csrfToken: token })
      });
      const text = await res.text();
      const json = text ? (JSON.parse(text) as { inviteUrl?: string; expiresAt?: string; error?: string }) : null;
      if (!res.ok) throw new Error(json?.error || text || res.statusText || "Gagal membuat sales baru");
      setCreatedEmail(parsed.data.email);
      setInviteUrl(json?.inviteUrl ?? null);
      setExpiresAt(json?.expiresAt || null);
      setStatus("success");
      invalidateDashboardCache(["dash:sales:list", "dash:sales:unpaid"]);
      setForm({
        name: "",
        phone: "",
        whatsapp: "",
        email: "",
        city: "",
        dealership: "",
        photoUrl: "",
        bio: "",
        slug: ""
      });
      // Admin dapat menyalin tautan set password lalu refresh tabel jika perlu.
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      setStatus("error");
    }
  };

  const updateField = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <form className="grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Nama</label>
        <Input value={form.name} onChange={updateField("name")} required />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Kota</label>
        <Input value={form.city} onChange={updateField("city")} required />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Telepon</label>
        <Input value={form.phone} onChange={updateField("phone")} required />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">WhatsApp</label>
        <Input value={form.whatsapp} onChange={updateField("whatsapp")} required />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Email (wajib, untuk login)</label>
        <Input type="email" value={form.email} onChange={updateField("email")} required />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Dealer (opsional)</label>
        <Input value={form.dealership} onChange={updateField("dealership")} />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Slug (untuk profil & subdomain)</label>
        <Input value={form.slug} onChange={updateField("slug")} required placeholder="misal: dicky" />
      </div>
      <ImageUpload
        label="Foto Profil (opsional)"
        name="sales-photo-new"
        value={form.photoUrl}
        folderType="sales"
        onChange={(url) => setForm({ ...form, photoUrl: url })}
        helpText="Unggah foto profil sales baru."
      />
      <div className="space-y-2 md:col-span-2">
        <label className="text-sm font-medium text-slate-700">Bio</label>
        <Textarea rows={3} value={form.bio} onChange={updateField("bio")} placeholder="Deskripsi singkat" />
      </div>
      {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
      {status === "success" && (
        <div className="md:col-span-2 space-y-1 text-sm text-emerald-700">
          <p>Sales baru berhasil dibuat.</p>
          {inviteUrl && (
            <div className="space-y-1">
              <p className="font-medium">Email login: {createdEmail ?? "email tidak terbaca"}</p>
              <p className="font-medium">
                Tautan set password:{" "}
                <a className="font-semibold underline" href={inviteUrl} target="_blank" rel="noreferrer">
                  {inviteUrl}
                </a>
              </p>
              {expiresAt && <p className="text-xs text-slate-600">Berlaku sampai: {new Date(expiresAt).toLocaleString("id-ID")}</p>}
            </div>
          )}
          <p className="text-slate-600">Tabel akan terbarui setelah Anda refresh halaman.</p>
        </div>
      )}
      <div className="md:col-span-2">
        <Button type="submit" disabled={status === "loading"}>
          {status === "loading" ? "Menyimpan..." : "Simpan Sales"}
        </Button>
      </div>
    </form>
  );
}
