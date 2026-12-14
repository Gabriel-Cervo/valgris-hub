import { describe, expect, it } from 'vitest';
import publicSeed from '../data/public-seed.json';
import { sanitizeCampaignForPlayer, isCardHiddenForPlayer, LOCKED_CASTLE_TITLE, UNKNOWN_CASTLE_TITLE } from '../lib/sanitize';
import { createInitialCampaignState } from '../lib/seed-campaign';
import type { CampaignState } from '../types';

const seed = publicSeed as unknown as CampaignState;

describe('semente pública (build publicado)', () => {
  it('não traz nenhum estado do mestre', () => {
    expect(seed.dm).toBeNull();
    expect(JSON.stringify(seed)).not.toContain('pendingOptions');
    expect(JSON.stringify(seed)).not.toContain('journeySupply');
    expect(seed.hexcrawl).toEqual(sanitizeCampaignForPlayer(createInitialCampaignState()).hexcrawl);
    expect(seed.cards.some((card) => isCardHiddenForPlayer(card))).toBe(false);
  });

  it('esconde as alas trancadas e desconhecidas do castelo, com requisitos e tudo', () => {
    const hidden = seed.castle.nodes.filter((node) => node.status === 'locked' || node.status === 'unknown');
    expect(hidden.length).toBeGreaterThan(0);
    for (const node of hidden) {
      expect(node.title).toBe(node.status === 'unknown' ? UNKNOWN_CASTLE_TITLE : LOCKED_CASTLE_TITLE);
      expect(node.requirements).toBeUndefined();
      expect(node.upkeep).toBeUndefined();
    }
  });

  it('está em dia com o snapshot do vault (rode `npm run seed:public` se falhar)', () => {
    const expected = sanitizeCampaignForPlayer(createInitialCampaignState());
    expect(seed.sheets.map((s) => s.id)).toEqual(expected.sheets.map((s) => s.id));
    expect(seed.cards.map((c) => c.id)).toEqual(expected.cards.map((c) => c.id));
    expect(seed.castle).toEqual(expected.castle);
  });
});
