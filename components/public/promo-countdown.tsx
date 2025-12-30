"use client";

import { useEffect, useMemo, useState } from "react";

function toDateOrNull(value: string | Date | null | undefined) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isFinite(d.getTime()) ? d : null;
}

function formatRemaining(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) return "0d";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}h ${hours}j`;
  if (hours > 0) return `${hours}j ${mins}m`;
  return `${mins}m`;
}

export default function PromoCountdown({ startAt, endAt }: { startAt?: string | Date | null; endAt?: string | Date | null }) {
  const start = useMemo(() => toDateOrNull(startAt), [startAt]);
  const end = useMemo(() => toDateOrNull(endAt), [endAt]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  if (!end) return null;
  const startMs = start?.getTime() ?? null;
  const endMs = end.getTime();
  if (!Number.isFinite(endMs)) return null;
  if (Number.isFinite(startMs as any) && (startMs as number) > now) return null;
  if (endMs <= now) return null;

  return (
    <p className="text-xs font-semibold text-amber-700">
      Berakhir dalam {formatRemaining(endMs - now)}
    </p>
  );
}

