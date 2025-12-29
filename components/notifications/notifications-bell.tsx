"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCachedJson } from "../dashboard/data-cache";
import { useCsrfToken } from "../lib/use-csrf-token";
import { invalidateDashboardCache } from "../dashboard/data-cache";

type UnreadResponse = { count: number };

export default function NotificationsBell() {
  const { csrfToken, refresh } = useCsrfToken();
  const { data, refetch } = useCachedJson<UnreadResponse>("dash:leads:unread", "/api/dashboard/leads/unread-count", {
    staleTimeMs: 30_000
  });

  const [optimisticCount, setOptimisticCount] = useState<number | null>(null);

  const unreadCount = optimisticCount ?? (typeof data?.count === "number" ? data.count : 0);
  const badgeText = useMemo(() => (unreadCount > 99 ? "99+" : String(unreadCount)), [unreadCount]);

  const markSeen = async () => {
    setOptimisticCount(0);
    try {
      const token = csrfToken || (await refresh());
      if (!token) return;
      await fetch("/api/dashboard/leads/mark-seen", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ csrfToken: token })
      });
    } catch {
      // ignore
    } finally {
      invalidateDashboardCache(["dash:leads:unread"]);
      void refetch();
      setOptimisticCount(null);
    }
  };

  useEffect(() => {
    const t = window.setInterval(() => {
      void refetch();
    }, 60_000);
    return () => window.clearInterval(t);
  }, [refetch]);

  useEffect(() => {
    const onSeen = () => {
      setOptimisticCount(0);
      invalidateDashboardCache(["dash:leads:unread"]);
      void refetch();
      setTimeout(() => setOptimisticCount(null), 500);
    };
    window.addEventListener("dash:leads-seen", onSeen);
    return () => window.removeEventListener("dash:leads-seen", onSeen);
  }, [refetch]);

  return (
    <Link
      href="/dashboard/leads"
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100"
      aria-label="Leads"
      onClick={() => {
        if (unreadCount > 0) void markSeen();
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
    </Link>
  );
}
