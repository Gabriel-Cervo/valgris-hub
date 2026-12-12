import { describe, expect, it } from 'vitest';
import { feedbackRequest, feedbackRows, isFeedbackWhisper, FEEDBACK_HINT } from '../lib/session-feedback';
import { filterWhispersForPlayer } from '../lib/sanitize';
import { buildFeedbackSection } from '../lib/session-summary';
import type { PlayerWhisper } from '../types';

const now = new Date('2026-12-12T22:00:00Z');
const sheets = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));

function request(id: string, sheetId: string, extra: Partial<PlayerWhisper> = {}): PlayerWhisper {
  return {
    ...feedbackRequest(sheetId),
    id,
    createdAt: '2026-12-12T21:00:00Z',
    dismissed: false,
    ...extra,
  };
}

const reply = { star: 'A perseguição', wish: 'Mais castelo', answeredAt: now.toISOString() };
const answered = { dismissed: true, blindRollResult: reply as unknown as PlayerWhisper['blindRollResult'] };

describe('Estrelas e Desejos', () => {
  it('separa o pedido dos outros sussurros', () => {
    expect(isFeedbackWhisper(request('1', 'a'))).toBe(true);
    expect(isFeedbackWhisper({ kind: 'blind_roll', skillHint: 'percepcao' })).toBe(false);
    expect(isFeedbackWhisper({ kind: 'note', skillHint: FEEDBACK_HINT })).toBe(false);
  });

  it('mostra a situação de cada PJ e ignora sessões passadas', () => {
    const rows = feedbackRows(
      [
        request('1', 'a', answered),
        request('2', 'b'),
        request('3', 'c', { dismissed: true }),
        request('4', 'd', { ...answered, createdAt: '2026-12-01T21:00:00Z' }),
      ],
      sheets,
      now
    );
    expect(rows.map((r) => r.status)).toEqual(['answered', 'pending', 'skipped', 'none']);
    expect(rows[0]).toMatchObject({ who: 'A', star: 'A perseguição', wish: 'Mais castelo' });
  });

  it('nunca devolve a resposta ao jogador', () => {
    const list = filterWhispersForPlayer([request('1', 'a', { ...answered, dismissed: false })], 'a');
    expect(list[0].blindRollResult).toBeUndefined();
  });

  it('entra no Resumo da sessão, e some se ninguém respondeu', () => {
    expect(buildFeedbackSection([])).toBeNull();
    const md = buildFeedbackSection([{ who: 'A', star: 'A perseguição', wish: '' }]);
    expect(md).toContain('#### Estrelas e Desejos');
    expect(md).toContain('- **A:** A perseguição');
    expect(md).not.toContain('**Desejos**');
  });
});
