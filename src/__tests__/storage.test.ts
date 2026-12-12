import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readJson, readString, writeJson, writeString } from '../lib/storage';

describe('lib/storage', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    });
  });

  it('lê e grava texto e JSON', () => {
    expect(writeString('a', 'x')).toBe(true);
    expect(readString('a')).toBe('x');
    writeJson('b', { n: 1 });
    expect(readJson('b', null)).toEqual({ n: 1 });
  });
  it('usa o fallback com JSON inválido ou chave ausente', () => {
    localStorage.setItem('c', '{quebrado');
    expect(readJson('c', 7)).toBe(7);
    expect(readJson('nada', 'ok')).toBe('ok');
  });
});
