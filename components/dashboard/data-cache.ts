"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type CacheEntry<T> = {
  data: T;
  updatedAt: number;
};

const cache = new Map<string, CacheEntry<any>>();
const inflight = new Map<string, Promise<any>>();

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

function now() {
  return Date.now();
}

function isFresh(updatedAt: number, staleTimeMs: number) {
  return now() - updatedAt < staleTimeMs;
}

export function invalidateDashboardCache(prefixes: string[] = []) {
  if (prefixes.length === 0) {
    cache.clear();
  } else {
    for (const key of Array.from(cache.keys())) {
      if (prefixes.some((p) => key.startsWith(p))) cache.delete(key);
    }
  }
  window.dispatchEvent(new CustomEvent("dash:invalidate", { detail: { prefixes } }));
}

export async function prefetchJson<T>(key: string, url: string, init?: RequestInit) {
  if (inflight.has(key)) return inflight.get(key) as Promise<T>;

  const p = fetch(url, {
    ...init,
    headers: { ...(init?.headers ?? {}), "x-dash-prefetch": "1" }
  })
    .then(async (res) => {
      if (!res.ok) throw new HttpError(res.status, `Request failed: ${res.status}`);
      return (await res.json()) as T;
    })
    .then((data) => {
      cache.set(key, { data, updatedAt: now() });
      return data;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, p);
  return p;
}

export function getCached<T>(key: string) {
  return cache.get(key) as CacheEntry<T> | undefined;
}

export function useCachedJson<T>(
  key: string,
  url: string,
  {
    staleTimeMs = 30_000,
    enabled = true,
    init,
    retry401Once = true
  }: { staleTimeMs?: number; enabled?: boolean; init?: RequestInit; retry401Once?: boolean } = {}
) {
  const initial = useMemo(() => getCached<T>(key), [key]);
  const [data, setData] = useState<T | null>(() => initial?.data ?? null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(() => (enabled ? !initial : false));
  const [isRefreshing, setIsRefreshing] = useState(false);

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const initJson = JSON.stringify(init ?? {});
  const fetcher = useMemo(() => {
    return async (background: boolean) => {
      if (!enabledRef.current) return;
      const cached = getCached<T>(key);
      if (cached && isFresh(cached.updatedAt, staleTimeMs)) {
        if (!background) {
          setData(cached.data);
          setIsLoading(false);
        }
        return;
      }

      if (cached) setData(cached.data);
      setError(null);
      setIsLoading(!cached && !background);
      setIsRefreshing(!!cached);

      try {
        let res: T;
        try {
          res = await prefetchJson<T>(key, url, init);
        } catch (e: any) {
          if (retry401Once && e instanceof HttpError && e.status === 401) {
            await new Promise((r) => setTimeout(r, 400));
            res = await prefetchJson<T>(key, url, init);
          } else {
            throw e;
          }
        }
        setData(res);
      } catch (e: any) {
        setError(e?.message || "Gagal memuat data");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, url, staleTimeMs, initJson]);

  useEffect(() => {
    if (!enabled) return;
    void fetcher(false);
  }, [enabled, fetcher]);

  useEffect(() => {
    const onInvalidate = (ev: Event) => {
      const detail = (ev as CustomEvent).detail as { prefixes?: string[] } | undefined;
      const prefixes = detail?.prefixes ?? [];
      if (prefixes.length === 0 || prefixes.some((p) => key.startsWith(p))) {
        void fetcher(true);
      }
    };
    window.addEventListener("dash:invalidate", onInvalidate as any);
    return () => window.removeEventListener("dash:invalidate", onInvalidate as any);
  }, [fetcher, key]);

  return {
    data,
    error,
    isLoading,
    isRefreshing,
    refetch: () => fetcher(false)
  };
}
