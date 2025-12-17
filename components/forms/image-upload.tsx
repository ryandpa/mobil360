"use client";

import { useState } from "react";
import Button from "../ui/button";
import { useCsrfToken } from "../lib/use-csrf-token";

type Props = {
  label: string;
  name: string;
  value?: string | null;
  onChange: (url: string) => void;
  folderType: "sales" | "car" | "promo" | "testimonial";
  helpText?: string;
  required?: boolean;
};

export default function ImageUpload({ label, name, value, onChange, folderType, helpText, required }: Props) {
  const { csrfToken, refresh } = useCsrfToken();
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > 10 * 1024 * 1024) {
      setError("Maksimal ukuran file 10MB");
      return;
    }

    setUploading(true);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const form = new FormData();
      form.append("file", file);
      form.append("imageType", folderType);
      form.append("csrfToken", token);

      const res = await fetch("/api/upload-image", {
        method: "POST",
        headers: { "x-csrf-token": token },
        body: form
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengunggah gambar");
      }
      onChange(json.url);
    } catch (err: any) {
      setError(err.message || "Gagal mengunggah gambar");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-medium text-slate-700" htmlFor={name}>
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <input
          id={name}
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="hidden"
          aria-label={label}
        />
        <Button
          type="button"
          onClick={() => document.getElementById(name)?.click()}
          disabled={uploading}
          className="px-3 py-1 text-sm"
        >
          {uploading ? "Mengunggah..." : "Pilih Gambar"}
        </Button>
      </div>
      {helpText && <p className="text-xs text-slate-500">{helpText}</p>}
      {value && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label} className="h-48 w-full object-cover" />
        </div>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
