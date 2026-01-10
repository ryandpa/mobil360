"use client";

import { useEffect, useMemo, useState } from "react";
import Button from "../ui/button";
import Select from "../ui/select";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";
import type { LeadStatus } from "@prisma/client";

export type LeadRow = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  carInterest: string | null;
  message: string | null;
  source: string;
  status: LeadStatus;
  createdAt: string;
  lastContactedAt: string | null;
};

function normalizeWaPhone(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

function timeAgo(dateIso: string) {
  const ms = Date.now() - new Date(dateIso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "-";
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (day > 0) return `${day}h lalu`;
  if (hr > 0) return `${hr}j lalu`;
  if (min > 0) return `${min}m lalu`;
  return `${sec}d lalu`;
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(d);
}

const STATUS_OPTIONS = ["NEW", "CONTACTED", "FOLLOW_UP", "DEAL", "LOST"] as const satisfies ReadonlyArray<LeadStatus>;

export default function LeadsTable({
  initialLeads,
  highlightLeadId,
  readOnly = false
}: {
  initialLeads: LeadRow[];
  highlightLeadId?: number | null;
  readOnly?: boolean;
}) {
  const { csrfToken, refresh: refreshCsrf } = useCsrfToken();
  const toast = useToast();
  const [leads, setLeads] = useState<LeadRow[]>(initialLeads);
  const [hydrated, setHydrated] = useState(false);
  const [flashId, setFlashId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "">("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  useEffect(() => {
    if (!hydrated) return;
    if (!highlightLeadId) return;
    const el = document.getElementById(`lead-${highlightLeadId}`);
    if (!el) return;
    setFlashId(highlightLeadId);
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const t = window.setTimeout(() => setFlashId(null), 2800);
    return () => window.clearTimeout(t);
  }, [highlightLeadId, hydrated]);

  const queryString = useMemo(() => {
    const qs = new URLSearchParams();
    if (statusFilter) qs.set("status", statusFilter);
    qs.set("sort", sort);
    const s = qs.toString();
    return s ? `?${s}` : "";
  }, [statusFilter, sort]);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads${queryString}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Gagal memuat leads");
      setLeads(json);
    } catch (e: any) {
      setError(e?.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  const patchLead = async (payload: { id: number; status?: LeadStatus; setLastContactedAt?: boolean }) => {
    if (readOnly) return;
    setError(null);
    try {
      const doRequest = async (token: string) =>
        fetch("/api/leads", {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "x-csrf-token": token },
          body: JSON.stringify({ ...payload, csrfToken: token })
        });

      let token = csrfToken || (await refreshCsrf());
      let res = await doRequest(token);
      let text = await res.text();
      let data = text ? (JSON.parse(text) as { ok?: boolean; lead?: LeadRow; error?: string }) : null;

      if (!res.ok && (data?.error === "Invalid CSRF token" || text.includes("Invalid CSRF token"))) {
        token = await refreshCsrf();
        res = await doRequest(token);
        text = await res.text();
        data = text ? (JSON.parse(text) as { ok?: boolean; lead?: LeadRow; error?: string }) : null;
      }

      if (!res.ok) throw new Error(data?.error || text || res.statusText);
      if (!data?.lead) throw new Error("Server response invalid");
      setLeads((prev) => prev.map((l) => (l.id === data.lead!.id ? data.lead! : l)));
      toast.success("Berhasil disimpan");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan");
      toast.error(e instanceof Error ? e.message : "Terjadi kesalahan");
    }
  };

  const contactViaWhatsApp = async (lead: LeadRow) => {
    if (readOnly) return;
    const waPhone = normalizeWaPhone(lead.phone);
    const text = `Halo ${lead.name}, terima kasih sudah menghubungi via MobilHub. Saya ingin follow up ${lead.carInterest ? `terkait ${lead.carInterest}` : "kebutuhan mobil Anda"
      }.`;
    const url = waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}` : "";
    if (url) window.open(url, "_blank", "noreferrer");
    await patchLead({ id: lead.id, status: "CONTACTED", setLastContactedAt: true });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-2 sm:grid-cols-2">
          {!readOnly ? (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Filter status</label>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as LeadStatus | "")}>
                <option value="">Semua</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Urutkan</label>
            <Select value={sort} onChange={(e) => setSort(e.target.value as "newest" | "oldest")}>
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
            </Select>
          </div>
        </div>
        <Button type="button" variant="secondary" onClick={reload} disabled={loading}>
          {loading ? "Memuat..." : "Terapkan"}
        </Button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {leads.length === 0 ? (
        <p className="text-sm text-slate-600">Belum ada leads masuk.</p>
      ) : (
        <>
          {/* Mobile: card list */}
          <div className="space-y-3 md:hidden">
            {leads.map((lead) => {
              const highlightClass = flashId === lead.id ? "bg-amber-50 ring-1 ring-amber-200" : "bg-white";
              return (
                <div key={lead.id} id={`lead-${lead.id}`} className={`rounded-2xl border border-slate-200 p-4 ${highlightClass}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{lead.name}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{lead.carInterest || "-"}</p>
                      <p className="mt-1 text-[11px] text-slate-600">
                        {lead.phone}
                        {lead.email ? ` • ${lead.email}` : ""}
                        {lead.city ? ` • ${lead.city}` : ""}
                      </p>
                      {lead.message && (
                        <p className="mt-2 text-xs italic text-slate-500 line-clamp-2">"{lead.message}"</p>
                      )}
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-800">{lead.source}</span>
                  </div>

                  <div className="mt-3 grid gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">Status</label>
                      {readOnly ? (
                        <div className="mt-1 text-sm font-semibold text-slate-900">{lead.status}</div>
                      ) : (
                        <Select
                          className="mt-1 w-full"
                          value={lead.status}
                          onChange={(e) => patchLead({ id: lead.id, status: e.target.value as LeadStatus })}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </Select>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                      <div>Last: {hydrated && lead.lastContactedAt ? timeAgo(lead.lastContactedAt) : "-"}</div>
                      <div>Masuk: {hydrated ? formatDateTime(lead.createdAt) : "-"}</div>
                    </div>

                    {!readOnly ? (
                      <Button type="button" variant="whatsapp" className="w-full" onClick={() => contactViaWhatsApp(lead)}>
                        WhatsApp
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-[980px] w-full text-sm">
              <thead>
                <tr className="text-left text-slate-600">
                  <th className="px-3 py-2 w-10">No</th>
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">Kontak</th>
                  <th className="px-3 py-2">Minat</th>
                  <th className="px-3 py-2">Pesan</th>
                  <th className="px-3 py-2">Sumber</th>
                  <th className="px-3 py-2 min-w-[180px] whitespace-nowrap align-middle">Status</th>
                  <th className="px-3 py-2">Last contacted</th>
                  <th className="px-3 py-2">Masuk</th>
                  <th className="px-3 py-2 min-w-[130px] whitespace-nowrap align-middle">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead, index) => (
                  <tr
                    key={lead.id}
                    id={`lead-${lead.id}`}
                    className={[
                      "border-t border-slate-100",
                      flashId === lead.id ? "bg-amber-50 ring-1 ring-amber-200" : ""
                    ].join(" ")}
                  >
                    <td className="px-3 py-2 align-middle text-slate-500 w-10">{index + 1}</td>
                    <td className="px-3 py-2 align-middle font-medium text-slate-900">{lead.name}</td>
                    <td className="px-3 py-2 align-middle text-slate-700">
                      {lead.phone}
                      {lead.email ? ` / ${lead.email}` : ""}
                      {lead.city ? <div className="text-xs text-slate-500">{lead.city}</div> : null}
                    </td>
                    <td className="px-3 py-2 align-middle text-slate-700">{lead.carInterest || "-"}</td>
                    <td className="px-3 py-2 align-middle text-slate-700">
                      <div className="max-w-[200px] truncate" title={lead.message || ""}>
                        {lead.message || "-"}
                      </div>
                    </td>
                    <td className="px-3 py-2 align-middle text-slate-700">{lead.source}</td>
                    <td className="px-3 py-2 align-middle min-w-[180px]">
                      {readOnly ? (
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
                          {lead.status}
                        </span>
                      ) : (
                        <Select
                          className="min-w-[180px] whitespace-nowrap"
                          value={lead.status}
                          onChange={(e) => patchLead({ id: lead.id, status: e.target.value as LeadStatus })}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </Select>
                      )}
                    </td>
                    <td className="px-3 py-2 align-middle text-slate-700">
                      {hydrated && lead.lastContactedAt ? timeAgo(lead.lastContactedAt) : "-"}
                    </td>
                    <td className="px-3 py-2 align-middle text-slate-700">
                      {hydrated ? formatDateTime(lead.createdAt) : "-"}
                    </td>
                    <td className="px-3 py-2 align-middle min-w-[130px]">
                      {!readOnly ? (
                        <Button
                          type="button"
                          variant="whatsapp"
                          className="px-3 py-1 text-xs"
                          onClick={() => contactViaWhatsApp(lead)}
                        >
                          WhatsApp
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
