/**
 * Tabelas roláveis do Mestre (oráculo, nomes, rumores, clima, espólio…).
 * Lógica pura: o sorteio recebe a função de dado, então os testes ficam determinísticos.
 */
import type { RollTable, RollTableDice, RollTableEntry } from '../types/dm';
import { rollSingleDie } from './op2-rules';

export type DieRoller = (sides: number) => number;

export interface TableRollResult {
  /** Número obtido no dado (ou posição, em `lista`) */
  roll: number;
  /** Texto curto da rolagem, como `2d6 = 7` */
  label: string;
  entry: RollTableEntry | null;
  text: string;
}

export function diceRange(dice: RollTableDice, entryCount = 0): { min: number; max: number } {
  switch (dice) {
    case '1d4':
      return { min: 1, max: 4 };
    case '1d6':
      return { min: 1, max: 6 };
    case '1d8':
      return { min: 1, max: 8 };
    case '1d10':
      return { min: 1, max: 10 };
    case '1d12':
      return { min: 1, max: 12 };
    case '1d20':
      return { min: 1, max: 20 };
    case '2d6':
      return { min: 2, max: 12 };
    case 'd66':
      return { min: 11, max: 66 };
    default:
      return { min: 1, max: Math.max(1, entryCount) };
  }
}

export function diceLabel(dice: RollTableDice): string {
  return dice === 'lista' ? 'sorteio' : dice;
}

/** Rola o dado da tabela e devolve o total e o rótulo. `listSize` só vale para `lista`. */
export function rollDice(
  dice: RollTableDice,
  listSize: number,
  roller: DieRoller = rollSingleDie
): { total: number; label: string } {
  switch (dice) {
    case 'lista': {
      const n = roller(Math.max(1, listSize));
      return { total: n, label: `${n} de ${Math.max(1, listSize)}` };
    }
    case '2d6': {
      const a = roller(6);
      const b = roller(6);
      return { total: a + b, label: `2d6 = ${a + b}` };
    }
    case 'd66': {
      const a = roller(6);
      const b = roller(6);
      return { total: a * 10 + b, label: `d66 = ${a}${b}` };
    }
    default: {
      const sides = Number(dice.slice(2));
      const n = roller(sides);
      return { total: n, label: `${dice} = ${n}` };
    }
  }
}

export function findEntry(table: RollTable, roll: number): RollTableEntry | null {
  return table.entries.find((e) => roll >= e.min && roll <= e.max) ?? null;
}

export function rollTable(table: RollTable, roller: DieRoller = rollSingleDie): TableRollResult {
  if (table.entries.length === 0) {
    return { roll: 0, label: '—', entry: null, text: '' };
  }
  const { total, label } = rollDice(table.dice, table.entries.length, roller);
  const entry =
    table.dice === 'lista'
      ? (table.entries[Math.min(table.entries.length, Math.max(1, total)) - 1] ?? null)
      : findEntry(table, total);
  return { roll: total, label, entry, text: entry?.text ?? '' };
}

/** Rola a tabela `count` vezes sem repetir linhas (quando houver o bastante). */
export function rollDistinct(
  table: RollTable,
  count: number,
  roller: DieRoller = rollSingleDie
): TableRollResult[] {
  const out: TableRollResult[] = [];
  const seen = new Set<string>();
  const unique = new Set(table.entries.map((e) => e.text)).size;
  const target = Math.min(count, unique);
  for (let attempts = 0; out.length < target && attempts < 60; attempts++) {
    const r = rollTable(table, roller);
    if (!r.entry || seen.has(r.entry.text)) continue;
    seen.add(r.entry.text);
    out.push(r);
  }
  return out;
}

/** Cria uma tabela a partir de linhas simples (uma entrada por linha). */
export function tableFromLines(
  id: string,
  name: string,
  lines: readonly string[],
  extra: Partial<Omit<RollTable, 'id' | 'name' | 'entries' | 'dice'>> & { dice?: RollTableDice } = {}
): RollTable {
  const clean = lines.map((l) => l.trim()).filter(Boolean);
  const { dice, ...rest } = extra;
  return {
    id,
    name,
    dice: dice ?? 'lista',
    origin: 'custom',
    ...rest,
    entries: assignRanges(clean, dice ?? 'lista'),
  };
}

/**
 * Distribui as linhas pelos números do dado. Se o número de linhas não bater com o dado,
 * a tabela vira `lista` (sorteio simples).
 */
export function assignRanges(
  lines: readonly string[],
  dice: RollTableDice
): RollTableEntry[] {
  const size = diceSize(dice);
  if (dice === 'lista' || size === null || size !== lines.length) {
    return lines.map((text, i) => ({ min: i + 1, max: i + 1, text }));
  }
  const values = diceValues(dice);
  return lines.map((text, i) => ({ min: values[i], max: values[i], text }));
}

function diceValues(dice: RollTableDice): number[] {
  if (dice === 'd66') {
    return [1, 2, 3, 4, 5, 6].flatMap((a) => [1, 2, 3, 4, 5, 6].map((b) => a * 10 + b));
  }
  const { min, max } = diceRange(dice);
  return Array.from({ length: max - min + 1 }, (_, i) => min + i);
}

export function diceSize(dice: RollTableDice): number | null {
  if (dice === 'lista') return null;
  return diceValues(dice).length;
}

/** Números do dado que nenhuma linha cobre (para avisar o Mestre ao editar). */
export function uncoveredRolls(table: RollTable): number[] {
  if (table.dice === 'lista') return [];
  return diceValues(table.dice).filter((n) => !findEntry(table, n));
}

export function normalizeDice(raw: string | undefined): RollTableDice {
  const v = (raw ?? '').trim().toLowerCase().replace(/\s+/g, '');
  if (v === 'd66') return 'd66';
  if (v === 'd4' || v === '1d4') return '1d4';
  if (v === 'd6' || v === '1d6') return '1d6';
  if (v === 'd8' || v === '1d8') return '1d8';
  if (v === 'd10' || v === '1d10') return '1d10';
  if (v === 'd12' || v === '1d12') return '1d12';
  if (v === 'd20' || v === '1d20') return '1d20';
  if (v === '2d6') return '2d6';
  return 'lista';
}

/** Tabela filtrada por categoria/elemento/região (sem acento nem caixa). */
export function tablesMatching(
  tables: readonly RollTable[],
  filter: { category?: string; element?: string; region?: string }
): RollTable[] {
  const norm = (s?: string) =>
    (s ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  return tables.filter((t) => {
    if (filter.category && norm(t.category) !== norm(filter.category)) return false;
    if (filter.element && norm(t.element) !== norm(filter.element)) return false;
    if (filter.region && norm(t.region) !== norm(filter.region)) return false;
    return true;
  });
}
