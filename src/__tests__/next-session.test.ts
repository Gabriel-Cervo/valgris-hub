import { describe, expect, it } from 'vitest';
import { formatSessionDate, isSessionPast, rsvpFor, withNextSession } from '../lib/next-session';
import { applyPlayerSheetPatch, sanitizeCampaignForPlayer, sanitizePlayerSheetPatch } from '../lib/sanitize';
import { createInitialCampaignState } from '../lib/seed-campaign';

const AT = '2026-12-19T19:30';

describe('próxima sessão', () => {
  it('marca, sobrevive à sanitização e desmarca', () => {
    const state = withNextSession(createInitialCampaignState(), { at: AT, note: '  Na casa de sempre  ' });
    expect(sanitizeCampaignForPlayer(state).meta.nextSession).toEqual({ at: AT, note: 'Na casa de sempre' });
    expect(withNextSession(state, null).meta.nextSession).toBeUndefined();
    expect(withNextSession(state, { at: 'amanhã' }).meta.nextSession).toBeUndefined();
  });

  it('a resposta vale só para a data respondida', () => {
    const sheet = applyPlayerSheetPatch(createInitialCampaignState().sheets[0], {
      nextSessionRsvp: { at: AT, going: false },
    });
    expect(rsvpFor(sheet, { at: AT })).toBe(false);
    expect(rsvpFor(sheet, { at: '2026-12-26T19:30' })).toBeNull();
  });

  it('descarta resposta malformada', () => {
    expect(sanitizePlayerSheetPatch({ nextSessionRsvp: { at: 'x', going: true } })).toEqual({});
    expect(sanitizePlayerSheetPatch({ nextSessionRsvp: { at: AT, going: 'sim' } })).toEqual({});
  });

  it('só passa depois que o dia acaba', () => {
    expect(isSessionPast(AT, new Date('2026-12-19T23:00'))).toBe(false);
    expect(isSessionPast(AT, new Date('2026-12-20T00:01'))).toBe(true);
    expect(formatSessionDate(AT)).toContain('19 de dezembro');
  });
});
