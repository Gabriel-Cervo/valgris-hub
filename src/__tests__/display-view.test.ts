import { describe, expect, it } from 'vitest';
import { buildDisplayModel, isDisplayUrl } from '../lib/display-view';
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
});
