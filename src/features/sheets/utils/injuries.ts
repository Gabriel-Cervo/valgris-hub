import { clamp } from '../../../lib/math';
import { LESION_TABLE, TIER_BONUS, TRAUMA_TABLE, lookupTableOutcome, rollSingleDie, stepDie, type TableOutcome } from '../../../lib/op2-rules';
import { newId } from '../../../lib/id';
import type { CharacterSheet, ConditionEntry, PlayerSheetPatch } from '../../../types';

/**
 * Rola 1d20 + bônus de Patamar na tabela oficial de Lesões ou Traumas.
 */
export function rollLesionOrTraumaTable(
  kind: 'lesion' | 'trauma',
  tier: CharacterSheet['tier'],
  forcedD20?: number
): {
  d20: number;
  tierBonus: number;
  total: number;
  outcome: TableOutcome;
} {
  const d20 = forcedD20 !== undefined ? clamp(forcedD20, 1, 20) : rollSingleDie(20);
  const tierBonus = TIER_BONUS[tier]?.tableBonus ?? 0;
  const total = d20 + tierBonus;
  const table = kind === 'lesion' ? LESION_TABLE : TRAUMA_TABLE;
  const outcome = lookupTableOutcome(table, total);
  return { d20, tierBonus, total, outcome };
}

/**
 * Gera o `PlayerSheetPatch` para aplicar uma Lesão ou Trauma diretamente na ficha,
 * incluindo efeitos numéricos imediatos previstos no Beta 1.2.
 */
export function buildLesionOrTraumaPatch(
  sheet: CharacterSheet,
  kind: 'lesion' | 'trauma',
  outcome: TableOutcome,
  incrementSceneCounter = true
): PlayerSheetPatch {
  const entry: ConditionEntry = {
    id: newId(kind),
    name: outcome.name,
    category: kind === 'lesion' ? 'lesao' : 'trauma',
    permanent: outcome.severity === 'permanent' || outcome.severity === 'fatal',
    effect: outcome.effect,
  };

  if (kind === 'lesion') {
    const patch: PlayerSheetPatch = {
      lesionTestsInScene: incrementSceneCounter
        ? sheet.lesionTestsInScene + 1
        : sheet.lesionTestsInScene,
    };

    if (outcome.severity !== 'relief') {
      patch.lesions = [...sheet.lesions, entry];
    }

    if (outcome.name === 'Surto de adrenalina') {
      patch.pv = { ...sheet.pv, current: Math.min(sheet.pv.max, sheet.pv.current + 1) };
      patch.status = 'ferido';
    } else if (outcome.name === 'Laceração profunda') {
      const nextMax = Math.max(1, sheet.pv.max - 2);
      patch.pv = { ...sheet.pv, max: nextMax, current: Math.min(sheet.pv.current, nextMax) };
    } else if (outcome.name === 'Morte lenta') {
      patch.pv = { ...sheet.pv, current: Math.max(1, sheet.pv.current) };
      patch.status = 'moribundo';
    } else if (outcome.name === 'Morte súbita') {
      patch.pv = { ...sheet.pv, current: 0 };
      patch.status = 'inativo';
    }

    return patch;
  }

  // Trauma
  const patch: PlayerSheetPatch = {
    traumaTestsInScene: incrementSceneCounter
      ? sheet.traumaTestsInScene + 1
      : sheet.traumaTestsInScene,
  };

  if (outcome.severity !== 'relief') {
    patch.traumas = [...sheet.traumas, entry];
  }

  if (outcome.name === 'Injeção de ânimo') {
    patch.pd = { ...sheet.pd, current: Math.min(sheet.pd.max, sheet.pd.current + 1) };
  } else if (outcome.name === 'Chaga da alma') {
    const nextMax = Math.max(1, sheet.pd.max - 2);
    patch.pd = { ...sheet.pd, max: nextMax, current: Math.min(sheet.pd.current, nextMax) };
  } else if (outcome.name === 'Pânico') {
    patch.dreadDie = sheet.dreadDie ? stepDie(sheet.dreadDie, 1, false) : 'd6';
  } else if (outcome.name === 'Colapso total') {
    patch.pd = { ...sheet.pd, current: 0 };
    patch.status = 'inativo';
  }

  return patch;
}
