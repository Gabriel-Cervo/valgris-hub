import { describe, expect, it } from 'vitest';
import {
  addThreatToEncounter,
  advanceEncounterPhase,
  applyBatchCombatantHp,
  cycleCombatantRangeBand,
  toggleCombatantCondition,
} from '../features/dm/dm-utils';
import { createInitialCampaignState } from '../lib/seed-campaign';

describe('encounter · dano em lote, duração de condições e faixas narrativas', () => {
  const seed = createInitialCampaignState('teste');
  const threat = seed.dm!.threats[0];

  it('aplica dano cheio, metade e cura em lote', () => {
    let enc = addThreatToEncounter(seed.dm!.encounter, threat, 3);
    const [a, b, c] = enc.combatants;
    enc = applyBatchCombatantHp(
      enc,
      [
        { id: a.id, mode: 'full' },
        { id: b.id, mode: 'half' },
      ],
      7
    );
    expect(enc.combatants[0].pvCurrent).toBe(Math.max(0, a.pvMax - 7));
    expect(enc.combatants[1].pvCurrent).toBe(Math.max(0, b.pvMax - 3));
    expect(enc.combatants[2].pvCurrent).toBe(c.pvMax);

    enc = applyBatchCombatantHp(enc, [{ id: a.id, mode: 'heal' }], 2);
    expect(enc.combatants[0].pvCurrent).toBe(Math.min(a.pvMax, Math.max(0, a.pvMax - 7) + 2));
  });

  it('decrementa duração das condições ao virar a rodada e alterna faixa narrativa', () => {
    let enc = addThreatToEncounter(seed.dm!.encounter, threat, 1);
    const id = enc.combatants[0].id;
    enc = toggleCombatantCondition(enc, id, 'Atordoado', 1);
    expect(enc.combatants[0].conditionDurations?.Atordoado).toBe(1);

    // Geral -> Distância -> Corpo a Corpo -> Nova rodada (Geral)
    enc = advanceEncounterPhase(enc);
    enc = advanceEncounterPhase(enc);
    enc = advanceEncounterPhase(enc);
    expect(enc.round).toBe(2);
    expect(enc.combatants[0].conditionDurations?.Atordoado).toBe(0);

    enc = cycleCombatantRangeBand(enc, id);
    expect(enc.combatants[0].rangeBand).toBe('corpo-a-corpo');
    enc = cycleCombatantRangeBand(enc, id);
    expect(enc.combatants[0].rangeBand).toBe('curto');
  });
});
