"use client";

import { useState } from "react";
import Button from "../ui/button";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";

type CarImageItem = { id?: number; url: string; order: number };

type Props = {
  initialImages?: CarImageItem[];
  maxImages: number;
  onChange: (images: CarImageItem[]) => void;
};

export default function CarImagesUpload({ initialImages = [], maxImages, onChange }: Props) {
  const [images, setImages] = useState<CarImageItem[]>([...initialImages].sort((a, b) => a.order - b.order));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();

  const updateImages = (next: CarImageItem[]) => {
    setImages(next);
    onChange(next);
  };

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    if (images.length >= maxImages) {
      setError(`Sudah mencapai batas ${maxImages} foto untuk paket Anda.`);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Hanya gambar yang diperbolehkan.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Maksimal ukuran file 10MB.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const form = new FormData();
      form.append("file", file);
      form.append("imageType", "car");
      form.append("csrfToken", token);
      const res = await fetch("/api/upload-image", { method: "POST", headers: { "x-csrf-token": token }, body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengunggah gambar");
      const next = [
        ...images,
        { url: json.url, order: images.length }
      ];
      updateImages(next);
      toast.success("Foto berhasil diunggah");
    } catch (err: any) {
      setError(err.message || "Gagal mengunggah gambar");
      toast.error(err.message || "Gagal mengunggah gambar");
    } finally {
      setUploading(false);
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...images];
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateImages(next.map((img, i) => ({ ...img, order: i })));
  };

  const remove = (index: number) => {
    const next = images.filter((_, i) => i !== index).map((img, i) => ({ ...img, order: i }));
    updateImages(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-700">Galeri Foto (maks {maxImages})</p>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">
          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          {uploading ? "Mengunggah..." : "Tambah Foto"}
        </label>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {images.length === 0 ? (
        <p className="text-xs text-slate-500">Belum ada foto tambahan.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img, idx) => (
            <div key={`${img.id ?? img.url}-${idx}`} className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={`Foto ${idx + 1}`} className="h-32 w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/40 px-2 py-1 text-xs text-white">
                <span>#{idx + 1}</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(idx, -1)} className="px-1 hover:text-amber-200">↑</button>
                  <button type="button" onClick={() => move(idx, 1)} className="px-1 hover:text-amber-200">↓</button>
                  <button type="button" onClick={() => remove(idx)} className="px-1 hover:text-red-200">✕</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
