"use client";

import { useState } from "react";
import Button from "../ui/button";
import Input from "../ui/input";

type Props = {
  salesId: number;
  email: string;
  defaultPlan: "growth" | "business" | "enterprise";
};

export default function ActivateSales({ salesId, email, defaultPlan }: Props) {
  const [plan, setPlan] = useState<"growth" | "business" | "enterprise">(defaultPlan);
  const [planExpiresAt, setPlanExpiresAt] = useState<string>("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setError(null);
    setTempPassword(null);
    try {
      const res = await fetch(`/api/sales/${salesId}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, planExpiresAt: planExpiresAt || null })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Gagal mengaktivasi");
      setTempPassword(json.password);
      setStatus("success");
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      setStatus("error");
    }
  };

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Paket</label>
        <select
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={plan}
          onChange={(e) => setPlan(e.target.value as any)}
        >
          <option value="growth">Growth</option>
          <option value="business">Business</option>
          <option value="enterprise">Enterprise</option>
        </select>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Tanggal kadaluarsa paket</label>
        <Input type="date" value={planExpiresAt} onChange={(e) => setPlanExpiresAt(e.target.value)} />
        <p className="text-xs text-slate-500">Opsional, kosongkan jika belum ditentukan.</p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {tempPassword && (
        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Akun diaktifkan. Berikan kredensial berikut: <br />
          <span className="font-semibold">{email}</span> /{" "}
          <span className="font-semibold">{tempPassword}</span>
        </div>
      )}
      <Button type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Memproses..." : "Tandai PAID & Aktifkan User"}
      </Button>
    </form>
  );
}
