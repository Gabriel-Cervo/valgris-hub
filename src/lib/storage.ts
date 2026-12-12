/** Acesso seguro ao localStorage/sessionStorage: nunca lança (modo privado, quota cheia, JSON inválido). */

export type StorageArea = 'local' | 'session';

/** Resolve dentro do try: em alguns navegadores o próprio acesso ao objeto lança. */
function storageFor(area: StorageArea): Storage {
  return area === 'session' ? sessionStorage : localStorage;
}

export function readString(key: string, area: StorageArea = 'local'): string | null {
  try {
    return storageFor(area).getItem(key);
  } catch {
    return null;
  }
}

export function writeString(key: string, value: string, area: StorageArea = 'local'): boolean {
  try {
    storageFor(area).setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string, area: StorageArea = 'local'): void {
  try {
    storageFor(area).removeItem(key);
  } catch {
    // Storage indisponível: não há o que remover
  }
}

export function readJson<T>(key: string, fallback: T, area: StorageArea = 'local'): T {
  const raw = readString(key, area);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown, area: StorageArea = 'local'): boolean {
  return writeString(key, JSON.stringify(value), area);
}
