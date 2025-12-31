"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCachedJson } from "../dashboard/data-cache";
import { useCsrfToken } from "../lib/use-csrf-token";
import { invalidateDashboardCache } from "../dashboard/data-cache";
import { useToast } from "../ui/toast";

type UnreadResponse =
  | { ok: true; data: { unreadCount: number } }
  | { ok: false; error: { code: string; message: string } };

type NotificationItem = {
  id: number;
  type: "LEAD_NEW" | "WA_CLICK";
  title: string;
  body: string;
  url: string;
  createdAt: string;
  readAt: string | null;
  leadId: number | null;
  waClickId: string | null;
};

type ListResponse =
  | { ok: true; data: { unreadCount: number; items: NotificationItem[] } }
  | { ok: false; error: { code: string; message: string } };

function formatTime(iso: string) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" }).format(d);
}

export default function NotificationsBell() {
  const { csrfToken, refresh } = useCsrfToken();
  const router = useRouter();
  const toast = useToast();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const [panelPos, setPanelPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const { data: unreadData, refetch: refetchUnread } = useCachedJson<UnreadResponse>(
    "dash:notifs:unread",
    "/api/notifications/unread-count",
    { staleTimeMs: 15_000 }
  );
  const { data: listData, error: listError, isLoading: listLoading, refetch: refetchList } = useCachedJson<ListResponse>(
    "dash:notifs:list",
    "/api/notifications?limit=20",
    { staleTimeMs: 15_000, enabled: open }
  );

  const [optimisticCount, setOptimisticCount] = useState<number | null>(null);
  const unreadCount =
    optimisticCount ?? (unreadData && "ok" in unreadData && unreadData.ok && typeof unreadData.data?.unreadCount === "number" ? unreadData.data.unreadCount : 0);
  const badgeText = useMemo(() => (unreadCount > 99 ? "99+" : String(unreadCount)), [unreadCount]);

  const markAllRead = async () => {
    setOptimisticCount(0);
    try {
      const token = csrfToken || (await refresh());
      if (!token) return;
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ all: true, csrfToken: token })
      });
      const json = await res.json().catch(() => null);
      if (!(json && json.ok === true)) throw new Error("failed");
    } catch {
      toast.error("Gagal menandai notifikasi");
    } finally {
      invalidateDashboardCache(["dash:notifs:unread", "dash:notifs:list"]);
      void refetchUnread();
      setOptimisticCount(null);
    }
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const root = rootRef.current;
      const panel = panelRef.current;
      if (!root) return;
      if (e.target instanceof Node && (root.contains(e.target) || panel?.contains(e.target))) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const es = new EventSource("/api/notifications/stream");
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as { unreadCount?: number };
    if (typeof parsed.unreadCount === "number") setOptimisticCount(parsed.unreadCount);
    invalidateDashboardCache(["dash:notifs:unread", "dash:notifs:list"]);
    void refetchUnread();
    if (open) void refetchList();
      } catch {
        // ignore
      }
    };
    es.onerror = () => {
      // ignore; browser will retry
    };
    return () => es.close();
  }, [open, refetchList, refetchUnread]);

  const markOneRead = async (id: number, prevUnreadCount: number) => {
    try {
      const token = csrfToken || (await refresh());
      if (!token) return;
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ id, csrfToken: token })
      });
      const json = await res.json().catch(() => null);
      if (!(json && json.ok === true)) throw new Error("failed");
    } catch {
      toast.error("Gagal menandai notifikasi");
      setOptimisticCount(prevUnreadCount);
    } finally {
      invalidateDashboardCache(["dash:notifs:unread", "dash:notifs:list"]);
      await refetchUnread();
      setOptimisticCount(null);
    }
  };

  const listFailed = listData && "ok" in listData && !listData.ok;
  const items = listData && "ok" in listData && listData.ok && Array.isArray(listData.data?.items) ? listData.data.items : [];

  useEffect(() => {
    if (!open) return;
    void refetchUnread();
  }, [open, refetchUnread]);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  const updatePanelPosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const panelWidth = 340;
    const margin = 8;
    const maxLeft = Math.max(margin, window.innerWidth - panelWidth - margin);
    const left = Math.min(Math.max(margin, rect.right - panelWidth), maxLeft);
    const top = Math.min(window.innerHeight - margin, rect.bottom + 8);
    setPanelPos({ top, left });
  };

  useEffect(() => {
    if (!open) return;
    updatePanelPosition();
    const onResize = () => updatePanelPosition();
    const onScroll = () => updatePanelPosition();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        ref={buttonRef}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100"
        aria-label="Notifikasi"
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void refetchList();
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-slate-700" aria-hidden="true">
          <path
            d="M12 22a2.5 2.5 0 0 0 2.45-2H9.55A2.5 2.5 0 0 0 12 22ZM19 17H5l1.5-1.5V11a5.5 5.5 0 1 1 11 0v4.5L19 17Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {badgeText}
          </span>
        ) : null}
      </button>

      {open && portalReady
        ? createPortal(
            <div
              ref={panelRef}
              className="z-[110] w-[340px] max-w-[calc(100vw-16px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
              style={{ position: "fixed", top: panelPos.top, left: panelPos.left }}
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Notifikasi</p>
                  <p className="text-[11px] text-slate-500">{unreadCount} belum dibaca</p>
                </div>
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  disabled={unreadCount === 0}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-50"
                >
                  Tandai semua
                </button>
              </div>

              <div className="max-h-[70vh] overflow-auto">
                {listLoading ? (
                  <div className="p-4 text-sm text-slate-600">Memuat...</div>
                ) : listError || listFailed ? (
                  <div className="p-4 text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">Gagal memuat notifikasi</p>
                    <button
                      type="button"
                      onClick={() => void refetchList()}
                      className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                    >
                      Coba lagi
                    </button>
                  </div>
                ) : items.length === 0 ? (
                  <div className="p-4 text-sm text-slate-600">Belum ada notifikasi.</div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {items.map((it) => {
                      const unread = !it.readAt;
                      return (
                        <li key={it.id}>
                          <button
                            type="button"
                            className="w-full px-4 py-3 text-left hover:bg-slate-50"
                            onClick={() => {
                              setOpen(false);
                              const prev = unreadCount;
                              if (prev > 0 && unread) setOptimisticCount(Math.max(0, prev - 1));
                              void markOneRead(it.id, prev);
                              router.push(it.url);
                            }}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">{it.title}</p>
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{it.body}</p>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <span className="text-[10px] text-slate-500">{formatTime(it.createdAt)}</span>
                                {unread ? <span className="h-2 w-2 rounded-full bg-red-600" aria-label="Belum dibaca" /> : null}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
