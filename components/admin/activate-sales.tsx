"use client";

import { useState } from "react";
import Button from "../ui/button";
import Input from "../ui/input";
import { useCsrfToken } from "../lib/use-csrf-token";
import { invalidateDashboardCache } from "../dashboard/data-cache";

type Props = {
  salesId: number;
  email: string;
  defaultPlan: "growth" | "business" | "enterprise";
};

export default function ActivateSales({ salesId, email, defaultPlan }: Props) {
  const { csrfToken, refresh } = useCsrfToken();
  const [plan, setPlan] = useState<"growth" | "business" | "enterprise">(defaultPlan);
  const [planExpiresAt, setPlanExpiresAt] = useState<string>("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setError(null);
    setInviteUrl(null);
    setExpiresAt(null);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const res = await fetch(`/api/sales/${salesId}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ plan, planExpiresAt: planExpiresAt || null, csrfToken: token })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Gagal mengaktivasi");
      setInviteUrl(json.inviteUrl);
      setExpiresAt(json.expiresAt || null);
      setStatus("success");
      invalidateDashboardCache(["dash:sales:unpaid", "dash:sales:", "dash:sales:list"]);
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
      {inviteUrl && (
        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <p className="font-semibold">Akun diaktifkan.</p>
          <p className="mt-1">
            Kirim tautan ini ke sales untuk membuat password:{" "}
            <a className="font-semibold underline" href={inviteUrl} target="_blank" rel="noreferrer">
              {inviteUrl}
            </a>
          </p>
          {expiresAt && <p className="mt-1 text-xs text-emerald-700">Berlaku sampai: {new Date(expiresAt).toLocaleString("id-ID")}</p>}
          <p className="mt-1 text-xs text-emerald-700">Email login: {email}</p>
        </div>
      )}
      <Button type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Memproses..." : "Tandai PAID & Aktifkan User"}
      </Button>
    </form>
  );
}
