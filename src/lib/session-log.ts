/** Diário da sessão atual: entradas curtas que viram seções do Resumo da sessão. */
import type { DmState, SessionLogEntry, SessionLogKind } from '../types/dm';

export const SESSION_LOG_LIMIT = 400;

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

export function makeLogEntry(kind: SessionLogKind, text: string, now = new Date()): SessionLogEntry {
  return { id: newId('log'), kind, text: text.trim(), at: now.toISOString() };
}

export function appendLog(dm: DmState, kind: SessionLogKind, text: string): DmState {
  if (!text.trim()) return dm;
  const log = [...(dm.sessionLog ?? []), makeLogEntry(kind, text)].slice(-SESSION_LOG_LIMIT);
  return { ...dm, sessionLog: log };
}

export function logOfKind(dm: Pick<DmState, 'sessionLog'> | null | undefined, kind: SessionLogKind): SessionLogEntry[] {
  return (dm?.sessionLog ?? []).filter((e) => e.kind === kind);
}
