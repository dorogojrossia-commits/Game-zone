interface CacheItem<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, CacheItem<unknown>>();

export function getBackendCache<T>(key: string): T | null {
  const item = store.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    store.delete(key);
    return null;
  }
  return item.value as T;
}

export function setBackendCache<T>(key: string, value: T, ttlMs = 60_000): void {
  if (store.size > 300) {
    const firstKey = store.keys().next().value;
    if (firstKey) store.delete(firstKey);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function clearBackendCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}
