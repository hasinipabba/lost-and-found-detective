/**
 * Safe browser-only localStorage helpers for tracking user reports,
 * recently viewed items, and offline board caches.
 */

export function readLocalIdList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function prependLocalId(key: string, id: string, maxItems = 20): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const prev = readLocalIdList(key);
    const next = [id, ...prev.filter((item) => item !== id)].slice(0, maxItems);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {}
}

export function readCachedJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeCachedJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
