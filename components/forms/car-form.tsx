"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Input from "../ui/input";
import Textarea from "../ui/textarea";
import Button from "../ui/button";
import Select from "../ui/select";
import { carSchema } from "../../lib/validation";
import { transmissionOptions } from "../../lib/constants";
import CarImagesUpload from "./car-images-upload";
import { getMaxCarImagesForPlan } from "../../lib/planImages";
import { useCsrfToken } from "../lib/use-csrf-token";

type CarImageItem = {
  id?: number;
  url: string;
  order: number;
};

type CarWithImages = {
  id: number;
  name: string;
  brand: string;
  model: string;
  year: number;
  priceOtr: number;
  transmission: string;
  color: string | null;
  description: string | null;
  imageUrl: string | null;
  isAvailable: boolean;
  images?: CarImageItem[];
};

type Props = {
  car?: CarWithImages;
  submitUrl: string;
  method?: "POST" | "PATCH";
  plan?: string;
};

function digitsOnly(value: string) {
  return value.replace(/[^\d]/g, "");
}

function formatIdThousands(value: string) {
  const digits = digitsOnly(value);
  if (!digits) return "";
  return new Intl.NumberFormat("id-ID").format(Number(digits));
}

export default function CarForm({ car, submitUrl, method = "POST", plan }: Props) {
  const router = useRouter();
  const { csrfToken, refresh } = useCsrfToken();

  const initialImages: CarImageItem[] =
    car?.images && car.images.length > 0
      ? car.images.map((img: CarImageItem) => ({
          id: img.id,
          url: img.url,
          order: img.order
        }))
      : car?.imageUrl
      ? [{ id: undefined, url: car.imageUrl, order: 0 }]
      : [];

  const [form, setForm] = useState<{
    name: string;
    brand: string;
    model: string;
    year: string;
    priceOtr: string;
    transmission: string;
    color: string;
    description: string;
    imageUrl: string;
    isAvailable: boolean;
    images: CarImageItem[];
  }>({
    name: car?.name || "",
    brand: car?.brand || "",
    model: car?.model || "",
    year: car?.year?.toString() || "",
    priceOtr: car?.priceOtr ? formatIdThousands(String(car.priceOtr)) : "",
    transmission: car?.transmission || "Automatic",
    color: car?.color || "",
    description: car?.description || "",
    imageUrl: initialImages[0]?.url || car?.imageUrl || "",
    isAvailable: car?.isAvailable ?? true,
    images: initialImages
  });

  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const maxImages = getMaxCarImagesForPlan(plan as string | null | undefined);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const rawPriceOtr = digitsOnly(form.priceOtr);
    const parsed = carSchema.safeParse({
      ...form,
      year: Number(form.year),
      priceOtr: Number(rawPriceOtr),
      isAvailable: Boolean(form.isAvailable),
      color: form.color || null,
      description: form.description || null,
      imageUrl: form.imageUrl || null
    });
    if (!parsed.success) {
      setError("Periksa kembali data mobil.");
      return;
    }
    setStatus("loading");
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const res = await fetch(submitUrl, {
        method,
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ ...parsed.data, images: form.images, csrfToken: token })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const serverError =
          typeof json?.error === "string"
            ? json.error
            : typeof json?.error?.message === "string"
            ? json.error.message
            : null;
        throw new Error(serverError || "Gagal menyimpan data");
      }
      router.push("/dashboard/cars");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      setStatus("error");
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Nama</label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Brand</label>
          <Input
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
            required
          />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Model</label>
          <Input
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Tahun</label>
          <Input
            type="number"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: e.target.value })}
            required
            min={1990}
          />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Harga OTR (cash)</label>
          <Input
            type="text"
            inputMode="numeric"
            value={form.priceOtr}
            onChange={(e) => setForm({ ...form, priceOtr: formatIdThousands(e.target.value) })}
            required
            placeholder="150.000.000"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Transmisi</label>
          <Select
            value={form.transmission}
            onChange={(e) => setForm({ ...form, transmission: e.target.value })}
          >
            {transmissionOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Warna (opsional)</label>
          <Input
            value={form.color}
            onChange={(e) => setForm({ ...form, color: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Deskripsi</label>
        <Textarea
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Fitur, kondisi, atau catatan penting"
        />
      </div>
      <CarImagesUpload
        initialImages={form.images}
        maxImages={maxImages}
        onChange={(imgs: CarImageItem[]) =>
          setForm({
            ...form,
            images: imgs,
            imageUrl: imgs[0]?.url || ""
          })
        }
      />
      <div className="flex items-center gap-2">
        <input
          id="isAvailable"
          type="checkbox"
          checked={form.isAvailable}
          onChange={(e) =>
            setForm({ ...form, isAvailable: e.target.checked })
          }
          className="h-4 w-4 rounded border-slate-300 text-[var(--m360-primary)] focus:ring-[color:var(--m360-primary)]"
        />
        <label htmlFor="isAvailable" className="text-sm text-slate-700">
          Unit tersedia
        </label>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Menyimpan..." : "Simpan"}
      </Button>
    </form>
  );
}
