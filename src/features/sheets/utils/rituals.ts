import type { AbilityEntry, CharacterSheet, PlayerSheetPatch } from '../../../types';

/**
 * Identifica se uma habilidade da ficha representa um ritual conjurável.
 */
export function isRitualAbility(ability: Pick<AbilityEntry, 'source' | 'name'>): boolean {
  if (ability.source === 'ritual') return true;
  return /\britual\b/i.test(ability.name);
}

/**
 * Extrai custo em PD de um ritual (priorizando `costPd`, com fallback para texto "N PD").
 */
export function extractRitualCostPd(ability: Pick<AbilityEntry, 'costPd' | 'desc'>): number {
  if (typeof ability.costPd === 'number' && Number.isFinite(ability.costPd) && ability.costPd > 0) {
    return Math.floor(ability.costPd);
  }
  const match = ability.desc.match(/(\d+)\s*PD\b/i);
  return match ? Number(match[1]) : 0;
}

/**
 * Extrai a DT explícita de um ritual (padrão 7 para 1º círculo).
 */
export function extractRitualDt(text: string | undefined, fallback = 7): number {
  if (!text) return fallback;
  const match = text.match(/\bDT\s*(\d{1,2})\b/i);
  return match ? Number(match[1]) : fallback;
}

/**
 * Calcula o patch operacional ao conjurar um ritual (gastando PD ou PV via Pagar com a Vida).
 */
export function computeRitualSpendPatch(
  sheet: Pick<CharacterSheet, 'pv' | 'pd'>,
  cost: number,
  payWithLife: boolean
): PlayerSheetPatch | null {
  const safeCost = Math.max(0, Math.floor(cost));
  if (safeCost === 0) return null;

  if (payWithLife) {
    return {
      pv: {
        ...sheet.pv,
        current: Math.max(0, sheet.pv.current - safeCost),
      },
    };
  }

  return {
    pd: {
      ...sheet.pd,
      current: Math.max(0, sheet.pd.current - safeCost),
    },
  };
}
