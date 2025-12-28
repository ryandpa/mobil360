"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "../ui/toast";
import { useCsrfToken } from "../lib/use-csrf-token";

type NotificationItem = {
  id: number;
  type: string;
  leadId: number | null;
  title: string;
  body: string;
  url: string;
  createdAt: string;
  readAt: string | null;
};

function timeAgo(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "";
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (day > 0) return `${day}h`;
  if (hr > 0) return `${hr}j`;
  if (min > 0) return `${min}m`;
  return `${sec}d`;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const platform = (navigator as any).platform || "";
  const maxTouchPoints = (navigator as any).maxTouchPoints || 0;
  return /iPad|iPhone|iPod/.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1);
}

function isStandalonePwa() {
  if (typeof window === "undefined") return false;
  const displayModeStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  const iosStandalone = (navigator as any).standalone === true;
  return Boolean(displayModeStandalone || iosStandalone);
}

export default function NotificationsBell() {
  const toast = useToast();
  const { csrfToken, refresh: refreshCsrf } = useCsrfToken();

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [pushEnabled, setPushEnabled] = useState<boolean | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const badgeText = useMemo(() => (unreadCount > 99 ? "99+" : String(unreadCount)), [unreadCount]);

  const support = useMemo(() => {
    if (typeof window === "undefined") return { hasApis: false, isStandalone: false, isIos: false };
    const swOk = "serviceWorker" in navigator;
    const pushOk = "PushManager" in window;
    const notifOk = "Notification" in window;
    const hasApis = swOk && pushOk && notifOk;
    const isStandalone = isStandalonePwa();
    const isIos = isIosDevice();
    return { hasApis, isStandalone, isIos, swOk, pushOk, notifOk };
  }, []);

  const ensureSw = async () => {
    if (typeof window === "undefined") return null;
    if (!("serviceWorker" in navigator)) return null;
    try {
      return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    } catch {
      return null;
    }
  };

  const refreshPushEnabled = async () => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPushEnabled(false);
      return;
    }
    const reg = await ensureSw();
    if (!reg) {
      setPushEnabled(false);
      return;
    }
    const sub = await reg.pushManager.getSubscription();
    setPushEnabled(Boolean(sub));
  };

  const fetchUnread = async () => {
    try {
      const res = await fetch("/api/notifications/unread-count", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return;
      setUnreadCount(typeof json?.unreadCount === "number" ? json.unreadCount : 0);
    } catch {
      // ignore
    }
  };

  const startPolling = () => {
    if (pollRef.current) return;
    void fetchUnread();
    pollRef.current = setInterval(() => {
      void fetchUnread();
    }, 20_000);
  };

  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  };

  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      // eslint-disable-next-line no-console
      console.debug("[pwa] push support", support);
    }

    void refreshPushEnabled();

    try {
      const es = new EventSource("/api/notifications/stream");
      esRef.current = es;
      es.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (typeof data?.unreadCount === "number") setUnreadCount(data.unreadCount);
        } catch {
          // ignore
        }
      };
      es.onerror = () => {
        try {
          es.close();
        } catch {
          // ignore
        }
        esRef.current = null;
        startPolling();
      };
    } catch {
      startPolling();
    }

    return () => {
      stopPolling();
      try {
        esRef.current?.close();
      } catch {
        // ignore
      }
      esRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    setLoadingList(true);
    fetch("/api/notifications?limit=20", { cache: "no-store" })
      .then((r) => r.json().then((j) => ({ r, j })))
      .then(({ r, j }) => {
        if (!r.ok) return;
        const list = Array.isArray(j?.items) ? (j.items as NotificationItem[]) : [];
        setItems(list);
      })
      .finally(() => setLoadingList(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-notif-root='1']")) return;
      setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  const patchNotifications = async (payload: { id?: number; all?: boolean }) => {
    const doRequest = async (token: string) =>
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "content-type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ ...payload, csrfToken: token })
      });

    let token = csrfToken || (await refreshCsrf());
    let res = await doRequest(token);
    let json = await res.json().catch(() => ({}));
    if (!res.ok && json?.error === "Invalid CSRF token") {
      token = await refreshCsrf();
      res = await doRequest(token);
      json = await res.json().catch(() => ({}));
    }
    if (!res.ok) throw new Error(json?.error || "Gagal update notifikasi");
  };

  const markAllRead = async () => {
    try {
      await patchNotifications({ all: true });
      setUnreadCount(0);
      setItems((prev) => prev.map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() })));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal update notifikasi");
    }
  };

  const markOneRead = async (id: number) => {
    try {
      await patchNotifications({ id });
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setItems((prev) => prev.map((x) => (x.id === id ? { ...x, readAt: x.readAt || new Date().toISOString() } : x)));
    } catch {
      // ignore
    }
  };

  const enablePush = async () => {
    try {
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
      if (!publicKey) throw new Error("Missing NEXT_PUBLIC_VAPID_PUBLIC_KEY");

      const hasApis = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      const isStandalone = isStandalonePwa();
      const ios = isIosDevice();

      if (!hasApis) throw new Error("Browser tidak mendukung notifikasi");
      if (ios && !isStandalone) throw new Error("iPhone: Add to Home Screen lalu buka dari ikon");

      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("Izin notifikasi ditolak");

      const reg = await ensureSw();
      if (!reg) throw new Error("Gagal register service worker");

      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
        }));

      const json = sub.toJSON() as any;
      const endpoint = String(json?.endpoint || "");
      const p256dh = String(json?.keys?.p256dh || "");
      const auth = String(json?.keys?.auth || "");
      if (!endpoint || !p256dh || !auth) throw new Error("Subscription invalid");

      const doRequest = async (token: string) =>
        fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json", "x-csrf-token": token },
          body: JSON.stringify({ endpoint, keys: { p256dh, auth }, csrfToken: token })
        });

      let token = csrfToken || (await refreshCsrf());
      let res = await doRequest(token);
      let data = await res.json().catch(() => ({}));
      if (!res.ok && data?.error === "Invalid CSRF token") {
        token = await refreshCsrf();
        res = await doRequest(token);
        data = await res.json().catch(() => ({}));
      }
      if (!res.ok) throw new Error(data?.error || "Gagal menyimpan subscription");

      setPushEnabled(true);
      toast.success("Push notif aktif");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal aktifkan push notif");
    }
  };

  const disablePush = async () => {
    try {
      if (!("serviceWorker" in navigator)) throw new Error("Service worker tidak tersedia");
      const reg = await navigator.serviceWorker.getRegistration("/");
      if (!reg) throw new Error("Service worker tidak ditemukan");
      const sub = await reg.pushManager.getSubscription();
      if (!sub) {
        setPushEnabled(false);
        return;
      }
      const endpoint = sub.endpoint;
      await sub.unsubscribe().catch(() => null);

      const doRequest = async (token: string) =>
        fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "content-type": "application/json", "x-csrf-token": token },
          body: JSON.stringify({ endpoint, csrfToken: token })
        });

      let token = csrfToken || (await refreshCsrf());
      let res = await doRequest(token);
      let data = await res.json().catch(() => ({}));
      if (!res.ok && data?.error === "Invalid CSRF token") {
        token = await refreshCsrf();
        res = await doRequest(token);
        data = await res.json().catch(() => ({}));
      }
      if (!res.ok) throw new Error(data?.error || "Gagal unsubscribe");

      setPushEnabled(false);
      toast.success("Push notif dimatikan");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mematikan push notif");
    }
  };

  return (
    <div className="relative" data-notif-root="1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100"
        aria-label="Notifications"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-slate-700">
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

      {open ? (
        <div className="absolute right-0 mt-2 w-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Notifikasi</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Mark all read
              </button>
            </div>
          </div>

          <div className="border-b border-slate-100 px-4 py-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-600">Web Push</p>
              {pushEnabled ? (
                <button
                  type="button"
                  onClick={disablePush}
                  className="text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  Matikan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={enablePush}
                  disabled={!support.hasApis || (support.isIos && !support.isStandalone)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Aktifkan
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {!support.hasApis
                ? "Browser tidak mendukung"
                : support.isIos && !support.isStandalone
                  ? "iPhone: Add to Home Screen lalu buka dari ikon"
                  : pushEnabled
                    ? "Aktif (akan muncul walau tab ditutup)"
                    : "Nonaktif"}
            </p>
            {!support.hasApis && process.env.NODE_ENV !== "production" ? (
              <p className="mt-1 text-[10px] font-semibold text-slate-500">
                Missing: {!support.swOk ? "serviceWorker " : ""}
                {!support.pushOk ? "PushManager " : ""}
                {!support.notifOk ? "Notification " : ""}
              </p>
            ) : null}
          </div>

          <div className="max-h-[360px] overflow-auto">
            {loadingList ? (
              <div className="px-4 py-4 text-sm text-slate-600">Memuat...</div>
            ) : items.length === 0 ? (
              <div className="px-4 py-4 text-sm text-slate-600">Belum ada notifikasi.</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((n) => (
                  <li key={n.id} className={n.readAt ? "" : "bg-[var(--m360-bg-soft)]"}>
                    <Link
                      href={n.url}
                      prefetch={false}
                      onClick={() => {
                        void markOneRead(n.id);
                        setOpen(false);
                      }}
                      className="block px-4 py-3 hover:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{n.body}</p>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-slate-500">{timeAgo(n.createdAt)}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
