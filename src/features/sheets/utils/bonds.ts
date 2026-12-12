import { clamp } from '../../../lib/math';
import type { CharacterSheet, ClockEntry, RelationEntry } from '../../../types';

export const BOND_CLOCK_PREFIX = 'bond-pips:';
export const MAX_BOND_POINTS = 3;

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
 * Retorna apenas os relógios pessoais reais (excluindo os relógios internos de pontos de vínculo).
 */
export function getVisiblePersonalClocks(clocks: ClockEntry[]): ClockEntry[] {
  return clocks.filter((c) => !c.id.startsWith(BOND_CLOCK_PREFIX));
}
