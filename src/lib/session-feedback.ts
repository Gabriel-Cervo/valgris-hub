/**
 * Estrelas e Desejos: ao encerrar a sessão, cada jogador manda uma estrela (o que curtiu)
 * e um desejo (o que quer ver mais). Viaja pelo canal privado dos sussurros: o Mestre envia um
 * pedido por PJ (`blind_roll` marcado em `skillHint`) e a resposta volta no campo que só o
 * Mestre lê (`blindRollResult`). Assim nada entra no payload público e o banco não muda.
 */
import type { CharacterSheet, PlayerWhisper, SessionFeedback } from '../types';

export const FEEDBACK_HINT = 'estrela-desejo';
export const FEEDBACK_PROMPT = 'Fim de sessão: deixe uma estrela e um desejo para o Mestre.';
export const FEEDBACK_MAX_LENGTH = 140;

/** Janela da "sessão": as últimas horas antes de agora (cobre virar a meia-noite). */
export const SESSION_WINDOW_HOURS = 16;

export function isFeedbackWhisper(w: Pick<PlayerWhisper, 'kind' | 'skillHint'>): boolean {
  return w.kind === 'blind_roll' && w.skillHint === FEEDBACK_HINT;
}

export function feedbackRequest(targetSheetId: string) {
  return { targetSheetId, kind: 'blind_roll' as const, text: FEEDBACK_PROMPT, skillHint: FEEDBACK_HINT };
}

/** Pedido (ou resposta) desta sessão. */
export function isCurrentSession(w: Pick<PlayerWhisper, 'createdAt'>, now: Date = new Date()): boolean {
  const diff = now.getTime() - new Date(w.createdAt).getTime();
  // Folga negativa: o relógio do servidor pode estar um pouco à frente do aparelho
  return diff >= -300_000 && diff <= SESSION_WINDOW_HOURS * 3_600_000;
}

/** Lê a resposta guardada no sussurro; `null` se ainda não respondeu (ou pulou). */
export function readFeedbackAnswer(w: PlayerWhisper): { star: string; wish: string } | null {
  const raw = w.blindRollResult as unknown as Partial<SessionFeedback> | undefined;
  if (!raw) return null;
  const star = typeof raw.star === 'string' ? raw.star.trim() : '';
  const wish = typeof raw.wish === 'string' ? raw.wish.trim() : '';
  return star || wish ? { star, wish } : null;
}

export type FeedbackStatus = 'none' | 'pending' | 'answered' | 'skipped';

export interface FeedbackRow {
  sheetId: string;
  who: string;
  status: FeedbackStatus;
  star: string;
  wish: string;
}

/** Situação de cada PJ na sessão atual: vale a resposta mais recente; sem resposta, o pedido mais recente. */
export function feedbackRows(
  whispers: readonly PlayerWhisper[],
  sheets: ReadonlyArray<Pick<CharacterSheet, 'id' | 'name'>>,
  now: Date = new Date()
): FeedbackRow[] {
  const recent = whispers
    .filter((w) => isFeedbackWhisper(w) && isCurrentSession(w, now))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return sheets.map((sheet) => {
    const mine = recent.filter((w) => w.targetSheetId === sheet.id);
    const answer = mine.map(readFeedbackAnswer).find((a) => a !== null) ?? null;
    const status: FeedbackStatus = answer
      ? 'answered'
      : mine.length === 0
        ? 'none'
        : mine[0].dismissed
          ? 'skipped'
          : 'pending';
    return { sheetId: sheet.id, who: sheet.name, status, star: answer?.star ?? '', wish: answer?.wish ?? '' };
  });
}
