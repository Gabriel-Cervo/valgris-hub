import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearRememberedChoice,
  clearSavedAuthSession,
  getOrCreateLocalGmSecret,
  loadRememberedChoice,
  loadRememberedGmSecret,
  loadSavedAuthSession,
  rememberGmSecret,
  saveAuthSession,
  saveRememberedChoice,
} from '../lib/auth';
import type { AuthSession } from '../types';

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const session = { role: 'player', slug: 'mesa', mode: 'local' } as AuthSession;

describe('lib/auth: persistência', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', fakeStorage());
    vi.stubGlobal('sessionStorage', fakeStorage());
  });

  it('sessão salva por aba, só para o mesmo slug', () => {
    saveAuthSession(session);
    expect(loadSavedAuthSession('mesa')).toEqual(session);
    expect(loadSavedAuthSession('outra')).toBeNull();
    clearSavedAuthSession();
    expect(loadSavedAuthSession('mesa')).toBeNull();
  });

  it('escolha e chave do Mestre lembradas neste aparelho', () => {
    saveRememberedChoice({ slug: 'mesa', role: 'dm', sheetId: null });
    expect(loadRememberedChoice('mesa')?.role).toBe('dm');
    expect(loadRememberedChoice('outra')).toBeNull();
    clearRememberedChoice();
    expect(loadRememberedChoice('mesa')).toBeNull();
    rememberGmSecret('mesa', 'abc');
    expect(loadRememberedGmSecret('mesa')).toBe('abc');
  });

  it('chave local é criada uma vez e reaproveitada', () => {
    const first = getOrCreateLocalGmSecret('mesa');
    expect(first).toMatch(/^[0-9a-f]{20}$/);
    expect(getOrCreateLocalGmSecret('mesa')).toBe(first);
  });

  it('sem storage disponível, não lança e usa a chave padrão', () => {
    const broken = () => {
      throw new Error('bloqueado');
    };
    vi.stubGlobal('localStorage', { getItem: broken, setItem: broken, removeItem: broken });
    vi.stubGlobal('sessionStorage', { getItem: broken, setItem: broken, removeItem: broken });
    expect(getOrCreateLocalGmSecret('mesa')).toBe('valgris-mestre');
    expect(() => {
      saveAuthSession(session);
      clearSavedAuthSession();
      clearRememberedChoice();
      rememberGmSecret('mesa', 'abc');
    }).not.toThrow();
    expect(loadSavedAuthSession('mesa')).toBeNull();
    expect(loadRememberedGmSecret('mesa')).toBeNull();
  });
});
