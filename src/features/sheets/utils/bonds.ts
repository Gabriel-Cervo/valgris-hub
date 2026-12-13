import { clamp } from '../../../lib/math';
import type { CharacterSheet, ClockEntry, RelationEntry } from '../../../types';

export const BOND_CLOCK_PREFIX = 'bond-pips:';
export const BOND_NEGATIVE_PREFIX = 'bond-neg:';
export const MAX_BOND_POINTS = 3;

/**
 * Relação negativa: o bônus vale em ações contra o alvo (agredir), não para ajudar.
 * A marca é uma entrada em `sheet.clocks`, porque o RPC do jogador descarta campos novos
 * dentro de `relations`.
 */
export function isRelationNegative(sheet: CharacterSheet, relationId: string): boolean {
  return sheet.clocks.some((c) => c.id === `${BOND_NEGATIVE_PREFIX}${relationId}`);
}

export function setRelationNegative(
  clocks: ClockEntry[],
  relation: RelationEntry,
  negative: boolean
): ClockEntry[] {
  const markId = `${BOND_NEGATIVE_PREFIX}${relation.id}`;
  const without = clocks.filter((c) => c.id !== markId);
  if (!negative) return without;
  return [
    ...without,
    {
      id: markId,
      title: `Relação negativa: ${relation.target}`,
      kind: 'outro',
      filled: 1,
      total: 1,
    },
  ];
}

/** Apaga pontos gastos e a marca de negativa de uma relação removida. */
export function removeRelationClocks(clocks: ClockEntry[], relationId: string): ClockEntry[] {
  return clocks.filter(
    (c) =>
      c.id !== `${BOND_CLOCK_PREFIX}${relationId}` &&
      c.id !== `${BOND_NEGATIVE_PREFIX}${relationId}`
  );
}

/**
 * Pontos restantes de um vínculo de Relação (0..3), armazenados em `sheet.clocks`
 * para sincronizar tanto pelo Mestre quanto pelo Jogador via `PlayerSheetPatch`.
 */
export function getRelationPointsRemaining(sheet: CharacterSheet, relationId: string): number {
  const clockId = `${BOND_CLOCK_PREFIX}${relationId}`;
  const clock = sheet.clocks.find((c) => c.id === clockId);
  if (!clock) return MAX_BOND_POINTS;
  return clamp(MAX_BOND_POINTS - clock.filled, 0, MAX_BOND_POINTS);
}

export function setRelationPointsRemaining(
  clocks: ClockEntry[],
  relation: RelationEntry,
  remaining: number
): ClockEntry[] {
  const clampedRemaining = clamp(remaining, 0, MAX_BOND_POINTS);
  const spent = MAX_BOND_POINTS - clampedRemaining;
  const clockId = `${BOND_CLOCK_PREFIX}${relation.id}`;
  const without = clocks.filter((c) => c.id !== clockId);
  if (spent === 0) return without;
  return [
    ...without,
    {
      id: clockId,
      title: `Vínculo: ${relation.target}`,
      kind: 'outro',
      filled: spent,
      total: MAX_BOND_POINTS,
    },
  ];
}

export function resetAllRelationPoints(clocks: ClockEntry[]): ClockEntry[] {
  return clocks.filter((c) => !c.id.startsWith(BOND_CLOCK_PREFIX));
}

/**
 * Retorna apenas os relógios pessoais reais (excluindo as entradas internas dos vínculos).
 */
export function getVisiblePersonalClocks(clocks: ClockEntry[]): ClockEntry[] {
  return clocks.filter(
    (c) => !c.id.startsWith(BOND_CLOCK_PREFIX) && !c.id.startsWith(BOND_NEGATIVE_PREFIX)
  );
}
