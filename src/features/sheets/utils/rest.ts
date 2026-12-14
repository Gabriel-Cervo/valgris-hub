import { newId } from '../../../lib/id';
import { clamp } from '../../../lib/math';
import { DIE_SIDES, rollSingleDie } from '../../../lib/op2-rules';
import type { CastleNode, CharacterSheet, DieStep, PlayerSheetPatch, RollResult } from '../../../types';

/** Em campo (estrada), Em estalagem/vila segura e Em Valgris (aplica sozinho as alas ativas). */
export type RestOptionId = 'camp' | 'inn' | 'valgris';

/** Dados de 1d4 do descanso em campo (PV e PD). */
export interface CampRestRolls {
  pv: number;
  pd: number;
}

export interface CastleRestBonuses {
  hasActiveCapela: boolean;
  hasActiveForja: boolean;
  hasActiveCozinha: boolean;
}

/**
 * Detecta instalações ativas do Castelo de Valgris relevantes ao descanso.
 */
export function detectCastleRestBonuses(nodes: readonly CastleNode[]): CastleRestBonuses {
  const hasActive = (keyword: string) =>
    nodes.some((node) => {
      if (node.status !== 'active') return false;
      const haystack = `${node.id} ${node.title}`.toLowerCase();
      return haystack.includes(keyword);
    });

  return {
    hasActiveCapela: hasActive('capela'),
    hasActiveForja: hasActive('forja'),
    hasActiveCozinha: hasActive('cozinha'),
  };
}

export interface RestRecoveryPreview {
  pvBefore: number;
  pvAfter: number;
  pvDelta: number;
  pdBefore: number;
  pdAfter: number;
  pdDelta: number;
  paBefore: number;
  paAfter: number;
  paDelta: number;
  resetsSceneTests: boolean;
  restoresPa: boolean;
}

/**
 * Calcula a recuperação de PV, PD e PA por tipo de descanso (Descanso, Viagem e Economia — Homebrew):
 * - Em campo (acampamento na estrada): +1d4 PV e +1d4 PD (`rolls`; sem rolagem, nada recupera), sem reparo de PA.
 * - Em estalagem ou vila segura: metade do máximo de PV e de PD, sem reparo de PA.
 * - Em Valgris: PV total; PD total com a Capela ativa, senão metade; PA total com a Forja ativa.
 *   As alas ativas do Castelo são detectadas sozinhas (`bonuses`).
 */
export function computeRestRecovery(
  sheet: Pick<CharacterSheet, 'pv' | 'pd' | 'pa' | 'lesionTestsInScene' | 'traumaTestsInScene'>,
  option: RestOptionId,
  bonuses: Pick<CastleRestBonuses, 'hasActiveForja'> & Partial<Pick<CastleRestBonuses, 'hasActiveCapela'>>,
  rolls?: CampRestRolls
): RestRecoveryPreview {
  const halfPv = Math.ceil(Math.max(0, sheet.pv.max) * 0.5);
  const halfPd = Math.ceil(Math.max(0, sheet.pd.max) * 0.5);
  const curPv = Math.max(0, sheet.pv.current);
  const curPd = Math.max(0, sheet.pd.current);

  let pvAfter: number;
  let pdAfter: number;
  if (option === 'camp') {
    pvAfter = Math.min(sheet.pv.max, curPv + (rolls?.pv ?? 0));
    pdAfter = Math.min(sheet.pd.max, curPd + (rolls?.pd ?? 0));
  } else if (option === 'inn') {
    pvAfter = Math.min(sheet.pv.max, curPv + halfPv);
    pdAfter = Math.min(sheet.pd.max, curPd + halfPd);
  } else {
    pvAfter = sheet.pv.max;
    pdAfter = bonuses.hasActiveCapela ? sheet.pd.max : Math.min(sheet.pd.max, curPd + halfPd);
  }

  const restoresPa = option === 'valgris' && bonuses.hasActiveForja && sheet.pa.max > 0;
  const paAfter = restoresPa ? sheet.pa.max : sheet.pa.current;

  return {
    pvBefore: sheet.pv.current,
    pvAfter,
    pvDelta: Math.max(0, pvAfter - sheet.pv.current),
    pdBefore: sheet.pd.current,
    pdAfter,
    pdDelta: Math.max(0, pdAfter - sheet.pd.current),
    paBefore: sheet.pa.current,
    paAfter,
    paDelta: Math.max(0, paAfter - sheet.pa.current),
    resetsSceneTests: sheet.lesionTestsInScene > 0 || sheet.traumaTestsInScene > 0,
    restoresPa,
  };
}

/**
 * Monta o `PlayerSheetPatch` completo de descanso (PV/PD/PA + zera contadores de cena).
 */
export function buildRestSheetPatch(
  sheet: CharacterSheet,
  option: RestOptionId,
  bonuses: Pick<CastleRestBonuses, 'hasActiveForja'> & Partial<Pick<CastleRestBonuses, 'hasActiveCapela'>>,
  rolls?: CampRestRolls
): PlayerSheetPatch {
  const recovery = computeRestRecovery(sheet, option, bonuses, rolls);
  const patch: PlayerSheetPatch = {
    pv: {
      ...sheet.pv,
      current: recovery.pvAfter,
      nonLethal: 0,
    },
    pd: {
      ...sheet.pd,
      current: recovery.pdAfter,
    },
    lesionTestsInScene: 0,
    traumaTestsInScene: 0,
  };

  if (recovery.restoresPa) {
    patch.pa = {
      ...sheet.pa,
      current: recovery.paAfter,
    };
  }

  if (sheet.status === 'ferido' || sheet.status === 'moribundo') {
    if (recovery.pvAfter > sheet.pv.max * 0.5) {
      patch.status = 'ativo';
    } else if (sheet.status === 'moribundo' && recovery.pvAfter > 0) {
      patch.status = 'ferido';
    }
  }

  return patch;
}

const REST_LOG_LABEL: Record<RestOptionId, string> = {
  camp: 'Descanso em campo',
  inn: 'Descanso em estalagem',
  valgris: 'Descanso em Valgris',
};

/**
 * Registro do descanso no histórico da mesa (`kind: 'rest'`), com o que a ficha recuperou.
 * Usa o mesmo caminho das rolagens, então o jogador também consegue gravá-lo.
 */
export function buildRestLogEntry(
  sheet: CharacterSheet,
  option: RestOptionId,
  patch: PlayerSheetPatch,
  now = new Date()
): RollResult {
  const gains = (['pv', 'pd', 'pa'] as const).flatMap((pool) => {
    const delta = (patch[pool]?.current ?? sheet[pool].current) - sheet[pool].current;
    return delta > 0 ? [`+${delta} ${pool.toUpperCase()}`] : [];
  });
  return {
    id: newId('rest'),
    kind: 'rest',
    timestamp: now.toISOString(),
    actorName: sheet.name,
    sheetId: sheet.id,
    label: `${REST_LOG_LABEL[option]} · ${gains.join(', ') || 'sem recuperação'}`,
    dice: [],
    total: 0,
    ra: 0,
    rb: 0,
    isCritSuccess: false,
    isCritFailure: false,
  };
}

export const SUPPLY_DIE_LADDER: readonly DieStep[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'] as const;

export interface SupplyDieRollOutcome {
  die: DieStep;
  rolled: number;
  steppedDown: boolean;
  exhausted: boolean;
  nextDie: DieStep | null;
}

/**
 * Rola o Dado de Suprimento (d20 -> d12 -> d10 -> d8 -> d6 -> d4 -> esgotado).
 * Em resultado 1 ou 2, sinaliza queda de passo.
 */
export function rollSupplyDieCheck(
  currentDie: DieStep,
  forcedRoll?: number
): SupplyDieRollOutcome {
  const normalized: DieStep = SUPPLY_DIE_LADDER.includes(currentDie) ? currentDie : 'd6';
  const sides = DIE_SIDES[normalized];
  const rolled =
    forcedRoll !== undefined
      ? clamp(Math.round(forcedRoll), 1, sides)
      : rollSingleDie(sides);
  const steppedDown = rolled <= 2;

  if (!steppedDown) {
    return {
      die: normalized,
      rolled,
      steppedDown: false,
      exhausted: false,
      nextDie: normalized,
    };
  }

  const idx = SUPPLY_DIE_LADDER.indexOf(normalized);
  if (idx <= 0) {
    return {
      die: normalized,
      rolled,
      steppedDown: true,
      exhausted: true,
      nextDie: null,
    };
  }

  return {
    die: normalized,
    rolled,
    steppedDown: true,
    exhausted: false,
    nextDie: SUPPLY_DIE_LADDER[idx - 1],
  };
}
