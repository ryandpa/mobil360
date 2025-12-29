"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Button from "../ui/button";
import { useCachedJson } from "./data-cache";

export type EditResourceState<T> = {
  idNum: number | null;
  data: T | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
};

function parseId(input: unknown) {
  const n = typeof input === "number" ? input : Number(String(input ?? ""));
  return Number.isInteger(n) && n > 0 ? n : null;
}

function extractStatusCode(message: string | null | undefined) {
  if (!message) return null;
  const match = message.match(/Request failed:\s*(\d{3})/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isInteger(n) ? n : null;
}

export function useEditResource<T>(
  id: unknown,
  {
    keyPrefix,
    urlForId,
    staleTimeMs = 30_000,
    enabled: enabledOverride = true
  }: { keyPrefix: string; urlForId: (idNum: number) => string; staleTimeMs?: number; enabled?: boolean }
): EditResourceState<T> {
  const idNum = useMemo(() => parseId(id), [id]);

  const enabledById = idNum !== null;
  const enabled = enabledOverride && enabledById;

  const missingSinceRef = useRef<number | null>(null);
  if (idNum === null && missingSinceRef.current === null) missingSinceRef.current = Date.now();
  if (idNum !== null) missingSinceRef.current = null;

  const [missingTimedOut, setMissingTimedOut] = useState(false);
  useEffect(() => {
    if (!enabledOverride) {
      setMissingTimedOut(false);
      return;
    }
    if (idNum !== null) {
      setMissingTimedOut(false);
      return;
    }
    const startedAt = missingSinceRef.current ?? Date.now();
    const remaining = Math.max(0, 800 - (Date.now() - startedAt));
    const t = window.setTimeout(() => setMissingTimedOut(true), remaining);
    return () => window.clearTimeout(t);
  }, [idNum]);

  const key = enabled ? `${keyPrefix}${idNum}` : `${keyPrefix}missing`;
  const url = enabled ? urlForId(idNum!) : "/api/me";

  const { data, error, isLoading, refetch } = useCachedJson<T>(key, url, { staleTimeMs, enabled });

  const derivedError =
    enabled
      ? error
      : enabledOverride && missingTimedOut
        ? "ID tidak valid atau tidak ditemukan."
        : null;

  return {
    idNum,
    data: enabled ? data : null,
    isLoading: enabled ? isLoading : enabledOverride ? !missingTimedOut : false,
    error: derivedError,
    refetch: enabled ? refetch : () => {}
  };
}

export function EditErrorState({
  title = "Gagal memuat data",
  error,
  onRetry
}: {
  title?: string;
  error?: string | null;
  onRetry?: () => void;
}) {
  const status = extractStatusCode(error ?? null);
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <p className="text-sm font-semibold text-slate-900">
          {title}
          {status ? <span className="ml-2 text-xs text-slate-500">({status})</span> : null}
        </p>
        <p className="text-sm text-slate-600">{error || "Terjadi kesalahan saat memuat data."}</p>
      </div>
      {onRetry ? (
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onRetry}>
            Muat ulang
          </Button>
        </div>
      ) : null}
    </div>
  );
}
