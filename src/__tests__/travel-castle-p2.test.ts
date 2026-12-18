import { describe, expect, it } from 'vitest';
import { sanitizeCastleForPlayer, sanitizeHexMapForPlayer } from '../lib/sanitize';
import { createInitialCampaignState } from '../lib/seed-campaign';
import { moveParty } from '../lib/travel';

describe('Hexcrawl rastro e Castelo Meta da Base', () => {
  it('moveParty registra o rastro (trail) e sanitização remove hexes ocultos do rastro', () => {
    const state = createInitialCampaignState('teste');
    const origin = state.hexcrawl.partyHex;
    const neighbor = state.hexcrawl.hexes.find(
      (h) => (h.q !== origin.q || h.r !== origin.r) && Math.abs(h.q - origin.q) <= 1 && Math.abs(h.r - origin.r) <= 1
    )!;
    const moved = moveParty(state, { q: neighbor.q, r: neighbor.r }, () => 6);
    expect(moved.hexcrawl.trail?.length).toBeGreaterThanOrEqual(2);
    expect(moved.hexcrawl.trail?.[moved.hexcrawl.trail.length - 1]).toEqual({
      q: neighbor.q,
      r: neighbor.r,
    });

    // Marca destino como hidden e confirma que a visão pública filtra o ponto oculto
    const withHidden = {
      ...moved.hexcrawl,
      hexes: moved.hexcrawl.hexes.map((h) =>
        h.q === neighbor.q && h.r === neighbor.r ? { ...h, visibility: 'hidden' as const } : h
      ),
    };
    const sanitized = sanitizeHexMapForPlayer(withHidden);
    expect(
      sanitized.trail?.some((pt) => pt.q === neighbor.q && pt.r === neighbor.r) ?? false
    ).toBe(false);
  });

  it('sanitização do Castelo oculta goalNodeId quando aponta para ala trancada ou desconhecida', () => {
    const state = createInitialCampaignState('teste');
    const locked = state.castle.nodes.find((n) => n.status === 'locked' || n.status === 'unknown');
    const available = state.castle.nodes.find((n) => n.status === 'available');

    if (locked) {
      const pubLocked = sanitizeCastleForPlayer({ ...state.castle, goalNodeId: locked.id });
      expect(pubLocked.goalNodeId).toBeUndefined();
    }
    if (available) {
      const pubAvail = sanitizeCastleForPlayer({ ...state.castle, goalNodeId: available.id });
      expect(pubAvail.goalNodeId).toBe(available.id);
    }
  });
});
