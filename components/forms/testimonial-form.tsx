"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";
import { testimonialSchema } from "../../lib/validation";
import ImageUpload from "./image-upload";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";
import { invalidateDashboardCache } from "../dashboard/data-cache";

type TestimonialDto = {
  id: number;
  salesId: number;
  customerName: string;
  message: string;
  rating: number;
  photoUrl: string | null;
  createdAt: Date | string;
};

type Props = {
  testimonial?: TestimonialDto;
  submitUrl: string;
  method?: "POST" | "PATCH";
};

export default function TestimonialForm({ testimonial, submitUrl, method = "POST" }: Props) {
  const router = useRouter();
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();
  const [form, setForm] = useState({
    customerName: testimonial?.customerName || "",
    message: testimonial?.message || "",
    rating: testimonial?.rating?.toString() || "5",
    photoUrl: testimonial?.photoUrl || ""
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
    const parsed = testimonialSchema.safeParse({
      ...form,
      rating: Number(form.rating),
      photoUrl: form.photoUrl || null
    });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const first =
        fieldErrors.customerName?.[0] ||
        fieldErrors.message?.[0] ||
        fieldErrors.rating?.[0] ||
        fieldErrors.photoUrl?.[0] ||
        parsed.error.issues?.[0]?.message ||
        "Periksa data testimoni.";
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
        throw new Error(msg || (typeof data === "string" ? data : "") || "Gagal menyimpan testimoni");
      }
      toast.success("Berhasil disimpan");
      router.push("/dashboard/testimonials");
      invalidateDashboardCache(["dash:testimonials:list", "dash:testimonial:", "dash:stats"]);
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
        <label className="text-sm font-medium text-slate-700">Nama pelanggan</label>
        <Input
          value={form.customerName}
          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Pesan</label>
        <Textarea
          rows={3}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          required
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Rating</label>
          <Input
            type="number"
            min={1}
            max={5}
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: e.target.value })}
            required
          />
        </div>

        <ImageUpload
          label="Foto pelanggan (opsional)"
          name="testimonial-photo"
          value={form.photoUrl}
          folderType="testimonial"
          onChange={(url) => setForm({ ...form, photoUrl: url })}
          helpText="Opsional: unggah foto serah terima."
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={loading}>
        {loading ? "Menyimpan..." : "Simpan"}
      </Button>
    </form>
  );
}
