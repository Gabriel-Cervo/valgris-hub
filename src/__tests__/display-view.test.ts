import { describe, expect, it } from 'vitest';
import { buildDisplayModel, isDisplayUrl, withTableCombat } from '../lib/display-view';
import { sanitizeCampaignForPlayer } from '../lib/sanitize';
import { createInitialCampaignState } from '../lib/seed-campaign';

describe('modo TV (C1)', () => {
  it('reconhece ?view=display', () => {
    expect(isDisplayUrl('?view=display')).toBe(true);
    expect(isDisplayUrl('?aba=mapa')).toBe(false);
  });

  it('o modelo não carrega nada do Mestre', () => {
    const state = createInitialCampaignState();
    const dm = state.dm!;
    state.dm = {
      ...dm,
      sessionNotes: 'NOTA-SECRETA-DO-MESTRE',
      encounter: {
        ...dm.encounter,
        active: true,
        dmNotes: 'ENCONTRO-SECRETO',
        combatants: [
          { id: 'c1', kind: 'threat', refId: 't', name: 'AMEACA-SECRETA', pvCurrent: 5, pvMax: 5, declaredPhase: null, actedThisRound: false, conditions: [] },
        ],
      },
    };
    const model = buildDisplayModel(state);
    const blob = JSON.stringify(model);
    for (const probe of ['NOTA-SECRETA-DO-MESTRE', 'ENCONTRO-SECRETO', 'AMEACA-SECRETA']) expect(blob).not.toContain(probe);
    expect(model.combat).toMatchObject({ foes: 1 });
    expect(buildDisplayModel({ ...state, dm: null }).combat).toBeNull();
  });

  it('a TV de outro aparelho vê a faixa de combate, sem nomes nem notas', () => {
    const state = createInitialCampaignState();
    const dm = state.dm!;
    const active = withTableCombat({
      ...state,
      dm: {
        ...dm,
        encounter: {
          ...dm.encounter,
          active: true,
          round: 3,
          dmNotes: 'ENCONTRO-SECRETO',
          combatants: [
            { id: 'c1', kind: 'threat', refId: 't', name: 'AMEACA-SECRETA', pvCurrent: 5, pvMax: 5, declaredPhase: null, actedThisRound: false, conditions: [] },
          ],
        },
      },
    });
    const pub = sanitizeCampaignForPlayer(active);
    expect(buildDisplayModel(pub).combat).toMatchObject({ round: 3, foes: 1 });
    expect(JSON.stringify(pub.meta)).not.toMatch(/SECRET/);

    const ended = withTableCombat({ ...active, dm: { ...active.dm!, encounter: { ...active.dm!.encounter, active: false } } });
    expect(ended.meta).not.toHaveProperty('tableCombat');
  });

  it('propaga tableDisplay remoto e mantém notas secretas do Castelo sanitizadas', () => {
    const state = createInitialCampaignState();
    state.castle.nodes[0] = { ...state.castle.nodes[0], secretNotes: 'SEGREDO-DA-ALA' };
    state.meta.tableDisplay = {
      curtain: true,
      scene: 'card',
      cardTitle: 'Abadia de Saint-Dié',
      cardSubtitle: 'Nevoeiro espesso',
      showCurtainQr: true,
      overscan: true,
    };
    const model = buildDisplayModel(state);
    expect(model.display).toEqual({
      curtain: true,
      scene: 'card',
      cardTitle: 'Abadia de Saint-Dié',
      cardSubtitle: 'Nevoeiro espesso',
      showCurtainQr: true,
      overscan: true,
    });
    expect(JSON.stringify(model)).not.toContain('SEGREDO-DA-ALA');
  });
});
