/** Estatísticas por PJ a partir do histórico de rolagens e do estado atual da ficha. */
import type { CampaignState, CharacterSheet, RollResult } from '../types';

export interface PcActivity {
  sheetId: string;
  name: string;
  rolls: number;
  /** Rolagens com DT definida */
  tested: number;
  successes: number;
  /** 0 a 100, ou null se nenhuma rolagem teve DT */
  successRate: number | null;
  critSuccess: number;
  critFailure: number;
  highestTotal: number;
  averageTotal: number | null;
  rests: number;
  /** Últimos registros (rolagens e descansos), do mais novo ao mais antigo */
  timeline: RollResult[];
  marks: { lesions: number; traumas: number; conditions: number };
  items: number;
  silver: number;
}

function rollsOf(sheet: CharacterSheet, history: RollResult[]): RollResult[] {
  return history.filter((r) => (r.sheetId ? r.sheetId === sheet.id : r.actorName === sheet.name));
}

export function pcActivity(state: Pick<CampaignState, 'sheets' | 'cards'>, history: RollResult[]): PcActivity[] {
  return state.sheets.map((sheet) => {
    const entries = rollsOf(sheet, history);
    const rolls = entries.filter((r) => r.kind !== 'rest');
    const tested = rolls.filter((r) => typeof r.success === 'boolean');
    const successes = tested.filter((r) => r.success).length;
    const sorted = [...entries].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const owned = new Set(sheet.assignedCardIds ?? []);
    for (const c of state.cards) if (c.ownerSheetId === sheet.id) owned.add(c.id);
    return {
      sheetId: sheet.id,
      name: sheet.name,
      rolls: rolls.length,
      tested: tested.length,
      successes,
      successRate: tested.length > 0 ? Math.round((successes / tested.length) * 100) : null,
      critSuccess: rolls.filter((r) => r.isCritSuccess).length,
      critFailure: rolls.filter((r) => r.isCritFailure).length,
      highestTotal: rolls.reduce((m, r) => Math.max(m, r.total), 0),
      averageTotal: rolls.length > 0 ? Math.round((rolls.reduce((s, r) => s + r.total, 0) / rolls.length) * 10) / 10 : null,
      rests: entries.length - rolls.length,
      timeline: sorted.slice(0, 6),
      marks: { lesions: sheet.lesions.length, traumas: sheet.traumas.length, conditions: sheet.conditions.length },
      items: owned.size,
      silver: sheet.silver ?? 0,
    };
  });
}
