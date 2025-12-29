"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";
import { promoSchema } from "../../lib/validation";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";
import { invalidateDashboardCache } from "../dashboard/data-cache";

type PromoDto = {
  id: number;
  salesId: number;
  title: string;
  description: string;
  validUntil: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type Props = {
  promo?: PromoDto;
  submitUrl: string;
  method?: "POST" | "PATCH";
};

export default function PromoForm({ promo, submitUrl, method = "POST" }: Props) {
  const router = useRouter();
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();
  const [form, setForm] = useState({
    title: promo?.title || "",
    description: promo?.description || "",
    validUntil: promo?.validUntil ? new Date(promo.validUntil).toISOString().slice(0, 10) : ""
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function safeJson(res: Response) {
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = promoSchema.safeParse({
      ...form,
      validUntil: form.validUntil || null
    });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const first =
        fieldErrors.title?.[0] ||
        fieldErrors.description?.[0] ||
        fieldErrors.validUntil?.[0] ||
        parsed.error.issues?.[0]?.message ||
        "Periksa kembali data promo.";
      setError(first);
      return;
    }
    setLoading(true);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const res = await fetch(submitUrl, {
        method,
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ ...parsed.data, csrfToken: token })
      });
      const data = await safeJson(res);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data ? (data as any).error : null;
        throw new Error(msg || (typeof data === "string" ? data : "") || "Gagal menyimpan promo");
      }
      toast.success("Berhasil disimpan");
      router.push("/dashboard/promos");
      invalidateDashboardCache(["dash:promos:list", "dash:promo:", "dash:stats"]);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      toast.error(err.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Judul</label>
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Deskripsi</label>
        <Textarea
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Berlaku sampai (opsional)</label>
        <Input
          type="date"
          value={form.validUntil}
          onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={loading}>
        {loading ? "Menyimpan..." : "Simpan"}
      </Button>
    </form>
  );
}
