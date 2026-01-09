"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type CacheEntry<T> = {
  data: T;
  updatedAt: number;
};

const cache = new Map<string, CacheEntry<any>>();
const inflight = new Map<string, Promise<any>>();
const inflightByUrl = new Map<string, Promise<any>>();

const PREFETCH_CONCURRENCY = 3;
let activePrefetch = 0;
const prefetchQueue: Array<() => void> = [];

class HttpError extends Error {
  status: number;
  url: string;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.url = "";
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

function makeUrlKey(url: string, init?: RequestInit) {
  const method = (init?.method || "GET").toUpperCase();
  if (method !== "GET") return null;
  if (init?.body) return null;
  return `${method}:${url}`;
}

function previewText(text: string, maxLen = 220) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen) + "…";
}

async function readErrorDetail(res: Response) {
  if (process.env.NODE_ENV !== "development") return null;
  try {
    const text = await res.text();
    return text ? previewText(text) : null;
  } catch {
    return null;
  }
}

function enqueuePrefetch<T>(task: () => Promise<T>) {
  return new Promise<T>((resolve, reject) => {
    const run = () => {
      activePrefetch++;
      task()
        .then(resolve, reject)
        .finally(() => {
          activePrefetch--;
          while (activePrefetch < PREFETCH_CONCURRENCY && prefetchQueue.length) {
            const next = prefetchQueue.shift();
            if (next) next();
          }
        });
    };

    if (activePrefetch < PREFETCH_CONCURRENCY) run();
    else prefetchQueue.push(run);
  });
}

async function fetchAndCacheJson<T>(key: string, url: string, init?: RequestInit, opts?: { isPrefetch?: boolean }) {
  const urlKey = makeUrlKey(url, init);
  const existingUrlInflight = urlKey ? inflightByUrl.get(urlKey) : null;
  if (existingUrlInflight) return existingUrlInflight as Promise<T>;

  const requestInit: RequestInit = opts?.isPrefetch
    ? { ...init, headers: { ...(init?.headers ?? {}), "x-dash-prefetch": "1" } }
    : (init ?? {});

  const task = async () => {
    const res = await fetch(url, requestInit);
    if (!res.ok) {
      const detail = await readErrorDetail(res);
      const err = new HttpError(res.status, `Request failed: ${res.status} (${url})${detail ? ` - ${detail}` : ""}`);
      err.url = url;
      throw err;
    }
    const data = (await res.json()) as T;
    cache.set(key, { data, updatedAt: now() });
    return data;
  };

  const p = opts?.isPrefetch ? enqueuePrefetch(task) : task();
  if (urlKey) inflightByUrl.set(urlKey, p as any);
  return p.finally(() => {
    if (urlKey) inflightByUrl.delete(urlKey);
  });
}

export async function prefetchJson<T>(key: string, url: string, init?: RequestInit) {
  if (inflight.has(key)) return inflight.get(key) as Promise<T>;

  const p = fetchAndCacheJson<T>(key, url, init, { isPrefetch: true }).finally(() => {
    inflight.delete(key);
  });

  inflight.set(key, p);
  return p;
}

async function fetchJson<T>(key: string, url: string, init?: RequestInit) {
  if (inflight.has(key)) return inflight.get(key) as Promise<T>;

  const p = fetchAndCacheJson<T>(key, url, init, { isPrefetch: false }).finally(() => {
    inflight.delete(key);
  });

  inflight.set(key, p);
  return p;
}

export function getCached<T>(key: string) {
  return cache.get(key) as CacheEntry<T> | undefined;
}

export function setDashboardCache<T>(key: string, data: T, updatedAt: number = now()) {
  cache.set(key, { data, updatedAt });
}

export function useCachedJson<T>(
  key: string,
  url: string,
  {
    staleTimeMs = 30_000,
    enabled = true,
    init,
    retry401Once = true,
    retryTransientOnce = true
  }: { staleTimeMs?: number; enabled?: boolean; init?: RequestInit; retry401Once?: boolean; retryTransientOnce?: boolean } = {}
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
          res = await fetchJson<T>(key, url, init);
        } catch (e: any) {
          if (retry401Once && e instanceof HttpError && e.status === 401) {
            await new Promise((r) => setTimeout(r, 400));
            res = await fetchJson<T>(key, url, init);
          } else if (retryTransientOnce && e instanceof HttpError && [500, 502, 503, 504].includes(e.status)) {
            await new Promise((r) => setTimeout(r, 300));
            res = await fetchJson<T>(key, url, init);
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
    refetch: () => fetcher(false),
    mutate: (newData: T | null) => setData(newData)
  };
}
