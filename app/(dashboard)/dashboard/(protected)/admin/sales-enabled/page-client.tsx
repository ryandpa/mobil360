"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Card from "../../../../../../components/ui/card";
import Button from "../../../../../../components/ui/button";
import { useCachedJson, invalidateDashboardCache } from "../../../../../../components/dashboard/data-cache";
import { EditErrorState } from "../../../../../../components/dashboard/edit-resource";
import { SkeletonTable } from "../../../../../../components/ui/skeletons";
import { useCsrfToken } from "../../../../../../components/lib/use-csrf-token";
import { useToast } from "../../../../../../components/ui/toast";

type MeResponse = { role: string };
type SalesRow = {
  id: number;
  name: string;
  email: string | null;
  phone: string;
  city: string;
  slug: string;
  paymentStatus: string;
  isEnabled: boolean;
  telegramChatId: string | null;
  createdAt: string;
};

type ApiResponse =
  | { ok: true; data: { items: SalesRow[] } }
  | { ok: false; error: { code: string; message: string } };

export default function SalesEnabledAdminPageClient() {
  const toast = useToast();
  const { csrfToken, refresh } = useCsrfToken();
  const { data: me } = useCachedJson<MeResponse>("dash:me", "/api/me", { staleTimeMs: 60_000 });
  const isAdmin = me?.role === "admin";

  const { data, error, isLoading, refetch } = useCachedJson<ApiResponse>("dash:admin:sales-enabled", "/api/admin/sales-enabled", {
    staleTimeMs: 30_000,
    enabled: isAdmin
  });

  const [rows, setRows] = useState<SalesRow[]>([]);
  useEffect(() => {
    if (data?.ok) setRows(Array.isArray(data.data.items) ? data.data.items : []);
  }, [data]);

  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
  const apiError = data && !data.ok ? `${data.error.message}` : null;

  const toggle = async (salesId: number) => {
    const current = byId.get(salesId);
    if (!current) return;
    const nextEnabled = !current.isEnabled;
    setRows((prev) => prev.map((r) => (r.id === salesId ? { ...r, isEnabled: nextEnabled } : r)));

    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const res = await fetch("/api/admin/sales-enabled", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ id: salesId, isEnabled: nextEnabled, csrfToken: token })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Gagal mengubah status");
      toast.success(nextEnabled ? "Sales diaktifkan" : "Sales dinonaktifkan");
    } catch (e: any) {
      setRows((prev) => prev.map((r) => (r.id === salesId ? { ...r, isEnabled: current.isEnabled } : r)));
      toast.error(e?.message || "Gagal mengubah status");
    } finally {
      invalidateDashboardCache(["dash:admin:sales-enabled", "dash:sales:list"]);
    }
  };

  const handleEditTelegram = async (salesId: number, currentId: string | null) => {
    const newId = window.prompt("Masukkan ID Telegram (angka).\n\nTips: Chat ke @userinfobot untuk melihat ID Anda.", currentId || "");
    if (newId === null) return; // Cancelled

    if (newId.trim() === currentId) return; // No change

    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap.");

      // Gunakan endpoint /api/sales/[id] yang sudah support update telegramChatId bagi admin
      const res = await fetch(`/api/sales/${salesId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ telegramChatId: newId.trim(), csrfToken: token })
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error || "Gagal menyimpan ID Telegram");
      }

      toast.success("ID Telegram berhasil disimpan");
      // Optimistic update
      setRows((prev) => prev.map(r => r.id === salesId ? { ...r, telegramChatId: newId.trim() } : r));
      invalidateDashboardCache(["dash:admin:sales-enabled"]);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  if (me && !isAdmin) return <div className="text-sm text-red-600">Hanya admin yang dapat mengakses halaman ini.</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Enable/Disable Sales</h1>
          <p className="text-sm text-slate-600">Aktif/nonaktifkan profil sales (mempengaruhi akses publik).</p>
        </div>
        <Link href="/dashboard/sales" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
          Kembali ke Kelola Sales
        </Link>
      </div>

      <Card className="overflow-x-auto">
        {isLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-28" },
              { key: "email", widthClass: "w-40" },
              { key: "slug", widthClass: "w-28" },
              { key: "status", widthClass: "w-24" },
              { key: "telegram", widthClass: "w-24" },
              { key: "enabled", widthClass: "w-24" },
              { key: "action", widthClass: "w-24" }
            ]}
            rows={8}
          />
        ) : error || apiError ? (
          <EditErrorState title="Gagal memuat sales" error={error || apiError} onRetry={refetch} />
        ) : !data || !data.ok ? (
          <EditErrorState title="Gagal memuat sales" error={"Data tidak tersedia."} onRetry={refetch} />
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada sales terdaftar.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2 hidden md:table-cell">Email</th>
                <th className="px-3 py-2">Slug</th>
                <th className="px-3 py-2">Telegram</th>
                <th className="px-3 py-2">Enabled</th>
                <th className="px-3 py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{s.name}</td>
                  <td className="px-3 py-2 text-slate-700 hidden md:table-cell">{s.email || "-"}</td>
                  <td className="px-3 py-2 text-slate-700 font-mono text-[12px]">{s.slug}</td>
                  <td className="px-3 py-2 text-slate-700 font-mono text-[12px]">
                    <div className="flex items-center gap-2">
                      <span>{s.telegramChatId || "-"}</span>
                      <button
                        onClick={() => handleEditTelegram(s.id, s.telegramChatId)}
                        className="text-slate-400 hover:text-blue-600"
                        title="Edit Telegram ID"
                      >
                        ✏️
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <span className={s.isEnabled ? "text-emerald-700 font-semibold" : "text-red-600 font-semibold"}>
                      {s.isEnabled ? "ON" : "OFF"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <Button
                      type="button"
                      variant={s.isEnabled ? "secondary" : "primary"}
                      className="w-full max-w-[140px]"
                      onClick={() => void toggle(s.id)}
                    >
                      {s.isEnabled ? "Disable" : "Enable"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
