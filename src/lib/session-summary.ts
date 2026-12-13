import type {
  CampaignState,
  CardData,
  CastleState,
  CharacterSheet,
  ConditionEntry,
  HexMapData,
  HexTile,
  MembraneState,
  RollResult,
  SessionLogKind,
} from '../types';
import { SESSION_WINDOW_HOURS } from './session-feedback';
import { isAbilityTrackKey } from './ability-track';
import { BOND_NEGATIVE_PREFIX } from '../features/sheets/utils/bonds';
import { exportNpcToMarkdown } from './obsidian-exporter';
import { COMBAT_PHASES, MEMBRANE_STATES } from './op2-rules';

export { SESSION_WINDOW_HOURS };

export interface SessionSummaryOptions {
  /** Data de referência para filtrar as rolagens do dia (padrão: agora). */
  now?: Date;
  /** Quando true, inclui apenas rolagens do mesmo dia de `now` (sem fallback para o último dia). */
  onlyTodayRolls?: boolean;
  /** Limite máximo de rolagens exibidas no resumo (padrão: 20). */
  maxRolls?: number;
  /** Inclui rolagens marcadas como secretas do mestre (padrão: false — apenas públicas). */
  includeSecretRolls?: boolean;
  /** Inclui callouts recolhidos com notas privadas do escudo/encontro (padrão: true). */
  includeDmNotes?: boolean;
  /** Estrelas e Desejos respondidos na sessão (vêm do canal privado, não do estado). */
  feedback?: Array<{ who: string; star: string; wish: string }>;
}

/** Data local AAAA-MM-DD (mesmo padrão das notas de sessão do vault). */
export function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function localTimeKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function escapeTableCell(value: string): string {
  return value.replace(/\r?\n+/g, ' ').replace(/\|/g, '\\|').trim();
}

function formatPcLink(sheet: CharacterSheet, inTable: boolean): string {
  const name = sheet.name.trim();
  const alias = sheet.alias?.trim();
  if (!alias || alias === name) {
    return `[[${name}]]`;
  }
  const sep = inTable ? '\\|' : '|';
  return `[[${name}${sep}${alias}]]`;
}

function formatConditionList(list: ConditionEntry[]): string {
  if (!list.length) return '—';
  const formatted = list
    .map((entry) => {
      const base = entry.name.trim();
      if (!base) return '';
      const extras: string[] = [];
      if (entry.stacks && entry.stacks > 1) {
        extras.push(`x${entry.stacks}`);
      }
      if (entry.clockTotal && entry.clockTotal > 0) {
        extras.push(`${entry.clockFilled ?? 0}/${entry.clockTotal}`);
      }
      return extras.length > 0 ? `${base} (${extras.join(', ')})` : base;
    })
    .filter(Boolean);
  return formatted.length > 0 ? escapeTableCell(formatted.join(', ')) : '—';
}

function membraneLabel(state: MembraneState | string): string {
  const found = MEMBRANE_STATES.find((m) => m.id === state);
  return found ? found.label : String(state);
}

function phaseLabel(phaseId: string): string {
  const found = COMBAT_PHASES.find((p) => p.id === phaseId);
  return found ? found.shortLabel : phaseId;
}

function formatCoord(q: number, r: number): string {
  return `(${q}, ${r})`;
}

function sortHexes(hexes: HexTile[]): HexTile[] {
  return [...hexes].sort((a, b) => (a.q !== b.q ? a.q - b.q : a.r - b.r));
}

function renderCollapsedDmCallout(title: string, body: string): string[] {
  const trimmed = body.trim();
  if (!trimmed) return [];
  return [
    `> [!danger]- ${title}`,
    ...trimmed.split(/\r?\n/).map((line) => (line.trim() ? `> ${line}` : '>')),
  ];
}

/**
 * Seção: Estado dos PJs (PV, PD, PA, Dado de Pavor, Condições, Lesões e Traumas).
 */
export function buildPartyTableSection(sheets: CharacterSheet[]): string {
  const lines: string[] = ['#### Estado dos PJs', ''];
  if (sheets.length === 0) {
    lines.push('*Nenhum personagem registrado.*');
    return lines.join('\n');
  }

  lines.push('| PJ | PV | PD | PA | Dado de Pavor | Condições | Lesões | Traumas |');
  lines.push('| --- | ---: | ---: | ---: | :---: | --- | --- | --- |');

  for (const sheet of sheets) {
    const pvNonLethal = sheet.pv.nonLethal && sheet.pv.nonLethal > 0 ? ` (${sheet.pv.nonLethal} NL)` : '';
    const pv = `${sheet.pv.current}/${sheet.pv.max}${pvNonLethal}`;
    const pd = `${sheet.pd.current}/${sheet.pd.max}`;
    const pa = `${sheet.pa.current}/${sheet.pa.max}`;
    const dread = sheet.dreadDie ? `\`${sheet.dreadDie}\`` : '—';

    lines.push(
      `| ${formatPcLink(sheet, true)} | ${pv} | ${pd} | ${pa} | ${dread} | ${formatConditionList(sheet.conditions)} | ${formatConditionList(sheet.lesions)} | ${formatConditionList(sheet.traumas)} |`
    );
  }

  const prepNotes = sheets
    .filter((s) => s.prepAdvantage?.trim())
    .map((s) => `${formatPcLink(s, false)}: ${s.prepAdvantage!.trim()}`);

  const clockNotes = sheets.flatMap((s) =>
    s.clocks
      .filter((clock) => !clock.id.startsWith(BOND_NEGATIVE_PREFIX))
      .map((clock) => `${formatPcLink(s, false)} — ${clock.title} (\`${clock.filled}/${clock.total}\`)`)
  );

  if (prepNotes.length > 0 || clockNotes.length > 0) {
    lines.push('');
    if (prepNotes.length > 0) {
      lines.push(`- **Vantagens de Preparação:** ${prepNotes.join(' · ')}`);
    }
    if (clockNotes.length > 0) {
      lines.push(`- **Relógios de PJs:** ${clockNotes.join(' · ')}`);
    }
  }

  return lines.join('\n');
}

interface CardChargeLine {
  cardTitle: string;
  ownerLabel: string;
  used: number;
  max: number | 'unico' | undefined;
}

function collectAssignedCardCharges(sheets: CharacterSheet[], cards: CardData[]): CardChargeLine[] {
  const cardById = new Map(cards.map((c) => [c.id, c]));
  const seenKeys = new Set<string>();
  const results: CardChargeLine[] = [];

  for (const sheet of sheets) {
    const ownerLabel = sheet.alias?.trim() || sheet.name.trim();
    const ownedIds = new Set<string>(sheet.assignedCardIds ?? []);
    for (const card of cards) {
      if (card.ownerSheetId === sheet.id) {
        ownedIds.add(card.id);
      }
    }
    for (const cardId of Object.keys(sheet.cardChargesUsed ?? {})) {
      // Barras de dons (`dom:<id>`) dividem o mapa com as cargas, mas não são cartas
      if (isAbilityTrackKey(cardId)) continue;
      if ((sheet.cardChargesUsed[cardId] ?? 0) > 0) {
        ownedIds.add(cardId);
      }
    }

    for (const cardId of ownedIds) {
      const card = cardById.get(cardId);
      const used = sheet.cardChargesUsed?.[cardId] ?? card?.cargasUsadas ?? 0;
      const max = card?.cargas;
      if (max === undefined && used <= 0) continue;

      const dedupeKey = `${sheet.id}:${cardId}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      results.push({
        cardTitle: card?.titulo || cardId,
        ownerLabel,
        used,
        max,
      });
    }
  }

  // Cartas do grupo (sem dono específico) que tiveram cargas gastas
  for (const card of cards) {
    if (card.ownerSheetId) continue;
    const assignedToAny = sheets.some((s) => s.assignedCardIds?.includes(card.id));
    if (assignedToAny) continue;
    const used = card.cargasUsadas ?? 0;
    if (used <= 0) continue;

    results.push({
      cardTitle: card.titulo,
      ownerLabel: 'Grupo',
      used,
      max: card.cargas,
    });
  }

  return results;
}

function formatChargeUsage(item: CardChargeLine): string {
  if (item.max === 'unico') {
    return item.used >= 1 ? `${item.used}/1 (uso único · esgotada)` : `${item.used}/1 (uso único)`;
  }
  if (typeof item.max === 'number') {
    const exhausted = item.used >= item.max && item.max > 0 ? ' · esgotada' : '';
    return `${item.used}/${item.max}${exhausted}`;
  }
  return `${item.used} ${item.used === 1 ? 'carga usada' : 'cargas usadas'}`;
}

/**
 * Seção: Recursos do Grupo (pratas, medalhas e cargas usadas das cartas atribuídas; bálsamos são cartas).
 */
export function buildResourcesSection(state: CampaignState): string {
  const r = state.resources;
  const lines: string[] = [
    '#### Recursos do Grupo',
    '',
    `- **Moedas de prata:** ${r.silver}${r.medals?.trim() ? ` · **Medalhas:** ${r.medals.trim()}` : ''}`,
  ];

  if (r.notes?.trim()) {
    lines.push(`- **Notas de recursos:** ${r.notes.trim()}`);
  }

  const cardCharges = collectAssignedCardCharges(state.sheets, state.cards);
  if (cardCharges.length > 0) {
    lines.push('- **Cargas das cartas atribuídas:**');
    for (const entry of cardCharges) {
      lines.push(`  - **${entry.cardTitle}** *(${entry.ownerLabel})*: \`${formatChargeUsage(entry)}\``);
    }
  } else {
    lines.push('- **Cargas das cartas atribuídas:** nenhuma carga usada ou rastreada.');
  }

  return lines.join('\n');
}

/**
 * Seção: Castelo de Valgris (alas ativas/construídas, disponíveis, Atenção, Suprimento e Membrana).
 */
export function buildCastleSection(castle: CastleState, todayKey?: string): string {
  const activeNodes = castle.nodes.filter((n) => n.status === 'active');
  const buildingNodes = castle.nodes.filter((n) => n.status === 'building');
  const availableNodes = castle.nodes.filter((n) => n.status === 'available');
  const lockedNodes = castle.nodes.filter((n) => n.status === 'locked' || n.status === 'unknown');

  const lines: string[] = [
    `#### [[${castle.name}]]`,
    '',
    `- **Membrana:** ${membraneLabel(castle.membraneState)} · **Atenção:** \`${castle.attention}\` · **Dado de Suprimento:** \`${castle.supplyDie}\` · **Cofre:** ${castle.silver} pratas`,
  ];

  if (activeNodes.length > 0) {
    lines.push(
      `- **Alas ativas / construídas (${activeNodes.length}):** ${activeNodes.map((n) => `**${n.title}**`).join(' · ')}`
    );
  } else {
    lines.push('- **Alas ativas / construídas (0):** nenhuma.');
  }

  if (buildingNodes.length > 0) {
    lines.push(
      `- **Alas em obra (${buildingNodes.length}):** ${buildingNodes.map((n) => `**${n.title}**`).join(' · ')}`
    );
  }

  if (availableNodes.length > 0) {
    const formattedAvailable = availableNodes.map((n) => {
      const cost =
        n.costSilver !== undefined && n.costSilver > 0
          ? `${n.costSilver} pratas`
          : n.costText?.trim();
      return cost ? `${n.title} *(${cost})*` : n.title;
    });
    lines.push(`- **Alas disponíveis (${availableNodes.length}):** ${formattedAvailable.join(' · ')}`);
  } else {
    lines.push('- **Alas disponíveis (0):** nenhuma.');
  }

  if (lockedNodes.length > 0) {
    lines.push(`- **Alas bloqueadas ou desconhecidas:** ${lockedNodes.length}`);
  }

  if (castle.clocks.length > 0) {
    lines.push(
      `- **Relógios da base:** ${castle.clocks.map((c) => `${c.title} (\`${c.filled}/${c.total}\`)`).join(' · ')}`
    );
  }

  if (castle.tarotLog.length > 0) {
    const sessionDraws = todayKey
      ? castle.tarotLog.filter((entry) => localDateKey(new Date(entry.timestamp)) === todayKey)
      : castle.tarotLog.slice(-5);
    if (sessionDraws.length > 0) {
      lines.push('- **Consultas do Tarot da Biblioteca Infinita:**');
      for (const draw of sessionDraws) {
        const question = draw.question.trim() ? ` — *"${draw.question.trim()}"*` : '';
        lines.push(`  - **${draw.characterName}** tirou **${draw.arcanaName}** *(${draw.group})*${question}`);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Seção: Mapa 3D dos Vosges (posição atual do grupo, hexes revelados em Populado/Terreno e Rumores ativos).
 */
export function buildHexcrawlSection(hexcrawl: HexMapData): string {
  const { partyHex } = hexcrawl;
  const partyTile = hexcrawl.hexes.find((h) => h.q === partyHex.q && h.r === partyHex.r);
  const partyLabel = partyTile?.title?.trim()
    ? `**${partyTile.title.trim()}** \`${formatCoord(partyHex.q, partyHex.r)}\``
    : `\`${formatCoord(partyHex.q, partyHex.r)}\``;

  const populated = sortHexes(hexcrawl.hexes.filter((h) => h.visibility === 'populated'));
  const terrain = sortHexes(hexcrawl.hexes.filter((h) => h.visibility === 'terrain'));
  const rumored = sortHexes(hexcrawl.hexes.filter((h) => h.visibility === 'rumored'));

  const lines: string[] = [
    '#### Mapa 3D dos Vosges',
    '',
    `- **Posição atual do grupo:** ${partyLabel}`,
  ];

  if (populated.length > 0) {
    lines.push(`- **Hexes revelados — Populado (${populated.length}):**`);
    for (const hex of populated) {
      const label = hex.title.trim() || hex.baseTile;
      lines.push(`  - \`${formatCoord(hex.q, hex.r)}\` **${label}**`);
    }
  } else {
    lines.push('- **Hexes revelados — Populado (0):** nenhum.');
  }

  if (terrain.length > 0) {
    lines.push(`- **Hexes revelados — Terreno (${terrain.length}):**`);
    for (const hex of terrain) {
      const label = hex.title.trim() || hex.rumorTitle?.trim() || hex.baseTile;
      lines.push(`  - \`${formatCoord(hex.q, hex.r)}\` ${label}`);
    }
  } else {
    lines.push('- **Hexes revelados — Terreno (0):** nenhum.');
  }

  if (rumored.length > 0) {
    lines.push(`- **Rumores ativos (${rumored.length}):**`);
    for (const hex of rumored) {
      const label = hex.rumorTitle?.trim() || hex.title.trim() || `Hex ${formatCoord(hex.q, hex.r)}`;
      const detail = hex.rumorDescription?.trim() ? ` — ${hex.rumorDescription.trim()}` : '';
      lines.push(`  - \`${formatCoord(hex.q, hex.r)}\` **${label}**${detail}`);
    }
  } else {
    lines.push('- **Rumores ativos (0):** nenhum.');
  }

  return lines.join('\n');
}

function selectRelevantRolls(
  rollHistory: RollResult[],
  today: string,
  options: SessionSummaryOptions
): { rolls: RollResult[]; dateLabel: string } {
  const maxRolls = options.maxRolls ?? 20;
  const eligible = rollHistory
    .filter((roll) => (options.includeSecretRolls ? true : !roll.secret))
    .filter((roll) => !Number.isNaN(new Date(roll.timestamp).getTime()));

  const sorted = [...eligible].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const todayRolls = sorted.filter((roll) => localDateKey(new Date(roll.timestamp)) === today);
  if (todayRolls.length > 0 || options.onlyTodayRolls) {
    return {
      rolls: todayRolls.slice(-maxRolls),
      dateLabel: today,
    };
  }

  if (sorted.length === 0) {
    return { rolls: [], dateLabel: today };
  }

  const latestDate = localDateKey(new Date(sorted[sorted.length - 1].timestamp));
  const latestDayRolls = sorted.filter((roll) => localDateKey(new Date(roll.timestamp)) === latestDate);
  return {
    rolls: latestDayRolls.slice(-maxRolls),
    dateLabel: latestDate,
  };
}

function formatRollBullet(roll: RollResult): string {
  const time = localTimeKey(new Date(roll.timestamp));
  const outcome = roll.isCritSuccess
    ? 'crítico'
    : roll.isCritFailure
      ? 'falha crítica'
      : roll.success === true
        ? 'sucesso'
        : roll.success === false
          ? 'falha'
          : '';

  const dtParts: string[] = [];
  if (roll.dt !== undefined) dtParts.push(`DT ${roll.dt}`);
  if (outcome) dtParts.push(outcome);
  const dtSuffix = dtParts.length > 0 ? ` (${dtParts.join(' · ')})` : '';

  const extras: string[] = [`RA ${roll.ra} / RB ${roll.rb}`];
  if (roll.dreadDieValue !== undefined && roll.dreadDieValue !== null) {
    extras.push(`Pavor ${roll.dreadDieValue}${roll.dreadCleared ? ' — dissipado' : ''}`);
  }
  if (roll.secret) {
    extras.push('secreta');
  }

  return `- \`${time}\` **${roll.actorName}** — ${roll.label}: **${roll.total}**${dtSuffix} · ${extras.join(' · ')}`;
}

/**
 * Seção: Encontro ativo e últimas rolagens públicas relevantes da sessão.
 */
export function buildEncounterAndRollsSection(
  state: CampaignState,
  now: Date = new Date(),
  options: SessionSummaryOptions = {}
): string {
  const today = localDateKey(now);
  const includeDmNotes = options.includeDmNotes ?? true;
  const lines: string[] = ['#### Encontro e Rolagens da Sessão', ''];

  const encounter = state.dm?.encounter;
  const hasEncounter = Boolean(encounter && (encounter.active || encounter.combatants.length > 0));

  if (encounter && hasEncounter) {
    const statusLabel = encounter.active ? 'ativo' : 'encerrado';
    lines.push(
      `- **Encontro:** **${encounter.name || 'Sem nome'}** *(${statusLabel})* · Rodada \`${encounter.round}\` · Fase: ${phaseLabel(encounter.currentPhase)} · Membrana: ${membraneLabel(encounter.membraneState)}`
    );

    if (encounter.countdownName?.trim()) {
      lines.push(
        `- **Contagem regressiva:** ${encounter.countdownName.trim()} \`${encounter.countdownCurrent ?? 0}/${encounter.countdownMax ?? 0}\``
      );
    }

    const threats = encounter.combatants.filter((c) => c.kind === 'threat');
    if (threats.length > 0) {
      lines.push('- **Ameaças no encontro:**');
      for (const combatant of threats) {
        const parts = [`\`${combatant.pvCurrent}/${combatant.pvMax}\` PV`];
        if (combatant.rd) parts.push(`RD ${combatant.rd}`);
        if (combatant.conditions.length > 0) parts.push(combatant.conditions.join(', '));
        lines.push(`  - **${combatant.name}:** ${parts.join(' · ')}`);
      }
    }

    if (includeDmNotes && encounter.dmNotes?.trim()) {
      lines.push('', ...renderCollapsedDmCallout('Notas do encontro (somente mestre)', encounter.dmNotes));
    }

    lines.push('');
  }

  const rests = state.rollHistory.filter(
    (entry) => entry.kind === 'rest' && localDateKey(new Date(entry.timestamp)) === today
  );
  const { rolls, dateLabel } = selectRelevantRolls(
    state.rollHistory.filter((entry) => entry.kind !== 'rest'),
    today,
    options
  );
  if (rolls.length > 0) {
    const rollTitle =
      dateLabel === today
        ? `**Rolagens públicas da sessão (${rolls.length}):**`
        : `**Últimas rolagens públicas (${dateLabel} · ${rolls.length}):**`;
    lines.push(rollTitle);
    for (const roll of rolls) {
      lines.push(formatRollBullet(roll));
    }
  } else if (!hasEncounter) {
    lines.push('- *Nenhum encontro ativo e nenhuma rolagem pública registrada.*');
  } else {
    lines.push('- *Nenhuma rolagem pública registrada.*');
  }

  if (rests.length > 0) {
    lines.push('', `**Descansos (${rests.length}):**`);
    for (const rest of [...rests].reverse()) {
      lines.push(`- \`${localTimeKey(new Date(rest.timestamp))}\` **${rest.actorName}** — ${rest.label}`);
    }
  }

  return lines.join('\n');
}

function inSessionWindow(iso: string | undefined, now: Date): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  const diff = now.getTime() - t;
  return diff >= -60_000 && diff <= SESSION_WINDOW_HOURS * 3_600_000;
}

function logLines(
  state: CampaignState,
  kind: SessionLogKind,
  now: Date
): string[] {
  return (state.dm?.sessionLog ?? [])
    .filter((e) => e.kind === kind && inSessionWindow(e.at, now))
    .map((e) => `- \`${localTimeKey(new Date(e.at))}\` ${e.text.replace(/\r?\n+/g, ' ')}`);
}

const HYPOTHESIS_RE = /^\s*(?:[-*]\s*)?hip[óo]tese\s*:\s*(.+)$/gim;

/** Hipóteses dos jogadores: linhas "Hipótese: …" nas notas públicas de cada ficha. */
export function playerHypotheses(sheets: CampaignState['sheets']): Array<{ who: string; text: string }> {
  const out: Array<{ who: string; text: string }> = [];
  for (const sheet of sheets) {
    for (const m of (sheet.publicNotes ?? '').matchAll(HYPOTHESIS_RE)) {
      const text = m[1].trim();
      if (text) out.push({ who: sheet.name, text });
    }
  }
  return out;
}

export function buildHypothesesSection(state: CampaignState): string | null {
  const list = playerHypotheses(state.sheets);
  if (list.length === 0) return null;
  return ['#### Hipóteses dos jogadores', '', ...list.map((h) => `- **${h.who}:** ${h.text.replace(/\r?\n+/g, ' ')}`)].join('\n');
}

export function buildFeedbackSection(list: SessionSummaryOptions['feedback']): string | null {
  if (!list || list.length === 0) return null;
  const lines = (title: string, key: 'star' | 'wish') => {
    const items = list
      .filter((f) => f[key].trim())
      .map((f) => `- **${f.who}:** ${f[key].replace(/\r?\n+/g, ' ').trim()}`);
    return items.length > 0 ? ['', `**${title}**`, '', ...items] : [];
  };
  return ['#### Estrelas e Desejos', ...lines('Estrelas', 'star'), ...lines('Desejos', 'wish')].join('\n');
}

/**
 * Seções de improviso do Escudo (só Mestre): pistas, NPCs, estado dos casos, tabelas fixadas,
 * relógios, viagem e espólio. Devolve só as seções que têm conteúdo.
 */
export function buildImprovSections(
  state: CampaignState,
  now: Date = new Date(),
  options: Pick<SessionSummaryOptions, 'includeDmNotes'> = {}
): string[] {
  const dm = state.dm;
  if (!dm) return [];
  const includeDmNotes = options.includeDmNotes ?? true;
  const sections: string[] = [];

  // Pistas descobertas (segredos soltos revelados nesta sessão)
  const clues = (dm.secrets ?? []).filter((x) => x.revealed && inSessionWindow(x.revealedAt, now));
  if (clues.length > 0) {
    sections.push(
      [
        '#### Pistas descobertas',
        '',
        ...clues.map((x) => {
          const who = x.revealedTo.length > 0 ? x.revealedTo.join(', ') : 'o grupo';
          const origin = x.caseName ? ` *(${x.caseName})*` : '';
          return `- ${x.text.replace(/\r?\n+/g, ' ')} — revelada a ${who}${origin}`;
        }),
      ].join('\n')
    );
  }

  // NPCs improvisados e relações alteradas, com a nota pronta para `04 - Mundo/Pessoas/`
  const npcs = (dm.sessionNpcs ?? []).filter((n) => inSessionWindow(n.savedAt, now));
  if (npcs.length > 0) {
    const lines = ['#### NPCs e relações alterados', ''];
    for (const npc of npcs) {
      const rel = npc.relationNote?.trim() ? ` — ${npc.relationNote.trim()}` : '';
      lines.push(`- **${npc.name}** *(${npc.trade})*${rel}`);
    }
    if (includeDmNotes) {
      lines.push('', '*Notas prontas para `04 - Mundo/Pessoas/` (copie o bloco):*');
      for (const npc of npcs) {
        lines.push('', '````markdown', exportNpcToMarkdown(npc), '````');
      }
    }
    sections.push(lines.join('\n'));
  }

  // Mudanças no estado do caso: pontos de interesse mexidos na sessão
  const caseChanges: string[] = [];
  for (const poi of dm.challenges) {
    const info = poi.information.filter((i) => i.revealed).map((i) => i.name);
    const taken = poi.resources.filter((r) => r.taken).map((r) => r.name);
    const touched = poi.state !== 'Intacto' || info.length > 0 || taken.length > 0;
    if (!touched) continue;
    const parts = [poi.state];
    if (info.length > 0) parts.push(`pistas reveladas: ${info.join(', ')}`);
    if (taken.length > 0) parts.push(`recursos pegos: ${taken.join(', ')}`);
    caseChanges.push(`- **${poi.name}**${poi.caseName ? ` *(${poi.caseName})*` : ''}: ${parts.join(' · ')}`);
  }
  if (caseChanges.length > 0) {
    sections.push(['#### Mudanças no estado do caso', '', ...caseChanges].join('\n'));
  }

  const blocks: Array<[string, SessionLogKind]> = [
    ['#### Resultados fixados das tabelas', 'tabela'],
    ['#### Relógios que avançaram', 'relogio'],
    ['#### Eventos de viagem', 'viagem'],
    ['#### Espólio entregue', 'espolio'],
    ['#### Calendário', 'calendario'],
  ];
  for (const [title, kind] of blocks) {
    const lines = logLines(state, kind, now);
    if (lines.length > 0) sections.push([title, '', ...lines].join('\n'));
  }

  return sections;
}

/**
 * Gera o relatório pós-sessão completo em Markdown (Obsidian pt-BR) pronto para colar em
 * `## 2. Ao Vivo` ou `## 3. Pós-Sessão` da nota da sessão no vault.
 */
export function buildSessionSummaryMarkdown(
  state: CampaignState,
  now: Date = new Date(),
  options: SessionSummaryOptions = {}
): string {
  const effectiveNow = options.now ?? now;
  const today = localDateKey(effectiveNow);
  const includeDmNotes = options.includeDmNotes ?? true;

  const metaParts: string[] = [];
  if (state.meta?.title) metaParts.push(state.meta.title);
  if (state.meta?.sessionCount) metaParts.push(`Sessão ${state.meta.sessionCount}`);
  if (state.meta?.revision !== undefined) metaParts.push(`revisão ${state.meta.revision}`);
  const metaLine = metaParts.length > 0 ? `*(${metaParts.join(' · ')})*` : '';

  const sections: string[] = [
    [`### Registro do Valgris Hub (${today})`, metaLine].filter(Boolean).join('\n\n'),
    buildPartyTableSection(state.sheets),
    buildResourcesSection(state),
    buildCastleSection(state.castle, today),
    buildHexcrawlSection(state.hexcrawl),
    buildEncounterAndRollsSection(state, effectiveNow, options),
    ...buildImprovSections(state, effectiveNow, options),
    buildHypothesesSection(state) ?? '',
    buildFeedbackSection(options.feedback) ?? '',
  ].filter(Boolean);

  const dmNotes = state.dm?.sessionNotes?.trim();
  if (includeDmNotes && dmNotes) {
    sections.push(renderCollapsedDmCallout('Notas do Escudo (somente mestre)', dmNotes).join('\n'));
  }

  return `${sections.join('\n\n').trimEnd()}\n`;
}
