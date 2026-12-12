import type { CharacterSheet } from '../../../types';

export interface ConditionReminderItem {
  id: string;
  name: string;
  effect: string;
  kind: 'condition' | 'lesion' | 'trauma';
  stepPenalty: number;
}

export interface SheetConditionReminders {
  items: ConditionReminderItem[];
  totalCount: number;
  hasStepPenaltyHint: boolean;
  suggestedStepDelta: number;
}

function detectStepPenaltyFromEffect(effect: string): number {
  const lower = effect.toLowerCase();
  if (/duas\s+reduç(?:ões|oes)\s+de\s+passo|[-–]\s*2\s*passos?/.test(lower)) {
    return -2;
  }
  if (/[-–]\s*1\s*passo|reduç(?:ão|ao)\s+de\s+passo/.test(lower)) {
    return -1;
  }
  return 0;
}

/**
 * Consolida condições, lesões e traumas ativos na ficha para o banner de lembrete do rolador.
 */
export function getSheetConditionReminders(
  sheet: Pick<CharacterSheet, 'conditions' | 'lesions' | 'traumas'>
): SheetConditionReminders {
  const items: ConditionReminderItem[] = [
    ...sheet.conditions.map((c) => ({
      id: c.id,
      name: c.name,
      effect: c.effect,
      kind: 'condition' as const,
      stepPenalty: detectStepPenaltyFromEffect(c.effect),
    })),
    ...sheet.lesions.map((l) => ({
      id: l.id,
      name: l.name,
      effect: l.effect,
      kind: 'lesion' as const,
      stepPenalty: detectStepPenaltyFromEffect(l.effect),
    })),
    ...sheet.traumas.map((t) => ({
      id: t.id,
      name: t.name,
      effect: t.effect,
      kind: 'trauma' as const,
      stepPenalty: detectStepPenaltyFromEffect(t.effect),
    })),
  ];

  const minPenalty = items.reduce((acc, item) => Math.min(acc, item.stepPenalty), 0);

  return {
    items,
    totalCount: items.length,
    hasStepPenaltyHint: minPenalty < 0,
    suggestedStepDelta: minPenalty < 0 ? -1 : 0,
  };
}
