/**
 * Blocos ```tabela do Obsidian -> tabelas roláveis do Escudo.
 *
 * ```tabela
 * nome: Rumores de estalagem
 * dado: 1d6            (1d4 1d6 1d8 1d10 1d12 1d20 2d6 d66; vazio = lista)
 * categoria: rumores   (opcional)
 * elemento: sangue     (opcional)
 * regiao: pântano      (opcional)
 * 1: Uma criança viu algo no rio.
 * 2-3: O moinho parou de moer.
 * ```
 *
 * Lista simples: cada linha `- texto` vira uma entrada (sorteio, ou 1 a 1 no dado se a contagem bater).
 */
import type { ElementType } from '../../types/cards';
import type { RollTable, RollTableDice, RollTableEntry } from '../../types/dm';
import { assignRanges, diceSize, normalizeDice } from '../roll-tables';
import { normalizeElement, slugify, stripAccents, unquote } from './shared';

const KEY_ALIASES: Record<string, string> = {
  nome: 'nome',
  titulo: 'nome',
  name: 'nome',
  id: 'id',
  dado: 'dado',
  dados: 'dado',
  dice: 'dado',
  categoria: 'categoria',
  tipo: 'categoria',
  elemento: 'elemento',
  regiao: 'regiao',
  terreno: 'regiao',
};

const ENTRY_RE = /^\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*(?::|\.|\)|\||—)\s*(.+?)\s*$/;
const LIST_RE = /^\s*(?:[-*•])\s+(.+?)\s*$/;

export function parseTableBlock(
  blockContent: string,
  options: { sourceFile?: string; fallbackName?: string } = {}
): RollTable | null {
  const lines = blockContent.replace(/\r\n/g, '\n').split('\n');
  const fields: Record<string, string> = {};
  const ranged: RollTableEntry[] = [];
  const listed: string[] = [];
  let last: { kind: 'ranged'; index: number } | { kind: 'list'; index: number } | null = null;

  for (const raw of lines) {
    if (!raw.trim()) continue;
    const isContinuation = /^\s{2,}\S/.test(raw) && last !== null;

    const list = !isContinuation ? raw.match(LIST_RE) : null;
    if (list) {
      listed.push(unquote(list[1]));
      last = { kind: 'list', index: listed.length - 1 };
      continue;
    }

    const ent = !isContinuation ? raw.match(ENTRY_RE) : null;
    if (ent) {
      const min = Number(ent[1]);
      const max = ent[2] !== undefined ? Number(ent[2]) : min;
      ranged.push({ min: Math.min(min, max), max: Math.max(min, max), text: unquote(ent[3]) });
      last = { kind: 'ranged', index: ranged.length - 1 };
      continue;
    }

    if (isContinuation && last) {
      const extra = raw.trim();
      if (last.kind === 'ranged') ranged[last.index].text += ` ${extra}`;
      else listed[last.index] += ` ${extra}`;
      continue;
    }

    const colon = raw.indexOf(':');
    if (colon > 0) {
      const key = KEY_ALIASES[stripAccents(raw.slice(0, colon).trim().toLowerCase())];
      if (key) {
        fields[key] = unquote(raw.slice(colon + 1).trim());
        last = null;
      }
    }
  }

  const name = (fields.nome ?? options.fallbackName ?? '').trim();
  if (!name) return null;
  if (ranged.length === 0 && listed.length === 0) return null;

  let dice: RollTableDice = fields.dado ? normalizeDice(fields.dado) : 'lista';
  let entries: RollTableEntry[];
  if (ranged.length > 0) {
    // Linhas com faixa só valem num dado de verdade
    if (dice === 'lista') dice = inferDice(ranged);
    entries = ranged.sort((a, b) => a.min - b.min);
  } else {
    // Uma linha por número do dado, na ordem; se a contagem não bater, vira sorteio simples
    if (dice !== 'lista' && diceSize(dice) !== listed.length) dice = 'lista';
    entries = assignRanges(listed, dice);
  }

  const elementRaw = fields.elemento?.trim();
  const table: RollTable = {
    id: fields.id?.trim() || `tabela-${slugify(name)}`,
    name,
    dice,
    origin: 'vault',
    entries,
  };
  if (fields.categoria?.trim()) table.category = fields.categoria.trim();
  if (elementRaw) table.element = normalizeElement(elementRaw) as ElementType;
  if (fields.regiao?.trim()) table.region = fields.regiao.trim();
  if (options.sourceFile) table.sourceFile = options.sourceFile;
  return table;
}

/** Escolhe o menor dado que cobre as faixas escritas. */
function inferDice(entries: RollTableEntry[]): RollTableDice {
  const max = Math.max(...entries.map((e) => e.max));
  const min = Math.min(...entries.map((e) => e.min));
  if (min >= 11 && max <= 66) return 'd66';
  if (min >= 2 && max <= 12 && max > 6) return '2d6';
  if (max <= 4) return '1d4';
  if (max <= 6) return '1d6';
  if (max <= 8) return '1d8';
  if (max <= 10) return '1d10';
  if (max <= 12) return '1d12';
  return '1d20';
}

export function extractTablesFromMarkdown(markdown: string, sourceFile?: string): RollTable[] {
  const text = markdown.replace(/\r\n/g, '\n');
  const results: RollTable[] = [];
  const regex = /```tabela[ \t]*\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    // Título do bloco: o último cabeçalho acima dele
    const before = text.slice(0, match.index);
    const headings = before.match(/^#{1,6}\s+(.+)$/gm);
    const heading = headings?.[headings.length - 1]?.replace(/^#{1,6}\s+/, '').trim();
    const parsed = parseTableBlock(match[1], { sourceFile, fallbackName: heading });
    if (parsed) results.push(parsed);
  }
  return results;
}
