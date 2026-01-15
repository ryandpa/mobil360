"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import Input from "../ui/input";
import Textarea from "../ui/textarea";  // Keep Textarea for other fields if needed, or remove if unused (kept for promoText)
import RichEditor from "../ui/rich-editor";
import Button from "../ui/button";
import Select from "../ui/select";
import { carSchema } from "../../lib/validation";
import { transmissionOptions } from "../../lib/constants";
import CarImagesUpload from "./car-images-upload";
import { getMaxCarImagesForPlan } from "../../lib/planImages";
import { useCsrfToken } from "../lib/use-csrf-token";
import { Powertrain, VehicleCondition } from "@prisma/client";
import { normalizePowertrain, normalizeVehicleCondition } from "../../lib/car-enums";
import { useToast } from "../ui/toast";
import { invalidateDashboardCache, useCachedJson } from "../dashboard/data-cache";
import { formatDateTimeLocalInTimeZone, parseDateTimeLocalInTimeZone } from "../../lib/timezone";
import { buildUpgradeWhatsAppUrl, getUpgradeCtaLabel } from "../../lib/upgrade-whatsapp";

type CarImageItem = {
  id?: number;
  url: string;
  order: number;
};

type SpecRow = { label: string; value: string };
type SpecSection = { title: string; items: SpecRow[] };
type EquipmentSection = { title: string; items: SpecRow[] };

type CarWithImages = {
  id: number;
  name: string;
  brand: string;
  model: string;
  year: number;
  priceOtr: number;
  promoEnabled?: boolean;
  promoLabel?: string | null;
  promoText?: string | null;
  promoPrice?: number | null;
  promoStartAt?: string | null;
  promoEndAt?: string | null;
  vehicleCondition?: VehicleCondition | null;
  powertrain?: Powertrain | null;
  mileageKm?: number | null;
  engineCapacityCc?: number | null;
  transmission?: "MANUAL" | "AUTOMATIC" | null;
  passengerCount?: number | null;
  color: string | null;
  description: string | null;
  sellerNotes?: string | null;
  specs?: unknown | null;
  equipments?: unknown | null;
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

type StatsResponse = { sales: { id: number; slug: string } | null };
type SalesResponse = { id: number; name: string; slug: string };

function digitsOnly(value: string) {
  return value.replace(/[^\d]/g, "");
}

function formatIdThousands(value: string) {
  const digits = digitsOnly(value);
  if (!digits) return "";
  return new Intl.NumberFormat("id-ID").format(Number(digits));
}

function normalizeSpecs(input: unknown): SpecSection[] {
  if (!Array.isArray(input)) return [];
  const sections: SpecSection[] = [];
  for (const section of input) {
    if (!section || typeof section !== "object") continue;
    const title = typeof (section as any).title === "string" ? (section as any).title : "";
    const itemsRaw = (section as any).items;
    const items: SpecRow[] = [];
    if (Array.isArray(itemsRaw)) {
      for (const row of itemsRaw) {
        const label = typeof row?.label === "string" ? row.label : "";
        const value = typeof row?.value === "string" ? row.value : "";
        items.push({ label, value });
      }
    }
    sections.push({ title, items });
  }
  return sections;
}

function normalizeEquipments(input: unknown): EquipmentSection[] {
  if (!Array.isArray(input)) return [];
  const sections: EquipmentSection[] = [];
  for (const section of input) {
    if (!section || typeof section !== "object") continue;
    const title = typeof (section as any).title === "string" ? (section as any).title : "";
    const itemsRaw = (section as any).items;
    const items: SpecRow[] = [];
    if (Array.isArray(itemsRaw)) {
      for (const row of itemsRaw) {
        if (typeof row === "string") {
          // Handle legacy format: string array
          if (row.trim()) items.push({ label: row.trim(), value: "Ada" });
        } else if (typeof row === "object" && row) {
          // Handle new format: object array
          const label = typeof row.label === "string" ? row.label : "";
          const value = typeof row.value === "string" ? row.value : "";
          items.push({ label, value });
        }
      }
    }
    sections.push({ title, items });
  }
  return sections;
}

function cleanSpecs(sections: SpecSection[]) {
  const cleaned = sections
    .map((s) => ({
      title: s.title.trim(),
      items: s.items
        .map((r) => ({ label: r.label.trim(), value: r.value.trim() }))
        .filter((r) => r.label && r.value)
    }))
    .filter((s) => s.title && s.items.length > 0);
  return cleaned.length ? cleaned : null;
}

function cleanEquipments(sections: EquipmentSection[]) {
  const cleaned = sections
    .map((s) => ({
      title: s.title.trim(),
      items: s.items
        .map((r) => ({ label: r.label.trim(), value: r.value.trim() }))
        .filter((r) => r.label && r.value)
    }))
    .filter((s) => s.title && s.items.length > 0);
  return cleaned.length ? cleaned : null;
}

function toDateTimeLocalValue(input: unknown): string {
  return formatDateTimeLocalInTimeZone(input);
}

const PROMO_LABEL_OPTIONS = ["PROMO", "DISKON", "HARGA SPESIAL"] as const;

export default function CarForm({ car, submitUrl, method = "POST", plan }: Props) {
  const router = useRouter();
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();
  const isSavingRef = useRef(false);
  const [pendingImageCount, setPendingImageCount] = useState(0);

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

  const initialImagesRef = useRef<CarImageItem[]>(initialImages);
  useEffect(() => {
    initialImagesRef.current = initialImages;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [car?.id]);

  const [form, setForm] = useState<{
    name: string;
    brand: string;
    model: string;
    year: string;
    priceOtr: string;
    promoEnabled: boolean;
    promoLabel: string;
    promoText: string;
    promoPrice: string;
    promoStartAt: string;
    promoEndAt: string;
    vehicleCondition: VehicleCondition;
    powertrain: Powertrain;
    mileageKm: string;
    engineCapacityCc: string;
    transmission: "MANUAL" | "AUTOMATIC";
    passengerCount: string;
    color: string;
    description: string;
    sellerNotes: string;
    specs: SpecSection[];
    equipments: EquipmentSection[];
    imageUrl: string;
    isAvailable: boolean;
    images: CarImageItem[];
  }>({
    name: car?.name || "",
    brand: car?.brand || "",
    model: car?.model || "",
    year: car?.year?.toString() || "",
    priceOtr: car?.priceOtr ? formatIdThousands(String(car.priceOtr)) : "",
    promoEnabled: Boolean(car?.promoEnabled),
    promoLabel: car?.promoLabel || "",
    promoText: car?.promoText || "",
    promoPrice: typeof car?.promoPrice === "number" ? formatIdThousands(String(car.promoPrice)) : "",
    promoStartAt: toDateTimeLocalValue(car?.promoStartAt),
    promoEndAt: toDateTimeLocalValue(car?.promoEndAt),
    vehicleCondition: car
      ? normalizeVehicleCondition(car?.vehicleCondition ?? null) ?? VehicleCondition.BEKAS
      : VehicleCondition.BARU,
    powertrain: normalizePowertrain(car?.powertrain ?? null) ?? Powertrain.BENSIN,
    mileageKm: typeof car?.mileageKm === "number" ? String(car.mileageKm) : "",
    engineCapacityCc: typeof car?.engineCapacityCc === "number" ? String(car.engineCapacityCc) : "",
    transmission: car?.transmission === "MANUAL" || car?.transmission === "AUTOMATIC" ? car.transmission : "AUTOMATIC",
    passengerCount: typeof car?.passengerCount === "number" ? String(car.passengerCount) : "",
    color: car?.color || "",
    description: car?.description || "",
    sellerNotes: car?.sellerNotes || "",
    specs: normalizeSpecs(car?.specs),
    equipments: normalizeEquipments(car?.equipments),
    imageUrl: initialImages[0]?.url || car?.imageUrl || "",
    isAvailable: car?.isAvailable ?? true,
    images: initialImages
  });

  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const maxImages = getMaxCarImagesForPlan(plan as string | null | undefined);
  const planId = plan === "business" || plan === "enterprise" ? plan : "growth";
  const canUsePromos = planId !== "growth";

  const { data: stats } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000, enabled: !canUsePromos });
  const salesId = stats?.sales?.id ?? null;
  const upgradeLabel = getUpgradeCtaLabel(planId);
  const { data: sales } = useCachedJson<SalesResponse>(
    typeof salesId === "number" && salesId > 0 ? `dash:sales:${salesId}` : "dash:sales:none",
    typeof salesId === "number" && salesId > 0 ? `/api/sales/${salesId}` : "/api/sales/0",
    { staleTimeMs: 60_000, enabled: !canUsePromos && !!upgradeLabel && typeof salesId === "number" && salesId > 0 }
  );
  const upgradeUrl = buildUpgradeWhatsAppUrl({
    effectivePlan: planId,
    salesName: sales?.name,
    salesSlug: sales?.slug ?? stats?.sales?.slug
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;

    if (pendingImageCount > 0) {
      toast.error("Harap upload semua foto sebelum menyimpan.");
      const btn = document.getElementById("btn-upload-all");
      if (btn) {
        btn.scrollIntoView({ behavior: "smooth", block: "center" });
        btn.focus();
      }
      return;
    }

    const rawPriceOtr = digitsOnly(form.priceOtr);
    const rawPromoPrice = digitsOnly(form.promoPrice);
    const priceOtrNum = Number(rawPriceOtr);
    const promoPriceNum = rawPromoPrice ? Number(rawPromoPrice) : null;
    const engineCc = form.powertrain === Powertrain.LISTRIK ? null : form.engineCapacityCc ? Number(form.engineCapacityCc) : null;

    if (form.promoEnabled && canUsePromos) {
      if (promoPriceNum && promoPriceNum > priceOtrNum) {
        setError("Harga promo harus lebih kecil atau sama dengan harga OTR.");
        return;
      }
      if (form.promoStartAt && form.promoEndAt) {
        const start = parseDateTimeLocalInTimeZone(form.promoStartAt);
        const end = parseDateTimeLocalInTimeZone(form.promoEndAt);
        if (start && end && end.getTime() <= start.getTime()) {
          setError("Tanggal berakhir promo harus setelah tanggal mulai.");
          return;
        }
      }
    }

    const parsed = carSchema.safeParse({
      ...form,
      year: Number(form.year),
      priceOtr: priceOtrNum,
      promoEnabled: canUsePromos ? Boolean(form.promoEnabled) : false,
      promoLabel: canUsePromos && form.promoEnabled ? (form.promoLabel || null) : null,
      promoText: canUsePromos && form.promoEnabled ? (form.promoText || null) : null,
      promoPrice: canUsePromos && form.promoEnabled ? promoPriceNum : null,
      promoStartAt: canUsePromos && form.promoEnabled ? (form.promoStartAt || null) : null,
      promoEndAt: canUsePromos && form.promoEnabled ? (form.promoEndAt || null) : null,
      mileageKm: form.mileageKm ? Number(form.mileageKm) : null,
      engineCapacityCc: engineCc,
      passengerCount: form.passengerCount ? Number(form.passengerCount) : null,
      transmission: form.transmission,
      sellerNotes: form.sellerNotes || null,
      specs: cleanSpecs(form.specs),
      equipments: cleanEquipments(form.equipments),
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
    isSavingRef.current = true;
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");

      const imagesChanged =
        method === "POST" ||
        (() => {
          const a = initialImagesRef.current ?? [];
          const b = form.images ?? [];
          if (a.length !== b.length) return true;
          for (let i = 0; i < a.length; i++) {
            const ai = a[i];
            const bi = b[i];
            if ((ai?.id ?? null) !== (bi?.id ?? null)) return true;
            if ((ai?.url ?? "") !== (bi?.url ?? "")) return true;
          }
          return false;
        })();

      const payload = imagesChanged ? { ...parsed.data, images: form.images } : parsed.data;
      const res = await fetch(submitUrl, {
        method,
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ ...payload, csrfToken: token })
      });
      let json;
      try {
        const text = await res.text();
        try {
          json = JSON.parse(text);
        } catch {
          // If response is not JSON (e.g. 403 Forbidden HTML/text), use the text body
          if (!res.ok) throw new Error(text || "Terjadi kesalahan (invalid response)");
        }
      } catch (e: any) {
        throw new Error(e.message || "Gagal memproses respons server");
      }

      if (!res.ok) {
        const serverError =
          typeof json?.error === "string"
            ? json.error
            : typeof json?.error?.message === "string"
              ? json.error.message
              : null;
        throw new Error(serverError || "Gagal menyimpan data");
      }
      toast.success("Berhasil disimpan");
      router.push("/dashboard/cars");
      invalidateDashboardCache(["dash:cars:list", "dash:car:", "dash:stats"]);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      setStatus("error");
      toast.error(err.message || "Terjadi kesalahan");
    } finally {
      isSavingRef.current = false;
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Nama Mobil</label>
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
            min={1900}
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
          <label className="text-sm font-medium text-slate-700">Kondisi</label>
          <Select
            value={form.vehicleCondition}
            onChange={(e) => setForm({ ...form, vehicleCondition: e.target.value as VehicleCondition })}
          >
            <option value={VehicleCondition.BARU}>Baru</option>
            <option value={VehicleCondition.BEKAS}>Bekas</option>
          </Select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Promo (Opsional)</p>
            <p className="mt-1 text-xs text-slate-600">menampilkan badge + harga promo dihalaman</p>
          </div>
          {canUsePromos ? (
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.promoEnabled}
                onChange={(e) => setForm((prev) => ({ ...prev, promoEnabled: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[var(--m360-primary)] focus:ring-[var(--m360-primary)]"
              />
              Aktifkan
            </label>
          ) : (
            <div className="flex flex-col items-end gap-1">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Business+</span>
              {upgradeUrl && upgradeLabel ? (
                <a href={upgradeUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                  {upgradeLabel}
                </a>
              ) : null}
            </div>
          )}
        </div>

        {canUsePromos && form.promoEnabled ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Jenis Promo</label>
              <Select value={form.promoLabel || ""} onChange={(e) => setForm({ ...form, promoLabel: e.target.value })}>
                <option value="">(Opsional)</option>
                {PROMO_LABEL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
              <p className="text-[11px] text-slate-500">Contoh: PROMO, DISKON, HARGA SPESIAL.</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Harga Promo (Business+)</label>
              <Input
                type="text"
                inputMode="numeric"
                value={form.promoPrice}
                onChange={(e) => setForm({ ...form, promoPrice: formatIdThousands(e.target.value) })}
                placeholder="140.000.000"
              />
              <p className="text-[11px] text-slate-500">Kosongkan jika hanya ingin badge/teks promo.</p>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Teks Promo</label>
              <Textarea
                rows={2}
                value={form.promoText}
                onChange={(e) => setForm({ ...form, promoText: e.target.value })}
                placeholder="Cicilan ringan + bonus servis gratis..."
              />
              <p className="text-[11px] text-slate-500">Maks. 2 baris singkat.</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Mulai (opsional)</label>
              <Input
                type="datetime-local"
                value={form.promoStartAt}
                onChange={(e) => setForm({ ...form, promoStartAt: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Berakhir (opsional)</label>
              <Input
                type="datetime-local"
                value={form.promoEndAt}
                onChange={(e) => setForm({ ...form, promoEndAt: e.target.value })}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Tipe Bahan Bakar</label>
          <Select
            value={form.powertrain}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                powertrain: e.target.value as Powertrain,
                engineCapacityCc: e.target.value === Powertrain.LISTRIK ? "" : prev.engineCapacityCc
              }))
            }
          >
            <option value={Powertrain.BENSIN}>Bensin</option>
            <option value={Powertrain.LISTRIK}>Listrik</option>
          </Select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Transmisi</label>
          <Select
            value={form.transmission}
            onChange={(e) => setForm({ ...form, transmission: e.target.value as "MANUAL" | "AUTOMATIC" })}
          >
            {transmissionOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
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
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Jumlah penumpang (opsional)</label>
          <Input
            type="number"
            min={1}
            max={20}
            value={form.passengerCount}
            onChange={(e) => setForm({ ...form, passengerCount: e.target.value })}
            placeholder="7"
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Odometer (KM) (opsional)</label>
          <Input
            type="number"
            min={0}
            value={form.mileageKm}
            onChange={(e) => setForm({ ...form, mileageKm: e.target.value })}
            placeholder="45000"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Kapasitas mesin (CC) (opsional)</label>
          <Input
            type="number"
            min={0}
            value={form.engineCapacityCc}
            onChange={(e) => setForm({ ...form, engineCapacityCc: e.target.value })}
            placeholder="1500"
            disabled={form.powertrain === Powertrain.LISTRIK}
          />
          {form.powertrain === Powertrain.LISTRIK ? (
            <p className="text-xs text-slate-500">Untuk mobil listrik, kolom CC tidak digunakan.</p>
          ) : null}
        </div>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Deskripsi</label>
        <div className="relative">
          <RichEditor
            value={form.description}
            onChange={(val) => setForm({ ...form, description: val })}
            placeholder="Fitur, kondisi, atau catatan penting"
            minHeight="120px"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">CATATAN (opsional)</label>
        <div className="relative">
          <RichEditor
            value={form.sellerNotes}
            onChange={(val) => setForm({ ...form, sellerNotes: val })}
            placeholder="Catatan, highlight kondisi unit, atau informasi penting."
            minHeight="140px"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">Spesifikasi (opsional)</p>
            <p className="text-xs text-slate-500">Buat section berisi pasangan label dan value.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              setForm((prev) => ({ ...prev, specs: [...prev.specs, { title: "", items: [{ label: "", value: "" }] }] }))
            }
          >
            Tambah Section
          </Button>
        </div>

        {form.specs.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada Spesifikasi.</p>
        ) : (
          <div className="space-y-3">
            {form.specs.map((sec, secIdx) => (
              <div key={secIdx} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <Input
                    value={sec.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        specs: prev.specs.map((s, i) => (i === secIdx ? { ...s, title: e.target.value } : s))
                      }))
                    }
                    placeholder="Judul section (contoh: Mesin & Performa)"
                    maxLength={255}
                  />
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (secIdx === 0) return;
                        setForm((prev) => {
                          const newSpecs = [...prev.specs];
                          [newSpecs[secIdx - 1], newSpecs[secIdx]] = [newSpecs[secIdx], newSpecs[secIdx - 1]];
                          return { ...prev, specs: newSpecs };
                        });
                      }}
                      disabled={secIdx === 0}
                      className="px-2"
                      title="Geser ke atas"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                      </svg>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (secIdx === form.specs.length - 1) return;
                        setForm((prev) => {
                          const newSpecs = [...prev.specs];
                          [newSpecs[secIdx + 1], newSpecs[secIdx]] = [newSpecs[secIdx], newSpecs[secIdx + 1]];
                          return { ...prev, specs: newSpecs };
                        });
                      }}
                      disabled={secIdx === form.specs.length - 1}
                      className="px-2"
                      title="Geser ke bawah"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, specs: prev.specs.filter((_, i) => i !== secIdx) }))
                      }
                      className="ml-2"
                    >
                      Hapus
                    </Button>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {sec.items.map((row, rowIdx) => (
                    <div key={rowIdx} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <Input
                        value={row.label}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            specs: prev.specs.map((s, i) =>
                              i === secIdx
                                ? {
                                  ...s,
                                  items: s.items.map((r, j) => (j === rowIdx ? { ...r, label: e.target.value } : r))
                                }
                                : s
                            )
                          }))
                        }
                        placeholder="Label (contoh: Kapasitas)"
                        maxLength={255}
                      />
                      <Input
                        value={row.value}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            specs: prev.specs.map((s, i) =>
                              i === secIdx
                                ? {
                                  ...s,
                                  items: s.items.map((r, j) => (j === rowIdx ? { ...r, value: e.target.value } : r))
                                }
                                : s
                            )
                          }))
                        }
                        placeholder="Value (contoh: 1500 cc)"
                        maxLength={1000}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            specs: prev.specs.map((s, i) =>
                              i === secIdx ? { ...s, items: s.items.filter((_, j) => j !== rowIdx) } : s
                            )
                          }))
                        }
                        disabled={sec.items.length <= 1}
                      >
                        -
                      </Button>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        specs: prev.specs.map((s, i) =>
                          i === secIdx ? { ...s, items: [...s.items, { label: "", value: "" }] } : s
                        )
                      }))
                    }
                  >
                    Tambah Baris
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">Kelengkapan (opsional)</p>
            <p className="text-xs text-slate-500">Buat section berisi daftar item kelengkapan.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              setForm((prev) => ({ ...prev, equipments: [...prev.equipments, { title: "", items: [{ label: "", value: "" }] }] }))
            }
          >
            Tambah Section
          </Button>
        </div>

        {form.equipments.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada kelengkapan.</p>
        ) : (
          <div className="space-y-3">
            {form.equipments.map((sec, secIdx) => (
              <div key={secIdx} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <Input
                    value={sec.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        equipments: prev.equipments.map((s, i) => (i === secIdx ? { ...s, title: e.target.value } : s))
                      }))
                    }
                    placeholder="Judul section (contoh: Fitur Keselamatan)"
                    maxLength={255}
                  />
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (secIdx === 0) return;
                        setForm((prev) => {
                          const newEquipments = [...prev.equipments];
                          [newEquipments[secIdx - 1], newEquipments[secIdx]] = [newEquipments[secIdx], newEquipments[secIdx - 1]];
                          return { ...prev, equipments: newEquipments };
                        });
                      }}
                      disabled={secIdx === 0}
                      className="px-2"
                      title="Geser ke atas"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                      </svg>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (secIdx === form.equipments.length - 1) return;
                        setForm((prev) => {
                          const newEquipments = [...prev.equipments];
                          [newEquipments[secIdx + 1], newEquipments[secIdx]] = [newEquipments[secIdx], newEquipments[secIdx + 1]];
                          return { ...prev, equipments: newEquipments };
                        });
                      }}
                      disabled={secIdx === form.equipments.length - 1}
                      className="px-2"
                      title="Geser ke bawah"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, equipments: prev.equipments.filter((_, i) => i !== secIdx) }))
                      }
                      className="ml-2"
                    >
                      Hapus
                    </Button>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {sec.items.map((item, itemIdx) => (
                    <div key={itemIdx} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <Input
                        value={item.label}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            equipments: prev.equipments.map((s, i) =>
                              i === secIdx
                                ? {
                                  ...s,
                                  items: s.items.map((x, j) => (j === itemIdx ? { ...x, label: e.target.value } : x))
                                }
                                : s
                            )
                          }))
                        }
                        placeholder="Label (contoh: Ban Cadangan)"
                        maxLength={255}
                      />
                      <Input
                        value={item.value}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            equipments: prev.equipments.map((s, i) =>
                              i === secIdx
                                ? {
                                  ...s,
                                  items: s.items.map((x, j) => (j === itemIdx ? { ...x, value: e.target.value } : x))
                                }
                                : s
                            )
                          }))
                        }
                        placeholder="Value (contoh: Ada)"
                        maxLength={1000}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            equipments: prev.equipments.map((s, i) =>
                              i === secIdx ? { ...s, items: s.items.filter((_, j) => j !== itemIdx) } : s
                            )
                          }))
                        }
                        disabled={sec.items.length <= 1}
                      >
                        -
                      </Button>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        equipments: prev.equipments.map((s, i) => (i === secIdx ? { ...s, items: [...s.items, { label: "", value: "" }] } : s))
                      }))
                    }
                  >
                    Tambah Item
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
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
        onPendingChange={setPendingImageCount}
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
