"use client";

import { useState } from "react";
import Button from "../ui/button";
import Input from "../ui/input";
import Select from "../ui/select";
import { PlanId, PLAN_CONFIGS } from "../../lib/planConfig";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";
import { invalidateDashboardCache } from "../dashboard/data-cache";

type Props = {
  salesId: number;
  plan: PlanId;
  planExpiresAt: string | null;
};

export default function PlanForm({ salesId, plan, planExpiresAt }: Props) {
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();
  const [form, setForm] = useState({
    plan,
    planExpiresAt: planExpiresAt ? planExpiresAt.slice(0, 10) : ""
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setError(null);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const res = await fetch(`/api/sales/${salesId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({
          plan: form.plan,
          planExpiresAt: form.planExpiresAt || null,
          csrfToken: token
        })
      });
      if (!res.ok) throw new Error("Gagal memperbarui paket");
      setStatus("success");
      toast.success("Berhasil disimpan");
      invalidateDashboardCache(["dash:sales:", "dash:sales:list", "dash:stats"]);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      setStatus("error");
      toast.error(err.message || "Terjadi kesalahan");
    }
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Paket</label>
        <Select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value as PlanId })}>
          {(Object.keys(PLAN_CONFIGS) as PlanId[]).map((id) => (
            <option key={id} value={id}>
              {PLAN_CONFIGS[id].label}
            </option>
          ))}
        </Select>
        <p className="text-xs text-slate-500">{PLAN_CONFIGS[form.plan].description}</p>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Tanggal kedaluwarsa (opsional)</label>
        <Input
          type="date"
          value={form.planExpiresAt}
          onChange={(e) => setForm({ ...form, planExpiresAt: e.target.value })}
        />
        <p className="text-xs text-slate-500">Kosongkan jika tanpa batas. Isi YYYY-MM-DD untuk batas waktu.</p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {status === "success" && <p className="text-sm text-emerald-600">Paket berhasil diperbarui.</p>}
      <Button type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Menyimpan..." : "Simpan Paket"}
      </Button>
    </form>
  );
}
