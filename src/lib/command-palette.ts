import { normalizeSearchText } from './text';
import {
  BookOpen,
  Castle,
  Compass,
  Dices,
  Layers,
  MapPin,
  ScrollText,
  Skull,
  type LucideIcon,
} from 'lucide-react';
import { allTables } from './factory-tables';
import { type ImprovNavRequest } from './improv-nav';
import { diceLabel } from './roll-tables';
import { OP2_QUICK_RULES, type QuickRuleEntry } from './op2-quick-rules';
import { ELEMENTS, parseDieStep } from './op2-rules';
import type { AppTab, CampaignState, CardData, CastleNode, CharacterSheet, DieStep, ElementType, HexTile, PointOfInterestEntry, RollTable, ThreatEntry, UserRole } from '../types';

export type CommandCategory =
  | 'threat'
  | 'poi'
  | 'card'
  | 'hex'
  | 'castle'
  | 'sheet'
  | 'rule'
  | 'improv';
export type CommandCategoryFilter = 'all' | CommandCategory;

export interface CommandPaletteItem {
  id: string;
  category: CommandCategory;
  title: string;
  subtitle: string;
  badge?: string;
  isSecret?: boolean;
  /** Termos de alta prioridade (aliases, tags, elemento, coordenadas, palavras-chave) */
  keywords: string;
  /** Texto secundário pesquisável (efeito, ataques, pistas, notas secretas) */
  body: string;
  targetTab?: AppTab;
  targetTabLabel?: string;
  targetSheetId?: string;
  /** Abre o Improviso do Escudo nesta seção/tabela */
  improv?: ImprovNavRequest;
  payload:
    | { kind: 'threat'; data: ThreatEntry }
    | { kind: 'poi'; data: PointOfInterestEntry }
    | { kind: 'card'; data: CardData; ownerName?: string }
    | { kind: 'hex'; data: HexTile }
    | { kind: 'castle'; data: CastleNode }
    | { kind: 'sheet'; data: CharacterSheet }
    | { kind: 'rule'; data: QuickRuleEntry }
    | { kind: 'improv'; data: { table?: RollTable; tool?: string } };
}

export interface CommandPaletteScoredItem {
  item: CommandPaletteItem;
  score: number;
}

export interface CategoryMeta {
  id: CommandCategory;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  priority: number;
}

export const COMMAND_CATEGORIES: readonly CategoryMeta[] = [
  { id: 'threat', label: 'Ameaças', shortLabel: 'Ameaças', icon: Skull, priority: 1 },
  { id: 'poi', label: 'Desafios & POIs', shortLabel: 'Desafios', icon: MapPin, priority: 2 },
  { id: 'sheet', label: 'Fichas dos PJs', shortLabel: 'PJs', icon: ScrollText, priority: 3 },
  { id: 'rule', label: 'Regras OP2', shortLabel: 'Regras', icon: BookOpen, priority: 4 },
  { id: 'castle', label: 'Alas do Castelo', shortLabel: 'Castelo', icon: Castle, priority: 5 },
  { id: 'hex', label: 'Hexes do Mapa', shortLabel: 'Mapa', icon: Compass, priority: 6 },
  { id: 'card', label: 'Cartas', shortLabel: 'Cartas', icon: Layers, priority: 7 },
  { id: 'improv', label: 'Improviso', shortLabel: 'Improviso', icon: Dices, priority: 8 },
] as const;

export const CATEGORY_MAP: Record<CommandCategory, CategoryMeta> = Object.fromEntries(
  COMMAND_CATEGORIES.map((c) => [c.id, c])
) as Record<CommandCategory, CategoryMeta>;

export const ELEMENT_COLOR_CLASS: Record<ElementType, string> = {
  mundano: 'text-ink-muted',
  sangue: 'text-elem-sangue',
  morte: 'text-elem-morte',
  conhecimento: 'text-elem-conhecimento',
  energia: 'text-elem-energia',
  medo: 'text-elem-medo',
};

const ROLE_LABELS: Record<ThreatEntry['role'], string> = {
  lacaio: 'Lacaio',
  chefe: 'Chefe',
  'forca-invencivel': 'Força Invencível',
  npc: 'NPC',
};

export const HEX_VISIBILITY_LABELS: Record<HexTile['visibility'], string> = {
  hidden: 'Oculto',
  rumored: 'Boato',
  terrain: 'Terreno',
  populated: 'Populado',
};

export const CASTLE_STATUS_LABELS: Record<CastleNode['status'], string> = {
  active: 'Ativa',
  building: 'Em obra',
  available: 'Disponível',
  locked: 'Bloqueada',
  unknown: 'Desconhecida',
};

export const CARD_TYPE_LABELS: Record<CardData['tipo'], string> = {
  item: 'Item',
  condicao: 'Condição',
  ritual: 'Ritual',
  ala: 'Ala',
  boato: 'Boato',
};

const POI_TYPE_LABELS: Record<PointOfInterestEntry['type'], string> = {
  'ponto-de-interesse': 'Ponto de Interesse',
  acesso: 'Desafio de Acesso',
  furtividade: 'Furtividade',
  perseguicao: 'Perseguição',
  'ritual-complexo': 'Ritual Complexo',
};

/** Remove acentos, converte para minúsculas e colapsa espaços para busca instantânea em pt-BR. */
export { normalizeSearchText };

/**
 * Pontua correspondência de subsequência fuzzy dentro de um texto normalizado.
 * Retorna 0 quando os caracteres do token não aparecem em ordem no texto.
 */
function subsequenceScore(token: string, text: string): number {
  if (!token || !text || token.length > text.length) return 0;
  let ti = 0;
  let score = 0;
  let consecutive = 0;

  for (let i = 0; i < text.length && ti < token.length; i++) {
    if (text[i] === token[ti]) {
      ti++;
      consecutive++;
      const atBoundary = i === 0 || text[i - 1] === ' ' || text[i - 1] === '-' || text[i - 1] === '/';
      score += 10 + (consecutive > 1 ? 8 : 0) + (atBoundary ? 14 : 0);
    } else {
      consecutive = 0;
    }
  }

  if (ti < token.length) return 0;
  // Recompensa títulos mais compactos e próximos do tamanho do termo
  const densityBonus = Math.round((token.length / text.length) * 30);
  return score + densityBonus;
}

/**
 * Calcula pontuação fuzzy multi-token para um item da paleta.
 * Retorna 0 se qualquer token da consulta não casar com nenhum campo do item.
 */
export function fuzzyMatchScore(
  rawQuery: string,
  fields: { title: string; subtitle: string; keywords: string; body: string }
): number {
  const query = normalizeSearchText(rawQuery);
  if (!query) return 1;

  const title = normalizeSearchText(fields.title);
  const subtitle = normalizeSearchText(fields.subtitle);
  const keywords = normalizeSearchText(fields.keywords);
  const body = normalizeSearchText(fields.body);

  const tokens = query.split(' ').filter(Boolean);
  if (tokens.length === 0) return 1;

  let totalScore = 0;

  if (title === query) {
    totalScore += 1000;
  } else if (title.startsWith(query)) {
    totalScore += 620;
  } else if (title.includes(query)) {
    totalScore += 380;
  }

  const titleWords = title.split(/[\s\-/|()]+/).filter(Boolean);

  for (const token of tokens) {
    let tokenBest = 0;

    if (title === token) {
      tokenBest = Math.max(tokenBest, 500);
    } else if (titleWords.some((w) => w.startsWith(token))) {
      tokenBest = Math.max(tokenBest, 340);
    } else if (title.includes(token)) {
      tokenBest = Math.max(tokenBest, 230);
    } else {
      const sub = subsequenceScore(token, title);
      if (sub > 0 && token.length >= 2) {
        tokenBest = Math.max(tokenBest, 100 + sub);
      }
    }

    if (keywords.includes(token)) {
      tokenBest = Math.max(tokenBest, 150);
    }
    if (subtitle.includes(token)) {
      tokenBest = Math.max(tokenBest, 120);
    }
    if (body.includes(token)) {
      tokenBest = Math.max(tokenBest, 55);
    }

    if (tokenBest === 0) {
      return 0;
    }

    totalScore += tokenBest;
  }

  return totalScore;
}

/**
 * Indexa todos os registros pesquisáveis da campanha para o Mestre.
 * GARANTIA ANTI-SPOILER: retorna sempre `[]` quando `effectiveRole !== 'dm'`.
 */
export function buildCommandPaletteItems(
  rawState: CampaignState,
  effectiveRole: UserRole
): CommandPaletteItem[] {
  if (effectiveRole !== 'dm') return [];

  const items: CommandPaletteItem[] = [];
  const sheetNameById = new Map(
    rawState.sheets.map((s) => [s.id, s.alias ? `${s.name} (${s.alias})` : s.name])
  );

  // 1. Ameaças / Criaturas (DM-only)
  for (const threat of rawState.dm?.threats ?? []) {
    const elemLabel = ELEMENTS[threat.element]?.label ?? threat.element;
    const roleLabel = ROLE_LABELS[threat.role] ?? threat.role;
    items.push({
      id: `threat:${threat.id}`,
      category: 'threat',
      title: threat.name,
      subtitle: `${elemLabel} · ${roleLabel} · Nível ${threat.level}${threat.caseName ? ` · ${threat.caseName}` : ''}`,
      badge: `PV ${threat.pv}`,
      isSecret: true,
      keywords: [threat.element, elemLabel, threat.role, roleLabel, threat.caseName ?? '', 'ameaca criatura monstro'].join(' '),
      body: [
        threat.skillsText,
        threat.presence,
        threat.description ?? '',
        threat.legend ?? '',
        threat.dmNotes ?? '',
        ...threat.attacks.map((a) => `${a.name} ${a.desc}`),
        ...threat.abilities.map((a) => `${a.name} ${a.desc}`),
        ...threat.anchors.map((a) => `${a.name} ${a.desc}`),
      ].join(' '),
      targetTab: 'dm',
      targetTabLabel: 'Ir para Ferramentas',
      payload: { kind: 'threat', data: threat },
    });
  }

  // 2. Desafios & POIs (DM-only)
  for (const poi of rawState.dm?.challenges ?? []) {
    const typeLabel = POI_TYPE_LABELS[poi.type] ?? poi.type;
    const cluesCount = poi.information.length;
    items.push({
      id: `poi:${poi.id}`,
      category: 'poi',
      title: poi.name,
      subtitle: `${typeLabel}${poi.caseName ? ` · ${poi.caseName}` : ''}${poi.scene ? ` · ${poi.scene}` : ''}`,
      badge: cluesCount > 0 ? `${cluesCount} pista${cluesCount === 1 ? '' : 's'}` : poi.state,
      isSecret: true,
      keywords: [typeLabel, poi.state, poi.caseName ?? '', poi.scene ?? '', poi.skills, 'poi desafio pista'].join(' '),
      body: [
        poi.description,
        poi.solutionPiece ?? '',
        poi.context,
        poi.persistentState ?? '',
        ...poi.information.map((i) => `${i.name} ${i.desc}`),
        ...poi.challenges.map((c) => `${c.name} ${c.desc}`),
        ...poi.resources.map((r) => `${r.name} ${r.desc}`),
      ].join(' '),
      targetTab: 'dm',
      targetTabLabel: 'Ir para Ferramentas',
      payload: { kind: 'poi', data: poi },
    });
  }

  // 3. Fichas dos PJs
  for (const sheet of rawState.sheets) {
    const displayName = sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name;
    items.push({
      id: `sheet:${sheet.id}`,
      category: 'sheet',
      title: displayName,
      subtitle: `${sheet.profile} · ${sheet.vocation} · Nível ${sheet.level}${sheet.playerName ? ` · ${sheet.playerName}` : ''}`,
      badge: `PV ${sheet.pv.current}/${sheet.pv.max} · PD ${sheet.pd.current}/${sheet.pd.max}`,
      isSecret: Boolean(sheet.dmNotes || sheet.secretNotes),
      keywords: [
        sheet.name,
        sheet.alias ?? '',
        sheet.playerName ?? '',
        sheet.profile,
        sheet.vocation,
        sheet.status,
        'pj ficha personagem jogador',
      ].join(' '),
      body: [
        sheet.equipmentNotes,
        sheet.publicNotes,
        sheet.dmNotes ?? '',
        sheet.secretNotes ?? '',
        ...sheet.abilities.map((a) => `${a.name} ${a.desc}`),
        ...sheet.attacks.map((a) => `${a.name} ${a.desc}`),
        ...sheet.conditions.map((c) => `${c.name} ${c.effect}`),
        ...sheet.lesions.map((l) => `${l.name} ${l.effect}`),
        ...sheet.traumas.map((t) => `${t.name} ${t.effect}`),
      ].join(' '),
      targetTab: 'sheets',
      targetTabLabel: 'Ir para Ficha',
      targetSheetId: sheet.id,
      payload: { kind: 'sheet', data: sheet },
    });
  }

  // 4. Regras Rápidas OP2 Beta 1.2 + Homebrew
  for (const rule of OP2_QUICK_RULES) {
    items.push({
      id: `rule:${rule.id}`,
      category: 'rule',
      title: rule.title,
      subtitle: `${rule.source} · ${rule.subtitle}`,
      badge: rule.source === 'Homebrew' ? 'HB' : 'OP2',
      keywords: ['regra regras op2 sistema', rule.source, ...rule.keywords].join(' '),
      body: [
        rule.summary,
        rule.tip ?? '',
        ...rule.rows.map((r) => `${r.label} ${r.value} ${r.note ?? ''}`),
      ].join(' '),
      targetTab: 'dm',
      targetTabLabel: 'Abrir Ferramentas',
      payload: { kind: 'rule', data: rule },
    });
  }

  // 4b. Improviso: ferramentas e tabelas roláveis (fábrica + vault + do Mestre)
  const IMPROV_TOOLS: ReadonlyArray<{ id: string; title: string; subtitle: string; req: ImprovNavRequest; words: string }> = [
    { id: 'npc', title: 'NPC na hora', subtitle: 'Nome, ofício, voz e 4 linhas de roteiro', req: { section: 'npc' }, words: 'npc improviso gerar personagem' },
    { id: 'lugar', title: 'Lugar na hora', subtitle: 'Nome e três detalhes marcantes', req: { section: 'lugar' }, words: 'lugar local improviso gerar' },
    { id: 'segredos', title: 'Segredos e pistas soltos', subtitle: 'Pistas sem cena, reveladas a quem', req: { section: 'segredos' }, words: 'segredo pista flutuante revelar' },
    { id: 'relogios', title: 'Relógios do Mestre', subtitle: 'Contagens privadas fora do combate', req: { section: 'relogios' }, words: 'relogio contagem frente presságio' },
  ];
  for (const tool of IMPROV_TOOLS) {
    items.push({
      id: `improv-tool:${tool.id}`,
      category: 'improv',
      title: tool.title,
      subtitle: tool.subtitle,
      badge: 'Improviso',
      keywords: tool.words,
      body: '',
      targetTab: 'dm',
      targetTabLabel: 'Abrir Improviso',
      improv: tool.req,
      payload: { kind: 'improv', data: { tool: tool.id } },
    });
  }
  for (const table of allTables(rawState.dm?.tables)) {
    items.push({
      id: `improv-table:${table.id}`,
      category: 'improv',
      title: table.name,
      subtitle: `Tabela · ${diceLabel(table.dice)}${table.category ? ` · ${table.category}` : ''}${table.region ? ` · ${table.region}` : ''}`,
      badge: diceLabel(table.dice),
      keywords: ['tabela rolar oraculo improviso sortear', table.category ?? '', table.region ?? '', table.element ?? ''].join(' '),
      body: table.entries.map((e) => e.text).join(' '),
      targetTab: 'dm',
      targetTabLabel: 'Rolar no Improviso',
      improv: { section: 'tabelas', tableId: table.id },
      payload: { kind: 'improv', data: { table } },
    });
  }

  // 5. Alas do Castelo de Valgris
  for (const node of rawState.castle.nodes) {
    const statusLabel = CASTLE_STATUS_LABELS[node.status] ?? node.status;
    items.push({
      id: `castle:${node.id}`,
      category: 'castle',
      title: node.title,
      subtitle: `${statusLabel} · ${node.branch}${node.resident ? ` · ${node.resident}` : ''}`,
      badge: statusLabel,
      isSecret: node.status === 'locked' || node.status === 'unknown' || Boolean(node.secretNotes),
      keywords: [node.subtitle ?? '', node.branch, statusLabel, node.resident ?? '', node.element ?? '', 'castelo valgris ala'].join(' '),
      body: [
        node.description,
        node.benefit,
        node.prepAdvantage,
        node.costText,
        node.secretNotes ?? '',
      ].join(' '),
      targetTab: 'castle',
      targetTabLabel: 'Ir para Castelo',
      payload: { kind: 'castle', data: node },
    });
  }

  // 6. Hexes do Mapa (apenas hexes com título ou título de boato)
  for (const hex of rawState.hexcrawl.hexes) {
    const hasTitle = Boolean(hex.title?.trim());
    const hasRumor = Boolean(hex.rumorTitle?.trim());
    if (!hasTitle && !hasRumor) continue;

    const displayTitle = hasTitle ? hex.title.trim() : hex.rumorTitle!.trim();
    const visLabel = HEX_VISIBILITY_LABELS[hex.visibility] ?? hex.visibility;
    const coordStr = `(${hex.q}, ${hex.r})`;
    items.push({
      id: `hex:${hex.q},${hex.r}`,
      category: 'hex',
      title: displayTitle,
      subtitle: `${visLabel} · Hex ${coordStr} · ${hex.elevationMeters}m${hasTitle && hasRumor ? ` · Boato: ${hex.rumorTitle}` : ''}`,
      badge: coordStr,
      isSecret: hex.visibility !== 'populated' || Boolean(hex.secretNotes),
      keywords: [
        coordStr,
        `${hex.q} ${hex.r}`,
        visLabel,
        hex.visibility,
        hex.rumorTitle ?? '',
        hex.baseTile,
        hex.poiModel ?? '',
        'hex mapa 3d vosges local',
      ].join(' '),
      body: [
        hex.description,
        hex.rumorDescription ?? '',
        hex.secretNotes ?? '',
      ].join(' '),
      targetTab: 'hexcrawl',
      targetTabLabel: 'Ir para o Mapa',
      payload: { kind: 'hex', data: hex },
    });
  }

  // 7. Cartas
  for (const card of rawState.cards) {
    const typeLabel = CARD_TYPE_LABELS[card.tipo] ?? card.tipo;
    const elemLabel = ELEMENTS[card.elemento]?.label ?? card.elemento;
    const ownerName = card.ownerSheetId ? sheetNameById.get(card.ownerSheetId) : undefined;
    const isDmOnly = card.visibility === 'dm_only' || Boolean(card.hidden);
    items.push({
      id: `card:${card.id}`,
      category: 'card',
      title: card.titulo,
      subtitle: `${typeLabel} · ${elemLabel}${ownerName ? ` · ${ownerName}` : ''}${card.custo ? ` · ${card.custo}` : ''}`,
      badge: isDmOnly ? 'Só DM' : typeLabel,
      isSecret: isDmOnly,
      keywords: [
        card.tipo,
        typeLabel,
        card.elemento,
        elemLabel,
        card.subtitulo ?? '',
        card.circulo ?? '',
        ownerName ?? '',
        card.origem ?? '',
        'carta baralho',
      ].join(' '),
      body: [
        card.efeito,
        card.flavor ?? '',
        card.beneficio ?? '',
        card.preparo ?? '',
        card.dt ?? '',
        card.alcance ?? '',
      ].join(' '),
      targetTab: 'cards',
      targetTabLabel: 'Ir para Cartas',
      payload: { kind: 'card', data: card, ownerName },
    });
  }

  return items;
}

/** Filtra por categoria e ordena resultados por pontuação fuzzy (ou prioridade padrão quando vazio). */
export function searchCommandPaletteItems(
  items: readonly CommandPaletteItem[],
  query: string,
  category: CommandCategoryFilter = 'all'
): CommandPaletteScoredItem[] {
  const trimmed = query.trim();
  const matches: CommandPaletteScoredItem[] = [];

  for (const item of items) {
    if (category !== 'all' && item.category !== category) continue;

    if (!trimmed) {
      matches.push({ item, score: 1 });
      continue;
    }

    const score = fuzzyMatchScore(trimmed, {
      title: item.title,
      subtitle: item.subtitle,
      keywords: item.keywords,
      body: item.body,
    });
    if (score > 0) {
      matches.push({ item, score });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const prioDiff = CATEGORY_MAP[a.item.category].priority - CATEGORY_MAP[b.item.category].priority;
    if (prioDiff !== 0) return prioDiff;
    return a.item.title.localeCompare(b.item.title, 'pt-BR');
  });

  return matches;
}

/** Conta quantos itens casam com a consulta em cada categoria (para as pílulas de filtro). */
export function countMatchesByCategory(
  items: readonly CommandPaletteItem[],
  query: string
): Record<CommandCategoryFilter, number> {
  const counts: Record<CommandCategoryFilter, number> = {
    all: 0,
    threat: 0,
    poi: 0,
    sheet: 0,
    rule: 0,
    castle: 0,
    hex: 0,
    card: 0,
    improv: 0,
  };
  const allMatches = searchCommandPaletteItems(items, query, 'all');
  counts.all = allMatches.length;
  for (const m of allMatches) {
    counts[m.item.category] += 1;
  }
  return counts;
}

export type PaletteSlashCommand =
  | { kind: 'note'; text: string }
  | { kind: 'roll'; dice: DieStep[]; dt?: number; raw: string }
  | { kind: 'whisper'; targetSheetId: string; targetName: string; text: string };

/**
 * Interpreta comandos diretos na barra Cmd+K do Mestre:
 * - `/nota <texto>` ou `/n <texto>` -> grava no diário da sessão
 * - `/r d8+d6 [dt 10]` -> rolagem secreta rápida do Mestre
 * - `/sussurro <pj> <texto>` ou `/w <pj> <texto>` -> envia sussurro privado
 */
export function parsePaletteSlashCommand(
  query: string,
  sheets: readonly CharacterSheet[]
): PaletteSlashCommand | null {
  const trimmed = query.trim();
  if (!trimmed.startsWith('/')) return null;

  const noteMatch = /^\/(?:nota|n)\s+(.+)$/i.exec(trimmed);
  if (noteMatch) {
    const text = noteMatch[1].trim();
    return text ? { kind: 'note', text } : null;
  }

  const rollMatch = /^\/(?:rolar|r)\s+(.+)$/i.exec(trimmed);
  if (rollMatch) {
    const raw = rollMatch[1].trim();
    const dtMatch = /\bdt\s*(\d{1,2})\b/i.exec(raw);
    const dt = dtMatch ? Number.parseInt(dtMatch[1], 10) : undefined;
    const diceMatches = raw.match(/\bd(?:4|6|8|10|12|20)\b/gi);
    if (!diceMatches || diceMatches.length === 0) return null;
    const dice = diceMatches.slice(0, 4).map((d) => parseDieStep(d, 'd6'));
    return { kind: 'roll', dice, dt, raw };
  }

  const whisperMatch = /^\/(?:sussurro|s|w)\s+(\S+)\s+(.+)$/i.exec(trimmed);
  if (whisperMatch) {
    const needle = normalizeSearchText(whisperMatch[1]);
    const text = whisperMatch[2].trim();
    if (!needle || !text) return null;
    const target = sheets.find(
      (s) =>
        normalizeSearchText(s.name).includes(needle) ||
        (s.alias && normalizeSearchText(s.alias).includes(needle))
    );
    if (!target) return null;
    return { kind: 'whisper', targetSheetId: target.id, targetName: target.name, text };
  }

  return null;
}
