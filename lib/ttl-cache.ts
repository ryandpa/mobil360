type CacheEntry<T> = { value: T; expiresAt: number };

const globalKey = "__m360_ttl_cache__";

function getStore() {
  const g = globalThis as any;
  if (!g[globalKey]) g[globalKey] = new Map<string, CacheEntry<any>>();
  return g[globalKey] as Map<string, CacheEntry<any>>;
}

export function ttlGet<T>(key: string): T | null {
  const store = getStore();
  const hit = store.get(key) as CacheEntry<T> | undefined;
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    store.delete(key);
    return null;
  }
  return hit.value;
}

export function ttlSet<T>(key: string, value: T, ttlMs: number) {
  const store = getStore();
  store.set(key, { value, expiresAt: Date.now() + Math.max(0, ttlMs) });
}

