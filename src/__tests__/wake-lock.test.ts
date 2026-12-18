import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isWakeLockSupported, readWakeLockPref, writeWakeLockPref } from '../lib/wake-lock';

describe('wake-lock', () => {
  beforeEach(() => {
    const map = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    });
  });

  it('salva e lê preferência de manter tela ativa', () => {
    expect(readWakeLockPref()).toBe(false);
    writeWakeLockPref(true);
    expect(readWakeLockPref()).toBe(true);
    writeWakeLockPref(false);
    expect(readWakeLockPref()).toBe(false);
  });

  it('detecta suporte a navigator.wakeLock de forma segura', () => {
    vi.stubGlobal('navigator', {});
    expect(isWakeLockSupported()).toBe(false);

    vi.stubGlobal('navigator', {
      wakeLock: { request: vi.fn() },
    });
    expect(isWakeLockSupported()).toBe(true);
  });
});
