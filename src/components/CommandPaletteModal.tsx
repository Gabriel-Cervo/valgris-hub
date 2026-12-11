import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Castle,
  Compass,
  Dices,
  EyeOff,
  Layers,
  MapPin,
  ScrollText,
  Search,
  ShieldAlert,
  Skull,
  X,
  type LucideIcon,
} from 'lucide-react';
import { requestSheetSelection } from '../lib/hotkeys';
import { allTables } from '../lib/factory-tables';
import { requestImprov, type ImprovNavRequest } from '../lib/improv-nav';
import { diceLabel, rollTable, type TableRollResult } from '../lib/roll-tables';
import { OP2_QUICK_RULES, type QuickRuleEntry } from '../lib/op2-quick-rules';
import { ELEMENTS } from '../lib/op2-rules';
import { useCampaign } from '../lib/store';
import type {
  AppTab,
  CampaignState,
  CardData,
  CastleNode,
  CharacterSheet,
  ElementType,
  HexTile,
  PointOfInterestEntry,
  RollTable,
  ThreatEntry,
  UserRole,
} from '../types';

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
  { id: 'hex', label: 'Hexes do Mapa 3D', shortLabel: 'Mapa 3D', icon: Compass, priority: 6 },
  { id: 'card', label: 'Cartas', shortLabel: 'Cartas', icon: Layers, priority: 7 },
  { id: 'improv', label: 'Improviso', shortLabel: 'Improviso', icon: Dices, priority: 8 },
] as const;

const CATEGORY_MAP: Record<CommandCategory, CategoryMeta> = Object.fromEntries(
  COMMAND_CATEGORIES.map((c) => [c.id, c])
) as Record<CommandCategory, CategoryMeta>;

const ELEMENT_COLOR_CLASS: Record<ElementType, string> = {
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

const HEX_VISIBILITY_LABELS: Record<HexTile['visibility'], string> = {
  hidden: 'Oculto',
  rumored: 'Boato',
  terrain: 'Terreno',
  populated: 'Populado',
};

const CASTLE_STATUS_LABELS: Record<CastleNode['status'], string> = {
  active: 'Ativa',
  available: 'Disponível',
  locked: 'Bloqueada',
};

const CARD_TYPE_LABELS: Record<CardData['tipo'], string> = {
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
export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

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
      targetTabLabel: 'Ir para Escudo DM',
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
      targetTabLabel: 'Ir para Escudo DM',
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
      targetTabLabel: 'Abrir Escudo DM',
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
      isSecret: node.status === 'locked' || Boolean(node.secretNotes),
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

  // 6. Hexes do Mapa 3D (apenas hexes com título ou título de boato)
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
      targetTabLabel: 'Ir para Mapa 3D',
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

// ── Quick Peek Renderer ──────────────────────────────────────────────────────

const SecretBox: React.FC<{ label?: string; text: string }> = ({
  label = 'Segredo do Mestre',
  text,
}) => (
  <div className="border-[2px] border-dashed border-z-app2 bg-z-black px-3.5 py-2.5">
    <div className="mb-1 flex items-center gap-1.5 font-anton text-[14px] text-z-app2">
      <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </div>
    <p className="whitespace-pre-line text-[14px] leading-relaxed text-z-ink2">{text}</p>
  </div>
);

const QuickPeekSection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section className="space-y-2">
    <h4 className="border-b-[2px] border-z-rule pb-1 font-anton text-[14px] text-z-app">
      {title}
    </h4>
    {children}
  </section>
);

const ImprovTablePeek: React.FC<{ table: RollTable }> = ({ table }) => {
  const [result, setResult] = useState<TableRollResult | null>(null);
  useEffect(() => setResult(null), [table.id]);
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => setResult(rollTable(table))} className="z-btn-primary ctl-md gap-2">
        <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
        {result ? 'Rerrolar' : 'Rolar aqui'}
      </button>
      {result?.entry ? (
        <div role="status" className="border-l-[6px] border-z-app bg-z-black px-3.5 py-2.5">
          <span className="z-tag tabular-nums">{result.label}</span>
          <p className="mt-2 font-typewriter text-[16px] leading-snug text-z-paper">{result.text}</p>
        </div>
      ) : null}
      <ol className="divide-y divide-z-rule border-y-2 border-z-rule">
        {table.entries.map((e, i) => (
          <li key={`${e.min}-${i}`} className="flex gap-3 py-1.5 font-typewriter text-[13px] text-z-ink2">
            <span className="w-12 shrink-0 tabular-nums text-z-ink3">
              {table.dice === 'lista' ? i + 1 : e.min === e.max ? e.min : `${e.min}–${e.max}`}
            </span>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

const QuickPeekContent: React.FC<{ item: CommandPaletteItem }> = ({ item }) => {
  const { payload } = item;

  switch (payload.kind) {
    case 'threat': {
      const t = payload.data;
      const elem = ELEMENTS[t.element];
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PV</div>
              <div className="font-display text-[18px] font-semibold tabular-nums text-ink">{t.pv}</div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">RD</div>
              <div className="font-display text-[18px] font-semibold tabular-nums text-ink">{t.rd || '0'}</div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">Elemento</div>
              <div className={`font-ui text-[14px] font-semibold ${ELEMENT_COLOR_CLASS[t.element]}`}>
                {elem?.label ?? t.element}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 border border-line-subtle bg-surface/80 px-3 py-2 text-[13px] tabular-nums">
            <span>
              <strong className="font-semibold text-ink">FÍS</strong>{' '}
              <span className="text-ink-secondary">{t.attributes.fisico}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">MEN</strong>{' '}
              <span className="text-ink-secondary">{t.attributes.mente}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">EMO</strong>{' '}
              <span className="text-ink-secondary">{t.attributes.emocao}</span>
            </span>
            {t.presence ? (
              <span className="text-valgris-bright">
                <strong className="font-semibold">Presença:</strong> {t.presence}
              </span>
            ) : null}
          </div>

          {t.skillsText ? (
            <p className="text-[14px] leading-relaxed text-ink-secondary">
              <strong className="font-semibold text-ink">Perícias:</strong> {t.skillsText}
            </p>
          ) : null}

          {t.immunities && t.immunities !== '—' ? (
            <p className="text-[13px] text-ink-secondary">
              <strong className="font-semibold text-ink">Imunidades:</strong> {t.immunities}
            </p>
          ) : null}
          {t.oppression ? (
            <p className="text-[13px] text-brass">
              <strong className="font-semibold">Opressão:</strong> {t.oppression}
            </p>
          ) : null}

          {t.attacks.length > 0 ? (
            <QuickPeekSection title="Ataques">
              <ul className="space-y-2">
                {t.attacks.map((atk, idx) => (
                  <li
                    key={`${atk.name}-${idx}`}
                    className="border border-line-subtle bg-void/70 px-3 py-2"
                  >
                    <div className="font-ui text-[14px] font-semibold text-ink">{atk.name}</div>
                    <p className="mt-0.5 text-[14px] leading-snug text-ink-secondary">{atk.desc}</p>
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {t.abilities.length > 0 ? (
            <QuickPeekSection title="Habilidades">
              <ul className="space-y-1.5">
                {t.abilities.map((ab, idx) => (
                  <li key={`${ab.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">{ab.name}:</strong> {ab.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {t.anchors.length > 0 ? (
            <QuickPeekSection title="Âncoras & Enigma">
              <ul className="space-y-1.5">
                {t.anchors.map((anc, idx) => (
                  <li key={`${anc.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-brass">{anc.name}:</strong> {anc.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {t.dmNotes ? <SecretBox label="Notas do Mestre" text={t.dmNotes} /> : null}
        </div>
      );
    }

    case 'poi': {
      const p = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="border border-line bg-void px-2.5 py-0.5 font-ui font-medium text-ink">
              Estado: {p.state || '—'}
            </span>
            {p.skills ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 text-ink-secondary">
                Perícias: {p.skills}
              </span>
            ) : null}
          </div>

          {p.description ? (
            <p className="text-[14px] leading-relaxed text-ink-secondary">{p.description}</p>
          ) : null}

          {p.solutionPiece ? (
            <div className="border border-line bg-surface/80 px-3 py-2 text-[14px]">
              <strong className="font-semibold text-ink">Peça da solução:</strong>{' '}
              <span className="text-ink-secondary">{p.solutionPiece}</span>
            </div>
          ) : null}

          {p.information.length > 0 ? (
            <QuickPeekSection title={`Pistas (${p.information.length})`}>
              <ul className="space-y-2">
                {p.information.map((info, idx) => (
                  <li
                    key={`${info.name}-${idx}`}
                    className="border border-line-subtle bg-void/70 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui text-[13px] font-semibold tabular-nums text-ink">
                        {info.name}
                      </span>
                      <span
                        className={`font-ui text-[13px] ${
                          info.revealed ? 'text-[#4E9F6E]' : 'text-ink-muted'
                        }`}
                      >
                        {info.revealed ? 'Revelada' : 'Oculta'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[14px] leading-snug text-ink-secondary">{info.desc}</p>
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {p.challenges.length > 0 ? (
            <QuickPeekSection title="Desafios">
              <ul className="space-y-1.5">
                {p.challenges.map((ch, idx) => (
                  <li key={`${ch.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">{ch.name}:</strong> {ch.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {p.resources.length > 0 ? (
            <QuickPeekSection title="Recursos">
              <ul className="space-y-1.5">
                {p.resources.map((res, idx) => (
                  <li key={`${res.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">{res.name}</strong>{' '}
                    <span className="text-[13px] text-ink-muted">
                      ({res.taken ? 'pego' : 'disponível'})
                    </span>
                    : {res.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {p.context ? <SecretBox label="Contexto do Mestre" text={p.context} /> : null}
        </div>
      );
    }

    case 'card': {
      const c = payload.data;
      const elem = ELEMENTS[c.elemento];
      const isPdCost = Boolean(c.custo && /pd/i.test(c.custo));
      const isDmOnly = c.visibility === 'dm_only' || Boolean(c.hidden);

      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="border border-line bg-void px-2.5 py-0.5 font-ui font-medium text-ink">
              {CARD_TYPE_LABELS[c.tipo] ?? c.tipo}
            </span>
            <span
              className={`border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui font-medium ${ELEMENT_COLOR_CLASS[c.elemento]}`}
            >
              {elem?.label ?? c.elemento}
            </span>
            {c.custo ? (
              <span
                className={`border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui font-semibold tabular-nums ${
                  isPdCost ? 'text-valgris-bright' : 'text-ink'
                }`}
              >
                {c.custo}
              </span>
            ) : null}
            {typeof c.cargas === 'number' ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui tabular-nums text-ink-secondary">
                Cargas: {Math.max(0, c.cargas - (c.cargasUsadas ?? 0))}/{c.cargas}
              </span>
            ) : c.cargas === 'unico' ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
                Uso único
              </span>
            ) : null}
            {isDmOnly ? (
              <span className="border border-brass-line bg-brass-wash px-2.5 py-0.5 font-ui font-semibold text-brass">
                Só DM
              </span>
            ) : null}
          </div>

          {payload.ownerName ? (
            <p className="text-[13px] text-ink-muted">
              Portador: <strong className="font-semibold text-ink">{payload.ownerName}</strong>
            </p>
          ) : null}

          {c.subtitulo ? (
            <p className="font-ui text-[14px] font-medium text-ink-muted">{c.subtitulo}</p>
          ) : null}

          {c.circulo || c.execucao || c.alcance || c.duracao || c.dt ? (
            <div className="grid grid-cols-2 gap-2 border border-line-subtle bg-void/70 px-3 py-2.5 text-[13px] tabular-nums">
              {c.circulo ? (
                <div>
                  <span className="text-ink-muted">Círculo: </span>
                  <span className="font-medium text-ink">{c.circulo}</span>
                </div>
              ) : null}
              {c.dt ? (
                <div>
                  <span className="text-ink-muted">DT: </span>
                  <span className="font-medium text-ink">{c.dt}</span>
                </div>
              ) : null}
              {c.execucao ? (
                <div>
                  <span className="text-ink-muted">Execução: </span>
                  <span className="font-medium text-ink">{c.execucao}</span>
                </div>
              ) : null}
              {c.alcance ? (
                <div>
                  <span className="text-ink-muted">Alcance: </span>
                  <span className="font-medium text-ink">{c.alcance}</span>
                </div>
              ) : null}
              {c.duracao ? (
                <div className="col-span-2">
                  <span className="text-ink-muted">Duração: </span>
                  <span className="font-medium text-ink">{c.duracao}</span>
                </div>
              ) : null}
            </div>
          ) : null}

          <QuickPeekSection title="Efeito">
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-ink-secondary">
              {c.efeito}
            </p>
          </QuickPeekSection>

          {c.beneficio ? (
            <QuickPeekSection title="Benefício na Base">
              <p className="text-[14px] leading-relaxed text-ink-secondary">{c.beneficio}</p>
            </QuickPeekSection>
          ) : null}

          {c.preparo ? (
            <QuickPeekSection title="Vantagem de Preparo">
              <p className="text-[14px] leading-relaxed text-ink-secondary">{c.preparo}</p>
            </QuickPeekSection>
          ) : null}

          {c.flavor ? (
            <p className="border-l-2 border-z-rule pl-3 font-typewriter text-[14px] italic leading-relaxed text-z-ink3">
              {c.flavor}
            </p>
          ) : null}
        </div>
      );
    }

    case 'hex': {
      const h = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px] tabular-nums">
            <span className="border border-line bg-void px-2.5 py-0.5 font-ui font-medium text-ink">
              Hex ({h.q}, {h.r})
            </span>
            <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
              Visibilidade: {HEX_VISIBILITY_LABELS[h.visibility]}
            </span>
            <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
              Altitude: {h.elevationMeters} m
            </span>
          </div>

          {h.title ? (
            <QuickPeekSection title="Local (Populado)">
              <p className="font-ui text-[14px] font-semibold text-ink">{h.title}</p>
              {h.description ? (
                <p className="text-[14px] leading-relaxed text-ink-secondary">{h.description}</p>
              ) : null}
            </QuickPeekSection>
          ) : null}

          {h.rumorTitle || h.rumorDescription ? (
            <QuickPeekSection title="Boato Conhecido">
              {h.rumorTitle ? (
                <p className="font-ui text-[14px] font-semibold text-ink">{h.rumorTitle}</p>
              ) : null}
              {h.rumorDescription ? (
                <p className="text-[14px] leading-relaxed text-ink-secondary">
                  {h.rumorDescription}
                </p>
              ) : null}
            </QuickPeekSection>
          ) : null}

          {h.secretNotes ? (
            <SecretBox label="Notas Secretas do Hex" text={h.secretNotes} />
          ) : (
            <p className="text-[13px] text-ink-muted">Sem notas secretas registradas para este hex.</p>
          )}
        </div>
      );
    }

    case 'castle': {
      const n = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span
              className={`border px-2.5 py-0.5 font-ui font-semibold ${
                n.status === 'active'
                  ? 'border-[#4E9F6E]/50 bg-[#4E9F6E]/15 text-[#4E9F6E]'
                  : n.status === 'available'
                    ? 'border-valgris-line bg-valgris-wash text-valgris-bright'
                    : 'border-brass-line bg-brass-wash text-brass'
              }`}
            >
              {CASTLE_STATUS_LABELS[n.status]}
            </span>
            <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
              Ramo: {n.branch}
            </span>
            {n.costText ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui tabular-nums text-brass">
                {n.costText}
              </span>
            ) : null}
          </div>

          {n.resident ? (
            <p className="text-[14px] text-ink-secondary">
              <strong className="font-semibold text-ink">Residente:</strong> {n.resident}
            </p>
          ) : null}

          {n.description ? (
            <p className="text-[14px] leading-relaxed text-ink-secondary">{n.description}</p>
          ) : null}

          {n.benefit ? (
            <QuickPeekSection title="Benefício Permanente">
              <p className="text-[14px] leading-relaxed text-ink-secondary">{n.benefit}</p>
            </QuickPeekSection>
          ) : null}

          {n.prepAdvantage ? (
            <QuickPeekSection title="Vantagem de Preparação (1×/jornada)">
              <p className="text-[14px] leading-relaxed text-valgris-bright">{n.prepAdvantage}</p>
            </QuickPeekSection>
          ) : null}

          {n.secretNotes ? <SecretBox label="Segredos da Ala" text={n.secretNotes} /> : null}
        </div>
      );
    }

    case 'sheet': {
      const s = payload.data;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PV</div>
              <div
                className={`font-display text-[18px] font-semibold ${
                  s.pv.current === 0 ? 'text-crimson-text' : 'text-ink'
                }`}
              >
                {s.pv.current}/{s.pv.max}
              </div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PD</div>
              <div className="font-display text-[18px] font-semibold text-valgris-bright">
                {s.pd.current}/{s.pd.max}
              </div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PA</div>
              <div className="font-display text-[18px] font-semibold text-ink">
                {s.pa.current}/{s.pa.max}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 border border-line-subtle bg-surface/80 px-3 py-2 text-[13px] tabular-nums">
            <span>
              <strong className="font-semibold text-ink">FÍS</strong>{' '}
              <span className="text-ink-secondary">{s.attributes.fisico}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">MEN</strong>{' '}
              <span className="text-ink-secondary">{s.attributes.mente}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">EMO</strong>{' '}
              <span className="text-ink-secondary">{s.attributes.emocao}</span>
            </span>
            {s.dreadDie ? (
              <span className="font-semibold text-crimson-text">Pavor: {s.dreadDie}</span>
            ) : null}
          </div>

          {s.conditions.length > 0 || s.lesions.length > 0 || s.traumas.length > 0 ? (
            <QuickPeekSection title="Condições, Lesões & Traumas">
              <ul className="space-y-1.5">
                {[...s.conditions, ...s.lesions, ...s.traumas].map((entry) => (
                  <li key={entry.id} className="text-[14px] leading-snug text-ink-secondary">
                    <strong className="font-semibold text-crimson-text">{entry.name}:</strong>{' '}
                    {entry.effect}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {s.attacks.length > 0 ? (
            <QuickPeekSection title="Ataques">
              <ul className="space-y-1.5">
                {s.attacks.map((atk) => (
                  <li key={atk.id} className="text-[14px] leading-snug text-ink-secondary">
                    <strong className="font-semibold text-ink">{atk.name}</strong>{' '}
                    <span className="font-ui text-[13px] text-ink-muted">
                      ({atk.damageFormula})
                    </span>
                    {atk.desc ? ` — ${atk.desc}` : ''}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {s.dmNotes ? <SecretBox label="Notas do DM sobre o PJ" text={s.dmNotes} /> : null}
          {s.secretNotes ? <SecretBox label="Segredo do PJ" text={s.secretNotes} /> : null}
        </div>
      );
    }

    case 'improv': {
      const { table, tool } = payload.data;
      if (!table) {
        return (
          <p className="font-typewriter text-[14px] leading-relaxed text-z-ink2">
            {tool === 'relogios'
              ? 'Contagens privadas do Mestre, com presságio sugerido a cada marca. Enter abre no Escudo.'
              : 'Enter abre esta ferramenta na aba Improviso do Escudo.'}
          </p>
        );
      }
      return <ImprovTablePeek table={table} />;
    }

    case 'rule': {
      const r = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[13px]">
            <span
              className={`border px-2.5 py-0.5 font-ui font-semibold ${
                r.source === 'Homebrew'
                  ? 'border-brass-line bg-brass-wash text-brass'
                  : 'border-line bg-void text-ink'
              }`}
            >
              {r.source}
            </span>
          </div>

          <p className="text-[14px] leading-relaxed text-ink-secondary">{r.summary}</p>

          <dl className="divide-y divide-line-subtle border border-line-subtle bg-void/70">
            {r.rows.map((row) => (
              <div key={row.label} className="px-3.5 py-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <dt className="font-ui text-[14px] font-semibold text-ink">{row.label}</dt>
                  <dd className="font-ui text-[13px] font-semibold tabular-nums text-valgris-bright">
                    {row.value}
                  </dd>
                </div>
                {row.note ? (
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">{row.note}</p>
                ) : null}
              </div>
            ))}
          </dl>

          {r.tip ? (
            <p className="border-l-2 border-brass-line pl-3 text-[13px] leading-relaxed text-ink-muted">
              {r.tip}
            </p>
          ) : null}
        </div>
      );
    }
  }
};

// ── Modal Principal ──────────────────────────────────────────────────────────

export interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTab: (tab: AppTab) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onSelectTab,
}) => {
  const { rawState, effectiveRole } = useCampaign();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CommandCategoryFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileShowPreview, setMobileShowPreview] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const activeOptionRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isDmActive = effectiveRole === 'dm';

  const allItems = useMemo(
    () => (isDmActive && open ? buildCommandPaletteItems(rawState, effectiveRole) : []),
    [rawState, effectiveRole, isDmActive, open]
  );

  const results = useMemo(
    () => searchCommandPaletteItems(allItems, query, category),
    [allItems, query, category]
  );

  const counts = useMemo(() => countMatchesByCategory(allItems, query), [allItems, query]);

  const clampedIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : -1;
  const selectedItem = clampedIndex >= 0 ? results[clampedIndex].item : null;

  // Foca a busca ao abrir e devolve o foco ao elemento anterior ao fechar
  useEffect(() => {
    if (!open || !isDmActive) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery('');
    setCategory('all');
    setActiveIndex(0);
    setMobileShowPreview(false);

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      previousFocusRef.current?.focus?.();
    };
  }, [open, isDmActive]);

  // Mantém item selecionado visível na lista ao usar setas
  useEffect(() => {
    activeOptionRef.current?.scrollIntoView({ block: 'nearest' });
  }, [clampedIndex]);

  const handleNavigateToItem = useCallback(
    (item: CommandPaletteItem | null) => {
      if (!item?.targetTab) return;
      if (item.targetSheetId) {
        requestSheetSelection(item.targetSheetId);
      }
      if (item.improv) {
        requestImprov(item.improv);
      }
      onSelectTab(item.targetTab);
      onClose();
    },
    [onSelectTab, onClose]
  );

  // Atalhos de teclado dentro da paleta
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => (prev + 1) % results.length);
        }
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
        }
        return;
      }

      if (e.key === 'Enter' && document.activeElement === inputRef.current && selectedItem) {
        e.preventDefault();
        handleNavigateToItem(selectedItem);
      }
    },
    [onClose, results.length, selectedItem, handleNavigateToItem]
  );

  // BLOQUEIO ANTI-SPOILER: jamais renderiza para jogador ou DM em modo prévia
  if (!open || !isDmActive) return null;

  const modalContent = (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/85 p-3 pt-[4dvh] sm:p-6 sm:pt-[7dvh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cmd-palette-title"
        onKeyDown={handleKeyDown}
        className="z-panel z-panel--shadow flex h-[min(86dvh,700px)] w-full max-w-5xl flex-col overflow-hidden text-z-paper"
      >
        <h2 id="cmd-palette-title" className="sr-only">
          Paleta de comandos do Mestre
        </h2>

        {/* Barra de busca */}
        <div className="flex items-center gap-3 border-b-[3px] border-z-rule px-4 py-3 sm:px-5">
          <Search className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              setMobileShowPreview(false);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-palette-listbox"
            aria-activedescendant={selectedItem ? `cmd-opt-${selectedItem.id}` : undefined}
            aria-label="Buscar ameaças, POIs, cartas, hexes, alas, PJs ou regras OP2"
            placeholder="Buscar ameaças, POIs, cartas, hexes, alas, PJs ou regras OP2…"
            className="min-w-0 flex-1 bg-transparent font-typewriter text-[16px] text-z-paper placeholder:text-z-ink3 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="z-btn-ghost ctl-sm"
              aria-label="Limpar busca"
            >
              Limpar
            </button>
          ) : null}
          <span className="z-tag z-tag--pink hidden text-[13px] sm:inline-flex sm:items-center sm:gap-1">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Só DM</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar paleta (Esc)"
            className="z-btn-ghost inline-flex h-8 w-8 items-center justify-center p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filtros por categoria */}
        <div
          role="tablist"
          aria-label="Filtrar por categoria"
          className="scroll-strip flex items-center gap-1.5 overflow-x-auto border-b-[2px] border-z-rule bg-z-black px-4 py-2 sm:px-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => {
              setCategory('all');
              setActiveIndex(0);
            }}
            className={`z-btn ctl-sm shrink-0 tabular-nums ${
              category === 'all' ? 'is-active' : ''
            }`}
          >
            <span>Tudo</span>
            <span className={category === 'all' ? 'text-z-black' : 'text-z-ink3'}>{counts.all}</span>
          </button>

          {COMMAND_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            const count = counts[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCategory(cat.id);
                  setActiveIndex(0);
                }}
                className={`z-btn ctl-sm shrink-0 tabular-nums ${
                  active ? 'is-active' : ''
                } ${count === 0 && !active ? 'opacity-50' : ''}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{cat.shortLabel}</span>
                <span className={active ? 'text-z-black' : 'text-z-ink3'}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Corpo em 2 painéis */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
          {/* Painel Esquerdo: Lista de Resultados */}
          <div
            id="cmd-palette-listbox"
            role="listbox"
            aria-label="Resultados da busca"
            className={`min-h-0 overflow-y-auto border-z-rule md:border-r-[3px] ${
              mobileShowPreview ? 'hidden md:block' : 'block'
            }`}
          >
            {results.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
                <p className="font-anton text-[18px] text-z-paper">
                  Nenhum registro encontrado
                </p>
                <p className="mt-1.5 max-w-xs text-[14px] text-z-ink3">
                  Tente outro termo ou mude o filtro de categoria acima.
                </p>
              </div>
            ) : (
              <div className="divide-y-[2px] divide-z-rule p-1.5">
                {results.map(({ item }, idx) => {
                  const active = idx === clampedIndex;
                  const meta = CATEGORY_MAP[item.category];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={item.id}
                      id={`cmd-opt-${item.id}`}
                      ref={active ? activeOptionRef : undefined}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        setActiveIndex(idx);
                        if (window.innerWidth < 768) {
                          setMobileShowPreview(true);
                        } else {
                          handleNavigateToItem(item);
                        }
                      }}
                      className={`relative flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-100 ${
                        active ? 'bg-z-app text-z-black' : 'text-z-ink2 hover:bg-[#26211b]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-z-black' : item.isSecret ? 'text-z-app2' : 'text-z-ink3'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className={`truncate font-anton text-[15px] leading-snug ${active ? 'text-z-black' : 'text-z-paper'}`}>
                          {item.title}
                        </div>
                        <div className={`truncate text-[13px] ${active ? 'text-z-black/80' : 'text-z-ink3'}`}>
                          {item.subtitle}
                        </div>
                      </div>
                      {item.badge ? (
                        <span
                          className={`shrink-0 border-[2px] px-2 py-0.5 font-anton text-[13px] tabular-nums ${
                            active
                              ? 'border-z-black bg-z-black text-z-app'
                              : item.isSecret
                                ? 'border-z-app2 bg-z-black text-z-app2'
                                : 'border-z-rule bg-z-black text-z-ink2'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Painel Direito: Quick Peek ao Vivo */}
          <div
            className={`min-h-0 flex-col overflow-hidden bg-z-black ${
              mobileShowPreview ? 'flex' : 'hidden md:flex'
            }`}
          >
            {selectedItem ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b-[2px] border-z-rule px-5 py-4">
                  <div className="min-w-0 flex-1">
                    {mobileShowPreview ? (
                      <button
                        type="button"
                        onClick={() => setMobileShowPreview(false)}
                        className="z-btn-ghost ctl-sm mb-2 -ml-2 md:hidden"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Voltar aos resultados</span>
                      </button>
                    ) : null}
                    <div className="mb-1 flex items-center gap-2 font-anton text-[13px] text-z-ink3">
                      <span>{CATEGORY_MAP[selectedItem.category].label}</span>
                      {selectedItem.isSecret ? (
                        <span className="text-z-app2">· Info do Mestre</span>
                      ) : null}
                    </div>
                    <h3 className="font-anton text-[22px] leading-tight text-z-paper">
                      {selectedItem.title}
                    </h3>
                    <p className="mt-1 text-[13px] text-z-ink3">{selectedItem.subtitle}</p>
                  </div>

                  {selectedItem.targetTab ? (
                    <button
                      type="button"
                      onClick={() => handleNavigateToItem(selectedItem)}
                      className="z-btn-primary ctl-sm shrink-0"
                    >
                      <span>{selectedItem.targetTabLabel ?? 'Ir para aba'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                  <QuickPeekContent item={selectedItem} />
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-[14px] text-z-ink3">
                Selecione um resultado à esquerda para consulta rápida sem trocar de aba.
              </div>
            )}
          </div>
        </div>

        {/* Rodapé com atalhos */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-z-rule bg-z-black px-4 py-2 text-[13px] text-z-ink3 sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <kbd className="border-[2px] border-z-rule bg-[#1d1915] px-1.5 py-0.5 font-anton text-[13px] text-z-paper">
                ↑↓
              </kbd>{' '}
              navegar
            </span>
            <span>
              <kbd className="border-[2px] border-z-rule bg-[#1d1915] px-1.5 py-0.5 font-anton text-[13px] text-z-paper">
                Enter
              </kbd>{' '}
              abrir aba
            </span>
            <span>
              <kbd className="border-[2px] border-z-rule bg-[#1d1915] px-1.5 py-0.5 font-anton text-[13px] text-z-paper">
                Esc
              </kbd>{' '}
              fechar
            </span>
          </div>
          <span className="tabular-nums">
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
          </span>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
