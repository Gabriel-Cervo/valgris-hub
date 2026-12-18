import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  appendVitalLog,
  clearVitalLog,
  parseRelativeVitalInput,
  readVitalLog,
} from '../lib/vital-log';

describe('vital-log', () => {
  beforeEach(() => {
    const map = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    });
  });

  it('interpreta valores absolutos e relativos (-N, +N) com limites', () => {
    expect(parseRelativeVitalInput('-4', 10, 14)).toBe(6);
    expect(parseRelativeVitalInput('+6', 10, 14)).toBe(14);
    expect(parseRelativeVitalInput('-20', 10, 14)).toBe(0);
    expect(parseRelativeVitalInput('8', 10, 14)).toBe(8);
    expect(parseRelativeVitalInput('invalido', 10, 14)).toBe(10);
  });

  it('registra, filtra por ficha e limpa o log de vitais', () => {
    appendVitalLog({ sheetId: 'pj-1', sheetName: 'Louis', stat: 'PV', from: 12, to: 8 });
    appendVitalLog({ sheetId: 'pj-2', sheetName: 'Claire', stat: 'PD', from: 6, to: 4 });

    expect(readVitalLog()).toHaveLength(2);
    expect(readVitalLog('pj-1')).toHaveLength(1);
    expect(readVitalLog('pj-1')[0].to).toBe(8);

    clearVitalLog('pj-1');
    expect(readVitalLog('pj-1')).toHaveLength(0);
    expect(readVitalLog('pj-2')).toHaveLength(1);
  });
});
