import { clamp } from './math';
/** Espólio em um toque: sorteia um achado e entrega como prata ou carta de item. */
import type { CampaignState, CardData } from '../types';
import { allTables, findTable, TABLE_IDS } from './factory-tables';
import { rollTable, type DieRoller } from './roll-tables';
import { appendLog, newId } from './session-log';

export type LootResult =
  | { kind: 'silver'; amount: number; text: string }
  | { kind: 'item'; title: string; text: string };

export const CASTLE_TARGET = 'castelo';
const MAX_SILVER = 99_999;

const SILVER_RE = /^\s*(\d{1,5})\s+moedas?\s+de\s+prata\b/i;

/** "3 moedas de prata, em uma bolsa" → prata; qualquer outra coisa vira item. */
export function parseLoot(text: string): LootResult {
  const clean = text.trim();
  const m = SILVER_RE.exec(clean);
  if (m) return { kind: 'silver', amount: Number(m[1]), text: clean };
  const title = clean.split(/[,(]/)[0].trim().replace(/^./, (c) => c.toUpperCase()) || clean;
  return { kind: 'item', title: title.slice(0, 60), text: clean };
}

export function rollLoot(
  tables: Parameters<typeof allTables>[0],
  roller?: DieRoller
): LootResult | null {
  const table = findTable(allTables(tables), TABLE_IDS.achados);
  if (!table) return null;
  const { text } = rollTable(table, roller);
  return text ? parseLoot(text) : null;
}

export function lootCard(loot: LootResult, sheetId: string): CardData {
  const item = loot.kind === 'item' ? loot : parseLoot(loot.text);
  return {
    id: newId('item-espolio'),
    tipo: 'item',
    titulo: item.kind === 'item' ? item.title : 'Achado',
    elemento: 'mundano',
    icone: 'sparkles',
    efeito: loot.text,
    tamanho: 'poker',
    visibility: 'public',
    hidden: false,
    ownerSheetId: sheetId,
    custom: true,
    origem: 'espólio',
  };
}

const clampSilver = (n: number) => clamp(Math.round(n), 0, MAX_SILVER);

/** Entrega o achado: prata para um PJ ou para o cofre do Castelo; item vira carta do PJ. */
export function deliverLoot(state: CampaignState, loot: LootResult, target: string): CampaignState {
  if (!state.dm) return state;
  const sheet = state.sheets.find((s) => s.id === target);
  let next: CampaignState;
  let where: string;

  if (loot.kind === 'silver') {
    if (target === CASTLE_TARGET) {
      const total = clampSilver(state.castle.silver + loot.amount);
      next = { ...state, resources: { ...state.resources, silver: total }, castle: { ...state.castle, silver: total } };
      where = 'cofre do Castelo';
    } else if (sheet) {
      next = {
        ...state,
        sheets: state.sheets.map((s) => (s.id === sheet.id ? { ...s, silver: clampSilver((s.silver ?? 0) + loot.amount) } : s)),
      };
      where = sheet.name;
    } else return state;
    return { ...next, dm: appendLog(next.dm!, 'espolio', `${loot.amount} prata para ${where}`) };
  }

  if (!sheet) return state;
  const card = lootCard(loot, sheet.id);
  next = {
    ...state,
    cards: [...state.cards, card],
    sheets: state.sheets.map((s) =>
      s.id === sheet.id ? { ...s, assignedCardIds: [...(s.assignedCardIds ?? []), card.id] } : s
    ),
  };
  return { ...next, dm: appendLog(next.dm!, 'espolio', `${card.titulo} entregue a ${sheet.name}`) };
}
