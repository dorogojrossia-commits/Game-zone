import { apiFetch } from './api';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const DEFAULT_TTL_MS = 60 * 1000; // 1 minute fresh, stale-while-revalidate

export function getCachedSync<T>(key: string): T | null {
  const mem = memoryCache.get(key);
  if (mem) return mem.data as T;
  try {
    const raw = sessionStorage.getItem(`gz_cache:${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    memoryCache.set(key, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

export async function cachedApiFetch<T>(
  path: string,
  ttlMs = DEFAULT_TTL_MS
): Promise<T> {
  const mem = memoryCache.get(path);
  const now = Date.now();
  if (mem && now - mem.timestamp < ttlMs) {
    return mem.data as T;
  }

  const data = await apiFetch<T>(path);
  const entry: CacheEntry<T> = { data, timestamp: now };
  memoryCache.set(path, entry);
  try {
    sessionStorage.setItem(`gz_cache:${path}`, JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
  return data;
}

export function invalidateApiCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
  } else {
    for (const key of memoryCache.keys()) {
      if (key.startsWith(prefix)) memoryCache.delete(key);
    }
  }
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('gz_cache:')) {
        if (!prefix || k.slice(9).startsWith(prefix)) {
          sessionStorage.removeItem(k);
        }
      }
    }
  } catch {
    // ignore
  }
}
