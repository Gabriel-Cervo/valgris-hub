import {
  exportCastleStateToMarkdown,
  exportPoiToMarkdown,
  exportSecretsToMarkdown,
  exportSheetToMarkdown,
  exportTableToMarkdown,
  exportThreatToMarkdown,
} from '../../lib/obsidian-exporter';
import {
  parseObsidianMarkdown,
  slugify,
  type ParsedObsidianNote,
} from '../../lib/obsidian-parser';
import { mergeSecrets, mergeTables } from '../../lib/prep-merge';
import { COMBAT_PHASES, executeOp2Roll, parseDieStep } from '../../lib/op2-rules';
import type {
  CampaignState,
  CardData,
  CharacterSheet,
  CombatPhase,
  DieStep,
  ElementType,
  EncounterCombatant,
  EncounterState,
  NamedDescription,
  PoiInfoEntry,
  PointOfInterestEntry,
  RollResult,
  ThreatEntry,
  ThreatRole,
} from '../../types';

export interface ThreatFilters {
  query: string;
  element: ElementType | 'all';
  role: ThreatRole | 'all';
  caseName: string;
}

export interface ChallengeFilters {
  query: string;
  caseName: string;
  scene: string;
  state: string;
}

export interface ParsedAttackDice {
  dice: DieStep[];
  dt?: number;
  damageFormula?: string;
  phase: CombatPhase;
}

export interface GroupedPoiSkill {
  skill: string;
  entries: Array<{
    entry: PoiInfoEntry;
    index: number;
    dt: number | null;
  }>;
}

export interface ImportSummary {
  threatsAdded: number;
  threatsUpdated: number;
  challengesAdded: number;
  challengesUpdated: number;
  sheetsAdded: number;
  sheetsUpdated: number;
  cardsAdded: number;
  cardsUpdated: number;
  tablesAdded: number;
  tablesUpdated: number;
  secretsAdded: number;
  secretsUpdated: number;
  totalImported: number;
}

export const THREAT_ROLE_LABELS: Record<ThreatRole, string> = {
  lacaio: 'Lacaio',
  chefe: 'Chefe',
  'forca-invencivel': 'Força Invencível',
  npc: 'NPC',
};

export const ELEMENT_STYLE_MAP: Record<
  ElementType,
  { badge: string; border: string; accent: string; text: string }
> = {
  mundano: {
    badge: 'border-line bg-canvas text-ink-secondary',
    border: 'border-line',
    accent: '#968F84',
    text: 'text-ink-secondary',
  },
  sangue: {
    badge: 'border-crimson-line bg-crimson-wash text-crimson-text',
    border: 'border-crimson-line',
    accent: '#C92A33',
    text: 'text-crimson-text',
  },
  morte: {
    badge: 'border-line-strong bg-canvas text-ink-secondary',
    border: 'border-line-strong',
    accent: '#A6A099',
    text: 'text-ink-secondary',
  },
  conhecimento: {
    badge: 'border-brass-line bg-brass-wash text-brass',
    border: 'border-brass-line',
    accent: '#C49B48',
    text: 'text-brass',
  },
  energia: {
    badge: 'border-valgris-line bg-valgris-wash text-valgris-bright',
    border: 'border-valgris-line',
    accent: '#3A96E8',
    text: 'text-valgris-bright',
  },
  medo: {
    badge: 'border-line-strong bg-canvas text-ink',
    border: 'border-line-strong',
    accent: '#ECE6DA',
    text: 'text-ink',
  },
};

export function pluralizePt(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const POI_STATES = ['Intacto', 'Investigado', 'Esgotado'] as const;

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizePoiState(raw: string): string {
  const norm = normalizeText(raw);
  if (norm.includes('esgot')) return 'Esgotado';
  if (norm.includes('investig')) return 'Investigado';
  return 'Intacto';
}

export function filterThreats(threats: ThreatEntry[], filters: ThreatFilters): ThreatEntry[] {
  const q = normalizeText(filters.query);
  return threats.filter((t) => {
    if (filters.element !== 'all' && t.element !== filters.element) return false;
    if (filters.role !== 'all' && t.role !== filters.role) return false;
    if (filters.caseName !== 'all' && (t.caseName || '') !== filters.caseName) return false;
    if (q) {
      const hay = normalizeText(
        `${t.name} ${t.caseName ?? ''} ${t.skillsText} ${t.description ?? ''} ${t.legend ?? ''}`
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function filterChallenges(
  challenges: PointOfInterestEntry[],
  filters: ChallengeFilters
): PointOfInterestEntry[] {
  const q = normalizeText(filters.query);
  return challenges.filter((c) => {
    if (filters.caseName !== 'all' && (c.caseName || '') !== filters.caseName) return false;
    if (filters.scene !== 'all' && (c.scene || '') !== filters.scene) return false;
    if (filters.state !== 'all' && normalizePoiState(c.state) !== filters.state) return false;
    if (q) {
      const hay = normalizeText(
        `${c.name} ${c.caseName ?? ''} ${c.scene ?? ''} ${c.skills} ${c.description} ${c.solutionPiece ?? ''}`
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Extracts dice pool, DT, damage formula and combat phase from a threat attack entry.
 * Recognizes formats like:
 * - "Teste d6 + d6 · Dano RA + 1."
 * - "Toque que Envelhece (teste d8 + d8 + d4, dano RA + 2)."
 */
export function parseThreatAttackDice(
  attack: NamedDescription,
  threat?: ThreatEntry
): ParsedAttackDice {
  const full = `${attack.name} ${attack.desc}`;
  const lower = normalizeText(full);

  const phase: CombatPhase =
    lower.includes('distancia') ||
    lower.includes('arco') ||
    lower.includes('besta') ||
    lower.includes('disparo') ||
    lower.includes('arremesso')
      ? 'distancia'
      : lower.includes('fase geral')
        ? 'geral'
        : 'corpo-a-corpo';

  // Prefer dice right after "teste" so we don't accidentally grab damage dice like "d4 de absorção"
  const testClauseMatch = attack.desc.match(/teste\s+([^·,.;)]+)/i);
  const searchSource = testClauseMatch ? testClauseMatch[1] : attack.desc.split('·')[0] ?? attack.desc;
  const rawDiceMatches = [...searchSource.matchAll(/\bd(20|12|10|8|6|4)\b/gi)];

  let dice: DieStep[] = rawDiceMatches
    .map((m) => parseDieStep(`d${m[1]}`))
    .slice(0, 4);

  if (dice.length === 0) {
    dice = threat ? [threat.attributes.fisico, 'd6'] : ['d6', 'd6'];
  } else if (dice.length === 1) {
    dice = [dice[0], threat ? threat.attributes.fisico : 'd6'];
  }

  const dtMatch = full.match(/\bDT\s*(\d+)/i);
  const dt = dtMatch ? Number.parseInt(dtMatch[1], 10) : 7;

  const dmgMatch = attack.desc.match(/dano\s+([^·.;)]+)/i);
  const damageFormula = dmgMatch ? dmgMatch[1].trim() : undefined;

  return { dice, dt, damageFormula, phase };
}

export function rollThreatAttack(
  threat: ThreatEntry,
  attack: NamedDescription,
  options?: {
    actorName?: string;
    secret?: boolean;
    dt?: number;
    extraDice?: DieStep[];
  }
): RollResult {
  const parsed = parseThreatAttackDice(attack, threat);
  const dicePool = [...parsed.dice, ...(options?.extraDice ?? [])].slice(0, 4);
  const actorName = options?.actorName || threat.name;
  const label = parsed.damageFormula
    ? `${attack.name} · Dano ${parsed.damageFormula}`
    : attack.name;

  return executeOp2Roll({
    actorName,
    label,
    dice: dicePool,
    dt: options?.dt ?? parsed.dt,
    secret: options?.secret ?? true,
  });
}

/**
 * Adds one or more independent numbered instances of a ThreatEntry into the EncounterState.
 */
export function addThreatToEncounter(
  encounter: EncounterState,
  threat: ThreatEntry,
  count = 1
): EncounterState {
  const safeCount = Math.max(1, Math.min(12, Math.trunc(count)));
  const existingForThreat = encounter.combatants.filter(
    (c) => c.kind === 'threat' && c.refId === threat.id
  );
  const usedNames = new Set(encounter.combatants.map((c) => c.name));

  // If adding more when a single unnumbered copy already exists, rename existing to "<Name> 1"
  let updatedCombatants = [...encounter.combatants];
  let nextNumber = existingForThreat.length + 1;

  if (existingForThreat.length === 1 && existingForThreat[0].name === threat.name) {
    const firstId = existingForThreat[0].id;
    const renamed = `${threat.name} 1`;
    updatedCombatants = updatedCombatants.map((c) =>
      c.id === firstId ? { ...c, name: renamed } : c
    );
    usedNames.delete(threat.name);
    usedNames.add(renamed);
    nextNumber = 2;
  }

  const additions: EncounterCombatant[] = [];
  for (let i = 0; i < safeCount; i++) {
    let instanceName: string;
    if (existingForThreat.length === 0 && safeCount === 1) {
      instanceName = threat.name;
    } else {
      while (usedNames.has(`${threat.name} ${nextNumber}`)) {
        nextNumber++;
      }
      instanceName = `${threat.name} ${nextNumber}`;
      nextNumber++;
    }
    usedNames.add(instanceName);

    additions.push({
      id: `cmb-${slugify(threat.name) || 'ameaca'}-${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      kind: 'threat',
      refId: threat.id,
      name: instanceName,
      pvCurrent: Math.max(1, threat.pv),
      pvMax: Math.max(1, threat.pv),
      rd: threat.rd,
      element: threat.element,
      declaredPhase: null,
      actedThisRound: false,
      conditions: [],
      notes: '',
    });
  }

  return {
    ...encounter,
    active: true,
    combatants: [...updatedCombatants, ...additions],
  };
}

/**
 * Advances the OP2 Beta 1.2 combat phase (Geral -> Distância -> Corpo a Corpo -> next Round Geral).
 * Starting a new round resets `actedThisRound` and `declaredPhase` on all combatants.
 */
export function advanceEncounterPhase(encounter: EncounterState): EncounterState {
  const currentIdx = COMBAT_PHASES.findIndex((p) => p.id === encounter.currentPhase);
  const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % COMBAT_PHASES.length;
  const wrappedToNewRound = nextIdx === 0;

  return {
    ...encounter,
    active: true,
    currentPhase: COMBAT_PHASES[nextIdx].id,
    round: wrappedToNewRound ? encounter.round + 1 : encounter.round,
    combatants: wrappedToNewRound
      ? encounter.combatants.map((c) => ({
          ...c,
          actedThisRound: false,
          declaredPhase: null,
        }))
      : encounter.combatants,
  };
}

export function adjustCombatantHp(
  encounter: EncounterState,
  combatantId: string,
  delta: number
): EncounterState {
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => {
      if (c.id !== combatantId) return c;
      const nextPv = Math.max(0, Math.min(c.pvMax, c.pvCurrent + delta));
      return { ...c, pvCurrent: nextPv };
    }),
  };
}

export function toggleCombatantCondition(
  encounter: EncounterState,
  combatantId: string,
  conditionName: string
): EncounterState {
  const cleaned = conditionName.trim();
  if (!cleaned) return encounter;
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => {
      if (c.id !== combatantId) return c;
      const exists = c.conditions.includes(cleaned);
      return {
        ...c,
        conditions: exists
          ? c.conditions.filter((item) => item !== cleaned)
          : [...c.conditions, cleaned],
      };
    }),
  };
}

/**
 * Groups POI information rows by skill name and sorts entries inside each skill by DT ascending.
 * Examples: "Percepção 6", "Bruxaria 10", "Inspecionar (DT 8)".
 */
export function groupPoiInformationBySkill(information: PoiInfoEntry[]): GroupedPoiSkill[] {
  const map = new Map<string, GroupedPoiSkill>();

  information.forEach((entry, index) => {
    const cleaned = entry.name.trim();
    const match = cleaned.match(/^(.+?)\s+(?:DT\s*)?(\d+)\s*$/i);
    const skill = match ? match[1].trim() : cleaned || 'Geral';
    const dt = match ? Number.parseInt(match[2], 10) : null;

    const existing = map.get(skill);
    if (existing) {
      existing.entries.push({ entry, index, dt });
    } else {
      map.set(skill, {
        skill,
        entries: [{ entry, index, dt }],
      });
    }
  });

  const groups = Array.from(map.values());
  for (const g of groups) {
    g.entries.sort((a, b) => {
      if (a.dt === null && b.dt === null) return a.index - b.index;
      if (a.dt === null) return 1;
      if (b.dt === null) return -1;
      return a.dt - b.dt;
    });
  }

  return groups;
}

export function createEmptyThreat(): ThreatEntry {
  return {
    id: `threat-nova-${Date.now().toString(36)}`,
    name: '',
    element: 'mundano',
    role: 'lacaio',
    level: 1,
    pv: 10,
    rd: '—',
    presence: '—',
    attributes: { fisico: 'd6', mente: 'd4', emocao: 'd4' },
    skillsText: 'Luta d6, Percepção d6',
    immunities: '—',
    oppression: '—',
    description: '',
    attacks: [
      {
        name: 'Ataque corpo a corpo — Golpe',
        desc: 'Teste d6 + d6 · Dano RA + 1.',
      },
    ],
    abilities: [],
    strategy: [{ name: 'Tática', desc: '' }],
    legend: '',
    anchors: [],
    caseName: '',
    status: 'em preparação',
    dmNotes: '',
  };
}

export function createEmptyChallenge(): PointOfInterestEntry {
  return {
    id: `poi-novo-${Date.now().toString(36)}`,
    name: '',
    type: 'ponto-de-interesse',
    caseName: '',
    scene: '',
    order: '',
    state: 'Intacto',
    description: '',
    related: '—',
    skills: 'Percepção · Inspecionar · Bruxaria',
    solutionPiece: '',
    challenges: [],
    information: [
      {
        name: 'Percepção 6',
        desc: '',
        revealed: false,
      },
    ],
    interactions: [],
    resources: [],
    context: '',
    persistentState: '',
  };
}

/**
 * Parses either a full Obsidian Markdown note or a raw pasted `statblock` / `card` YAML block.
 */
export function parseObsidianInput(rawText: string, sourceFile?: string): ParsedObsidianNote {
  const trimmed = rawText.trim();
  if (!trimmed) return { kind: 'unknown' };

  const direct = parseObsidianMarkdown(trimmed, sourceFile);
  if (direct.kind !== 'unknown') return direct;

  // Allow pasting raw statblock YAML without ```statblock fences
  if (/^layout:\s*OP2\s*-/im.test(trimmed)) {
    const wrapped = `\`\`\`statblock\n${trimmed}\n\`\`\``;
    const retried = parseObsidianMarkdown(wrapped, sourceFile);
    if (retried.kind !== 'unknown') return retried;
  }

  // Allow pasting raw card YAML without ```card fences
  if (/^tipo:\s*(item|condicao|ritual|ala|boato)\b/im.test(trimmed) && /^titulo:/im.test(trimmed)) {
    const wrapped = `\`\`\`card\n${trimmed}\n\`\`\``;
    const retried = parseObsidianMarkdown(wrapped, sourceFile);
    if (retried.kind !== 'unknown') return retried;
  }

  return { kind: 'unknown' };
}

function upsertById<T extends { id: string }>(
  list: T[],
  item: T
): { nextList: T[]; updated: boolean } {
  const idx = list.findIndex((existing) => existing.id === item.id);
  if (idx === -1) {
    return { nextList: [...list, item], updated: false };
  }
  const copy = [...list];
  copy[idx] = item;
  return { nextList: copy, updated: true };
}

/**
 * Merges a batch of parsed Obsidian notes into CampaignState (upserting by ID).
 */
export function mergeImportedNotesIntoCampaign(
  prev: CampaignState,
  parsedItems: ParsedObsidianNote[]
): { nextState: CampaignState; summary: ImportSummary } {
  let threats = prev.dm ? [...prev.dm.threats] : [];
  let challenges = prev.dm ? [...prev.dm.challenges] : [];
  let sheets = [...prev.sheets];
  let cards = [...prev.cards];
  let tables = prev.dm?.tables ?? [];
  let secrets = prev.dm?.secrets ?? [];

  const summary: ImportSummary = {
    threatsAdded: 0,
    threatsUpdated: 0,
    challengesAdded: 0,
    challengesUpdated: 0,
    sheetsAdded: 0,
    sheetsUpdated: 0,
    cardsAdded: 0,
    cardsUpdated: 0,
    tablesAdded: 0,
    tablesUpdated: 0,
    secretsAdded: 0,
    secretsUpdated: 0,
    totalImported: 0,
  };

  for (const item of parsedItems) {
    if (item.kind === 'prep') {
      const t = mergeTables(tables, item.tables);
      tables = t.list;
      summary.tablesAdded += t.added;
      summary.tablesUpdated += t.updated;
      const sec = mergeSecrets(secrets, item.secrets);
      secrets = sec.list;
      summary.secretsAdded += sec.added;
      summary.secretsUpdated += sec.updated;
      summary.totalImported += item.tables.length + item.secrets.length;
      continue;
    }
    if (item.kind === 'threat') {
      // A imagem é enviada no app, não vem do vault: preserva a que já existia
      const previousImage = threats.find((t) => t.id === item.threat.id)?.imageUrl;
      const res = upsertById(
        threats,
        previousImage && !item.threat.imageUrl ? { ...item.threat, imageUrl: previousImage } : item.threat
      );
      threats = res.nextList;
      if (res.updated) summary.threatsUpdated++;
      else summary.threatsAdded++;
      summary.totalImported++;
    } else if (item.kind === 'poi') {
      const res = upsertById(challenges, item.poi);
      challenges = res.nextList;
      if (res.updated) summary.challengesUpdated++;
      else summary.challengesAdded++;
      summary.totalImported++;
    } else if (item.kind === 'sheet') {
      const existing = sheets.find((s) => s.id === item.sheet.id);
      const mergedSheet: CharacterSheet = existing
        ? {
            ...item.sheet,
            assignedCardIds: Array.from(
              new Set([...existing.assignedCardIds, ...item.sheet.assignedCardIds])
            ),
            cardChargesUsed: { ...existing.cardChargesUsed, ...item.sheet.cardChargesUsed },
            avatarUrl: item.sheet.avatarUrl ?? existing.avatarUrl,
          }
        : item.sheet;
      const res = upsertById(sheets, mergedSheet);
      sheets = res.nextList;
      if (res.updated) summary.sheetsUpdated++;
      else summary.sheetsAdded++;
      summary.totalImported++;

      for (const card of item.cards) {
        const cardWithOwner: CardData = { ...card, ownerSheetId: card.ownerSheetId ?? item.sheet.id };
        const cardRes = upsertById(cards, cardWithOwner);
        cards = cardRes.nextList;
        if (cardRes.updated) summary.cardsUpdated++;
        else summary.cardsAdded++;
      }
    } else if (item.kind === 'cards') {
      for (const card of item.cards) {
        const cardRes = upsertById(cards, card);
        cards = cardRes.nextList;
        if (cardRes.updated) summary.cardsUpdated++;
        else summary.cardsAdded++;
        summary.totalImported++;
      }
    }
  }

  return {
    nextState: {
      ...prev,
      sheets,
      cards,
      dm: prev.dm
        ? {
            ...prev.dm,
            threats,
            challenges,
            tables,
            secrets,
          }
        : null,
    },
    summary,
  };
}

export function buildCampaignMarkdownBundle(state: CampaignState): string {
  const sections: string[] = [
    `# Pacote Obsidian — ${state.meta.title}`,
    `Exportado em ${new Date().toLocaleString('pt-BR')}.`,
    '',
  ];

  sections.push('---', '## Fichas dos Personagens', '');
  for (const sheet of state.sheets) {
    const assigned = state.cards.filter(
      (c) => c.ownerSheetId === sheet.id || sheet.assignedCardIds.includes(c.id)
    );
    sections.push(`<!-- Arquivo sugerido: 01 - O Grupo/${sheet.name}.md -->`);
    sections.push(exportSheetToMarkdown(sheet, assigned));
    sections.push('', '---', '');
  }

  if (state.dm) {
    sections.push('## Ameaças', '');
    for (const threat of state.dm.threats) {
      sections.push(`<!-- Arquivo sugerido: ${threat.name}.md -->`);
      sections.push(exportThreatToMarkdown(threat));
      sections.push('', '---', '');
    }

    sections.push('## Pontos de Interesse e Desafios', '');
    for (const poi of state.dm.challenges) {
      sections.push(`<!-- Arquivo sugerido: ${poi.name}.md -->`);
      sections.push(exportPoiToMarkdown(poi));
      sections.push('', '---', '');
    }

    const customTables = (state.dm.tables ?? []).filter((t) => t.origin !== 'fabrica');
    if (customTables.length > 0) {
      sections.push('## Tabelas de Improviso', '');
      for (const table of customTables) {
        sections.push(`### ${table.name}`, '', exportTableToMarkdown(table), '');
      }
      sections.push('---', '');
    }

    const secrets = state.dm.secrets ?? [];
    if (secrets.length > 0) {
      const byCase = new Map<string, typeof secrets>();
      for (const secret of secrets) {
        const key = secret.caseName ?? '';
        byCase.set(key, [...(byCase.get(key) ?? []), secret]);
      }
      for (const [caseName, list] of byCase) {
        sections.push(`<!-- Arquivo sugerido: ${caseName || 'Caso'}.md (seção) -->`);
        sections.push(exportSecretsToMarkdown(list, caseName));
        sections.push('', '---', '');
      }
    }
  }

  sections.push('## Castelo de Valgris', '');
  sections.push(exportCastleStateToMarkdown(state.castle));

  return sections.join('\n');
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const safeFilename = filename.endsWith('.md') ? filename : `${filename}.md`;
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function readChecklistRecord(storageKey: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writeChecklistRecord(storageKey: string, record: Record<string, boolean>): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}
