
import { useCallback, useEffect, useState } from "react";
import Button from "../ui/button";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";
import ImageCropper from "../ui/image-cropper";
import { Area } from "react-easy-crop";
import { getCroppedImg } from "../../lib/canvas-utils";

type CarImageItem = { id?: number; url: string; order: number };

type QueueItem = {
  id: string;
  file: File;
  previewUrl: string;
  croppedFile?: File;
};

type Props = {
  initialImages?: CarImageItem[];
  maxImages: number;
  onChange: (images: CarImageItem[]) => void;
  onPendingChange?: (count: number) => void;
};

export default function CarImagesUpload({ initialImages = [], maxImages, onChange, onPendingChange }: Props) {
  const [images, setImages] = useState<CarImageItem[]>([...initialImages].sort((a, b) => a.order - b.order));
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [cropTarget, setCropTarget] = useState<QueueItem | null>(null);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();

  useEffect(() => {
    if (initialImages && initialImages.length > 0) {
      setImages([...initialImages].sort((a, b) => a.order - b.order));
    }
  }, [initialImages]);

  // Notify parent about pending queue size
  useEffect(() => {
    onPendingChange?.(queue.length);
  }, [queue.length, onPendingChange]);

  const updateImages = (next: CarImageItem[]) => {
    setImages(next);
    onChange(next);
  };

  const currentCount = images.length + queue.length;

  const handleFiles = (files: File[]) => {
    if (files.length === 0) return;
    setError(null);

    if (currentCount + files.length > maxImages) {
      setError(`Maksimal total ${maxImages} foto.`);
      return;
    }

    const newItems: QueueItem[] = [];
    const now = performance.now();
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith("image/")) continue;
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`File ${file.name} terlalu besar (>10MB)`);
        continue;
      }
      newItems.push({
        id: `q-${now}-${i}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file)
      });
    }
    setQueue((prev) => [...prev, ...newItems]);
  };

  const handleCropSave = async (area: Area) => {
    if (!cropTarget) return;
    try {
      const croppedBlob = await getCroppedImg(cropTarget.previewUrl, area);
      const croppedFile = new File([croppedBlob], cropTarget.file.name, {
        type: "image/jpeg",
        lastModified: Date.now()
      });

      // Update preview URL for the new cropped file
      const oldUrl = cropTarget.previewUrl;
      const newPreviewUrl = URL.createObjectURL(croppedBlob);

      setQueue((prev) =>
        prev.map((item) =>
          item.id === cropTarget.id ? { ...item, file: croppedFile, previewUrl: newPreviewUrl, croppedFile: croppedFile } : item
        )
      );

      // Cleanup old preview URL if needed (browser handles it mostly, but good practice)
      // URL.revokeObjectURL(oldUrl); 

      setCropTarget(null);
    } catch (e) {
      console.error(e);
      toast.error("Gagal melakukan crop");
    }
  };

  const uploadQueue = async () => {
    if (queue.length === 0) return;
    setUploading(true);
    setError(null);

    let token = csrfToken;
    try {
      token = token || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
    } catch (err: any) {
      setError(err.message);
      setUploading(false);
      return;
    }

    let nextImages = [...images];
    const failedIds: string[] = [];

    for (const item of queue) {
      try {
        const form = new FormData();
        form.append("file", item.file);
        form.append("imageType", "car");
        form.append("csrfToken", token);
        const res = await fetch("/api/upload-image", { method: "POST", headers: { "x-csrf-token": token }, body: form });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Gagal upload");

        nextImages.push({ url: json.url, order: nextImages.length });
      } catch (err) {
        failedIds.push(item.id);
      }
    }

    setImages(nextImages);
    onChange(nextImages);

    // Remove success items from queue
    setQueue((prev) => prev.filter((item) => failedIds.includes(item.id)));

    setUploading(false);
    if (failedIds.length > 0) {
      toast.error(`Gagal mengunggah ${failedIds.length} gambar.`);
    } else {
      toast.success("Semua foto berhasil diunggah");
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...images];
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateImages(next.map((img, i) => ({ ...img, order: i })));
  };

  const removeUploaded = (index: number) => {
    const next = images.filter((_, i) => i !== index).map((img, i) => ({ ...img, order: i }));
    updateImages(next);
  };

  const removeQueue = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-4">
      {/* Upload Button */}
      {currentCount < maxImages && (
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">Tambah Foto</p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const selected = Array.from(e.currentTarget.files ?? []);
                e.currentTarget.value = "";
                handleFiles(selected);
              }}
            />
            {"+ Pilih File"}
          </label>
        </div>
      )}

      {/* Queue Section */}
      {queue.length > 0 && (
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-slate-800">Preview ({queue.length})</p>
            <div className="relative">
              <span className="absolute -inset-1 rounded-lg bg-blue-600/50 animate-pulse"></span>
              <Button
                type="button"
                id="btn-upload-all"
                onClick={uploadQueue}
                disabled={uploading}
                className="relative ring-1 ring-blue-600 ring-offset-1"
              >
                {uploading ? "Mengunggah..." : "Upload Semua"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {queue.map((item) => (
              <div key={item.id} className="relative overflow-hidden rounded-lg border border-slate-200 bg-white group">
                <img src={item.previewUrl} alt="Preview" className="aspect-[4/3] w-full object-cover" />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center gap-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => setCropTarget(item)}
                    className="rounded-full bg-white p-2 text-slate-800 hover:bg-slate-100"
                    title="Crop / Edit"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeQueue(item.id)}
                    className="rounded-full bg-red-500 p-2 text-white hover:bg-red-600"
                    title="Hapus"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">Klik icon pensil untuk crop gambar agar pas 16:9.</p>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {/* Uploaded List */}
      <div>
        <p className="text-sm font-medium text-slate-700 mb-2">Galeri ({images.length} / {maxImages})</p>
        {images.length === 0 ? (
          <p className="text-xs text-slate-500 italic">Belum ada foto tersimpan.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((img, idx) => (
              <div key={`${img.id ?? img.url}-${idx}`} className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
                <img src={img.url} alt={`Foto ${idx + 1}`} className="aspect-[4/3] w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/40 px-2 py-1 text-xs text-white">
                  <span>#{idx + 1}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(idx, -1)} className="px-1 hover:text-amber-200">↑</button>
                    <button type="button" onClick={() => move(idx, 1)} className="px-1 hover:text-amber-200">↓</button>
                    <button type="button" onClick={() => removeUploaded(idx)} className="px-1 hover:text-red-200">✕</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {cropTarget && (
        <ImageCropper
          imageSrc={cropTarget.previewUrl}
          onCancel={() => setCropTarget(null)}
          onCropComplete={handleCropSave}
          aspect={16 / 9}
        />
      )}
    </div>
  );
}

