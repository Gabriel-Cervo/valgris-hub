/** Próxima sessão: data real da mesa, separada do calendário do mundo (`calendar.ts`). */
import type { CampaignState, CharacterSheet, NextSession, SessionRsvp } from '../types';

export const SESSION_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
export const MAX_SESSION_NOTE = 80;

export function isSessionRsvp(value: unknown): value is SessionRsvp {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.at === 'string' && SESSION_DATE_RE.test(v.at) && typeof v.going === 'boolean';
}

/** A data é "hora de parede": sem fuso, igual para quem está à mesa. */
function parseSessionDate(at: string): Date | null {
  if (!SESSION_DATE_RE.test(at)) return null;
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatSessionDate(at: string): string {
  const date = parseSessionDate(at);
  if (!date) return at;
  const day = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `${day}, ${at.slice(11)}`;
}

/** Passou quando o dia da sessão acabou (no próprio dia ela ainda aparece). */
export function isSessionPast(at: string, now: Date = new Date()): boolean {
  const date = parseSessionDate(at);
  if (!date) return true;
  date.setHours(23, 59, 59, 999);
  return date.getTime() < now.getTime();
}

/** `true` vai, `false` não vai, `null` sem resposta para a data marcada. */
export function rsvpFor(sheet: CharacterSheet, next: NextSession): boolean | null {
  const rsvp = sheet.nextSessionRsvp;
  return rsvp && rsvp.at === next.at ? rsvp.going : null;
}

/** Marca (ou, com `null`, desmarca) a próxima sessão. */
export function withNextSession(state: CampaignState, next: NextSession | null): CampaignState {
  const { nextSession: _previous, ...meta } = state.meta;
  if (!next || !SESSION_DATE_RE.test(next.at)) return { ...state, meta };
  const note = next.note?.trim().slice(0, MAX_SESSION_NOTE);
  return { ...state, meta: { ...meta, nextSession: { at: next.at, ...(note ? { note } : {}) } } };
}
