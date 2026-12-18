import { clamp } from './math';
import { readJson, removeKey, writeJson } from './storage';

const VITAL_LOG_KEY = 'valgris-hub:vital-log:v1';
const MAX_ENTRIES = 40;
export const VITAL_LOG_EVENT = 'valgris:vital-log-changed';

export type VitalStatKind = 'PV' | 'PD' | 'PA' | 'Carga' | 'Descanso';

export interface VitalLogEntry {
  id: string;
  sheetId: string;
  sheetName: string;
  stat: VitalStatKind;
  from: number;
  to: number;
  detail?: string;
  at: string;
}

/**
 * Interpreta entrada absoluta ("8") ou relativa ("-5", "+3") para PV/PD/PA.
 * Retorna `current` se o texto for inválido.
 */
export function parseRelativeVitalInput(raw: string, current: number, max: number): number {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return current;
  const upper = max > 0 ? max : 99;
  const relMatch = /^([+-])\s*(\d+)$/.exec(trimmed);
  if (relMatch) {
    const sign = relMatch[1] === '-' ? -1 : 1;
    const delta = Number.parseInt(relMatch[2], 10);
    return clamp(current + sign * delta, 0, upper);
  }
  const absMatch = /^(\d+)$/.exec(trimmed);
  if (absMatch) {
    return clamp(Number.parseInt(absMatch[1], 10), 0, upper);
  }
  return current;
}

export function readVitalLog(sheetId?: string | null): VitalLogEntry[] {
  const all = readJson<VitalLogEntry[]>(VITAL_LOG_KEY, []);
  if (!Array.isArray(all)) return [];
  return sheetId ? all.filter((e) => e.sheetId === sheetId) : all;
}

export function appendVitalLog(entry: Omit<VitalLogEntry, 'id' | 'at'>): VitalLogEntry {
  const full: VitalLogEntry = {
    ...entry,
    id: `vl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
  };
  const next = [full, ...readVitalLog()].slice(0, MAX_ENTRIES);
  writeJson(VITAL_LOG_KEY, next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(VITAL_LOG_EVENT));
  }
  return full;
}

export function clearVitalLog(sheetId?: string | null): void {
  if (!sheetId) {
    removeKey(VITAL_LOG_KEY);
  } else {
    const kept = readVitalLog().filter((e) => e.sheetId !== sheetId);
    writeJson(VITAL_LOG_KEY, kept);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(VITAL_LOG_EVENT));
  }
}
