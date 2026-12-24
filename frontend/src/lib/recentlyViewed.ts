import { Product } from '../types';

const RECENT_KEY = 'gamezone_recently_viewed_v1';
const SEARCH_HISTORY_KEY = 'gamezone_search_history_v1';

export function getRecentlyViewed(): Product[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
}

export function addRecentlyViewed(product: Product): void {
  try {
    const prev = getRecentlyViewed().filter((p) => p.id !== product.id);
    const next = [product, ...prev].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function getSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function addSearchHistory(query: string): string[] {
  const clean = query.trim();
  if (!clean) return getSearchHistory();
  try {
    const prev = getSearchHistory().filter((q) => q.toLowerCase() !== clean.toLowerCase());
    const next = [clean, ...prev].slice(0, 6);
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return getSearchHistory();
  }
}

export function clearSearchHistory(): void {
  try {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  } catch {
    // ignore
  }
}
