import {
  ATTRIBUTES,
  DIE_SIDES,
  LESION_TABLE,
  SKILLS,
  SKILL_MAP,
  TIER_BONUS,
  TRAUMA_TABLE,
  lookupTableOutcome,
  parseDieStep,
  rollSingleDie,
  stepDie,
  type TableOutcome,
} from '../../lib/op2-rules';
import { exportSheetToMarkdown } from '../../lib/obsidian-exporter';
import type {
  AbilityEntry,
  AttackEntry,
  AttributeKey,
  AuthSession,
  CardData,
  CastleNode,
  CharacterSheet,
  ClockEntry,
  ConditionEntry,
  DieStep,
  PlayerSheetPatch,
  ProfileType,
  RelationEntry,
  RollResult,
  SkillId,
  UserRole,
} from '../../types';

export const BOND_CLOCK_PREFIX = 'bond-pips:';
export const MAX_BOND_POINTS = 3;

/** Cor única de destaque (`--main`) por atribuição no design Zine do Fim (v5). */
export const PROFILE_ACCENTS: Record<ProfileType, string> = {
  Vigilante: '#6bbd7a',
  Executor: '#d65a6e',
  Analista: '#5a9ec4',
};

export function profileAccent(profile: ProfileType | string | undefined): string {
  if (!profile) return PROFILE_ACCENTS.Vigilante;
  const key = profile as ProfileType;
  return PROFILE_ACCENTS[key] ?? PROFILE_ACCENTS.Vigilante;
}

/** Converte nível (1..20) para algarismo romano em minúsculas (ex.: 3 → "iii"). */
export function toRoman(n: number): string {
  const num = Math.max(1, Math.min(39, Math.floor(n)));
  const table: ReadonlyArray<readonly [number, string]> = [
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let rest = num;
  let out = '';
  for (const [val, sym] of table) {
    while (rest >= val) {
      out += sym;
      rest -= val;
    }
  }
  return out;
}

export interface DiceRollDraft {
  label: string;
  dice: DieStep[];
  dt?: number;
  critThreshold?: number;
  useDreadDie?: boolean;
  sourceNote?: string;
}

/**
 * Determina se o usuário atual pode editar valores operacionais (PV/PD/PA, cargas, notas, lesões) da ficha.
 */
export function canEditOperationalSheet(
  sheetId: string,
  effectiveRole: UserRole,
  session: Pick<AuthSession, 'playerSheetId'>
): boolean {
  if (effectiveRole === 'dm') return true;
  if (!session.playerSheetId) return false;
  return session.playerSheetId === sheetId;
}

/**
 * Determina se o usuário atual pode alterar estrutura da ficha (atributos, perícias, nome, cartas vinculadas, dmNotes).
 */
export function canEditStructuralSheet(effectiveRole: UserRole): boolean {
  return effectiveRole === 'dm';
}

/**
 * Escolhe qual ficha deve abrir inicialmente conforme a sessão.
 */
export function resolveInitialSheetId(
  sheets: CharacterSheet[],
  session: Pick<AuthSession, 'playerSheetId'>,
  currentId: string | null
): string | null {
  if (sheets.length === 0) return null;
  if (currentId && sheets.some((s) => s.id === currentId)) return currentId;
  if (session.playerSheetId && sheets.some((s) => s.id === session.playerSheetId)) {
    return session.playerSheetId;
  }
  return sheets[0].id;
}

/**
 * Aplica um deslocamento de passos (+/- delta) ao primeiro dado (ou passo mais alto quando positivo)
 * mantendo compatibilidade com OP2 Beta 1.2 (passos d4..d12 humanos ou até d20 se permitido).
 */
export function applyStepModifierToPool(
  baseDice: DieStep[],
  stepDelta: number,
  allowParanormal = false
): DieStep[] {
  if (baseDice.length === 0 || stepDelta === 0) return [...baseDice];
  const next = [...baseDice];
  let remaining = Math.abs(stepDelta);
  const direction = stepDelta > 0 ? 1 : -1;

  // Distribui os passos pelos dados na ordem (priorizando o atributo/perícia principal)
  let guard = 0;
  while (remaining > 0 && guard < 16) {
    let changed = false;
    for (let i = 0; i < next.length && remaining > 0; i++) {
      const candidate = stepDie(next[i], direction, allowParanormal);
      if (candidate !== next[i]) {
        next[i] = candidate;
        remaining -= 1;
        changed = true;
      }
    }
    if (!changed) break;
    guard += 1;
  }

  return next;
}

/**
 * Constrói o rascunho de rolagem para um ataque do personagem.
 */
export function buildAttackRollDraft(sheet: CharacterSheet, attack: AttackEntry): DiceRollDraft {
  const attrDie = sheet.attributes[attack.attribute] ?? 'd6';
  const skillId = attack.skill as SkillId;
  const skillDie =
    skillId in sheet.skills
      ? sheet.skills[skillId]
      : findSpecializationDie(sheet, attack.skill) ?? 'd4';
  const extra = attack.extraDice ?? [];
  const dice: DieStep[] = [attrDie, skillDie, ...extra].slice(0, 4);

  const lowerDesc = attack.desc.toLowerCase();
  const hasCrit5 =
    lowerDesc.includes('crítico 5') ||
    lowerDesc.includes('critico 5') ||
    lowerDesc.includes('5 ou mais');

  return {
    label: attack.name,
    dice,
    dt: 7,
    critThreshold: hasCrit5 ? 5 : 6,
    useDreadDie: Boolean(sheet.dreadDie),
    sourceNote: attack.damageFormula ? `Dano: ${attack.damageFormula}` : undefined,
  };
}

function findSpecializationDie(sheet: CharacterSheet, name: string): DieStep | null {
  const needle = name.trim().toLowerCase();
  const apt = sheet.aptitudes.find((a) => a.name.trim().toLowerCase() === needle);
  if (apt) return apt.die;
  const craft = sheet.crafts.find((c) => c.name.trim().toLowerCase() === needle);
  if (craft) return craft.die;
  return null;
}

/**
 * Constrói rascunho de rolagem para uma perícia oficial.
 */
export function buildSkillRollDraft(
  sheet: CharacterSheet,
  skillId: SkillId,
  overrideAttribute?: AttributeKey
): DiceRollDraft {
  const def = SKILL_MAP[skillId];
  const attrKey = overrideAttribute ?? def.attribute;
  const attrLabel = ATTRIBUTES[attrKey].label;
  return {
    label: `${def.label} (${attrLabel})`,
    dice: [sheet.attributes[attrKey], sheet.skills[skillId]],
    useDreadDie: Boolean(sheet.dreadDie),
  };
}

/**
 * Extrai dica de rolagem inline da descrição de uma habilidade ou ritual (ex.: "d8 + d10", "DT 7").
 */
export function parseAbilityRollHint(
  sheet: CharacterSheet,
  ability: AbilityEntry
): DiceRollDraft | null {
  const text = ability.desc;
  const dtMatch = text.match(/\bDT\s*(\d{1,2})\b/i);
  const dt = dtMatch ? Number(dtMatch[1]) : undefined;

  // Caso explícito: "d8 + d10" ou "d6 + d8 + d6"
  const poolMatch = text.match(/\b(d(?:4|6|8|10|12|20))\s*\+\s*(d(?:4|6|8|10|12|20))(?:\s*\+\s*(d(?:4|6|8|10|12|20)))?/i);
  if (poolMatch) {
    const dice = [poolMatch[1], poolMatch[2], poolMatch[3]]
      .filter((d): d is string => Boolean(d))
      .map((d) => parseDieStep(d));
    return {
      label: ability.name,
      dice,
      dt,
      useDreadDie: Boolean(sheet.dreadDie),
    };
  }

  // Caso de dado avulso de bônus/cura: "2d4" ou "+d8"
  const multiDieMatch = text.match(/\b([2-4])(d(?:4|6|8|10|12|20))\b/i);
  if (multiDieMatch) {
    const count = Number(multiDieMatch[1]);
    const die = parseDieStep(multiDieMatch[2]);
    return {
      label: ability.name,
      dice: Array.from({ length: count }, () => die),
      dt,
      useDreadDie: false,
    };
  }

  // Caso mencione uma perícia conhecida com "teste" ou "testar"
  if (/test(?:e|ar)/i.test(text)) {
    const normalized = text.toLowerCase();
    for (const def of SKILLS) {
      const labelHead = def.label.split('|')[0].trim().toLowerCase();
      if (normalized.includes(labelHead)) {
        return {
          ...buildSkillRollDraft(sheet, def.id),
          label: `${ability.name} — ${def.label}`,
          dt,
        };
      }
    }
  }

  return null;
}

/**
 * Pontos restantes de um vínculo de Relação (0..3), armazenados em `sheet.clocks`
 * para sincronizar tanto pelo Mestre quanto pelo Jogador via `PlayerSheetPatch`.
 */
export function getRelationPointsRemaining(sheet: CharacterSheet, relationId: string): number {
  const clockId = `${BOND_CLOCK_PREFIX}${relationId}`;
  const clock = sheet.clocks.find((c) => c.id === clockId);
  if (!clock) return MAX_BOND_POINTS;
  return Math.max(0, Math.min(MAX_BOND_POINTS, MAX_BOND_POINTS - clock.filled));
}

export function setRelationPointsRemaining(
  clocks: ClockEntry[],
  relation: RelationEntry,
  remaining: number
): ClockEntry[] {
  const clampedRemaining = Math.max(0, Math.min(MAX_BOND_POINTS, remaining));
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

/**
 * Separa cartas vinculadas ao PJ e cartas pertencentes ao Grupo.
 */
export function getSheetLinkedCards(
  sheet: CharacterSheet,
  allCards: CardData[]
): {
  personalCards: CardData[];
  ritualCards: CardData[];
  partyCards: CardData[];
} {
  const assignedSet = new Set(sheet.assignedCardIds);
  const personalCards: CardData[] = [];
  const ritualCards: CardData[] = [];
  const partyCards: CardData[] = [];

  for (const card of allCards) {
    const belongsToSheet = assignedSet.has(card.id) || card.ownerSheetId === sheet.id;
    if (belongsToSheet) {
      if (card.tipo === 'ritual') {
        ritualCards.push(card);
      } else {
        personalCards.push(card);
      }
      continue;
    }

    const isPartyItem =
      !card.ownerSheetId &&
      card.tipo === 'item' &&
      (card.origem === 'Recursos e Relações do Grupo' ||
        card.sourceFile?.includes('Recursos e Relações do Grupo'));

    if (isPartyItem) {
      partyCards.push(card);
    }
  }

  return { personalCards, ritualCards, partyCards };
}

/**
 * Calcula quantas cargas totais uma carta possui (0 quando não usa cargas).
 */
export function getCardMaxCharges(card: CardData): number {
  if (card.cargas === 'unico') return 1;
  if (typeof card.cargas === 'number' && card.cargas > 0) return Math.floor(card.cargas);
  return 0;
}

/**
 * Retorna o número de cargas gastas de uma carta no contexto do PJ.
 */
export function getCardChargesUsed(sheet: CharacterSheet, card: CardData): number {
  const max = getCardMaxCharges(card);
  if (max === 0) return 0;
  const fromSheet = sheet.cardChargesUsed[card.id];
  const raw = typeof fromSheet === 'number' ? fromSheet : card.cargasUsadas ?? 0;
  return Math.max(0, Math.min(max, raw));
}

/** Carta de armadura equipada: item cujo título começa com "Armadura" e que tem cargas (1 carga = 1 PA). */
export function findArmorCard(cards: readonly CardData[]): CardData | null {
  return (
    cards.find((c) => c.tipo === 'item' && /^armadura/i.test(c.titulo.trim()) && getCardMaxCharges(c) > 0) ??
    null
  );
}

/** A barra de PA e as cargas da carta de armadura são a mesma coisa: PA atual = cargas restantes. */
export function syncArmorSheet(sheet: CharacterSheet, armor: CardData | null): CharacterSheet {
  if (!armor) return sheet;
  const max = getCardMaxCharges(armor);
  const current = Math.max(0, max - getCardChargesUsed(sheet, armor));
  if (sheet.pa.max === max && sheet.pa.current === current) return sheet;
  return { ...sheet, pa: { ...sheet.pa, max, current } };
}

/** Espelha no patch o outro lado da armadura: mexer na barra de PA grava as cargas, e vice-versa. */
export function syncArmorPatch(
  sheet: CharacterSheet,
  armor: CardData | null,
  patch: PlayerSheetPatch
): PlayerSheetPatch {
  if (!armor) return patch;
  const max = getCardMaxCharges(armor);
  const chargedUsed = patch.cardChargesUsed?.[armor.id];
  if (typeof chargedUsed === 'number') {
    return {
      ...patch,
      pa: { ...(patch.pa ?? sheet.pa), max, current: Math.max(0, max - Math.min(max, chargedUsed)) },
    };
  }
  if (patch.pa) {
    const current = Math.max(0, Math.min(max, patch.pa.current));
    return {
      ...patch,
      pa: { ...patch.pa, max, current },
      cardChargesUsed: { ...(patch.cardChargesUsed ?? sheet.cardChargesUsed), [armor.id]: max - current },
    };
  }
  return patch;
}

/**
 * Alterna o pip de índice `pipIndex` (0-based) de cargas gastas.
 * Clicar em um pip vazio marca até ele como gasto; clicar no último pip gasto desmarca-o.
 */
export function toggleCardChargePip(currentUsed: number, pipIndex: number, maxCharges: number): number {
  const target = pipIndex + 1;
  const next = currentUsed === target ? pipIndex : target;
  return Math.max(0, Math.min(maxCharges, next));
}

/**
 * Rola 1d20 + bônus de Patamar na tabela oficial de Lesões ou Traumas.
 */
export function rollLesionOrTraumaTable(
  kind: 'lesion' | 'trauma',
  tier: CharacterSheet['tier'],
  forcedD20?: number
): {
  d20: number;
  tierBonus: number;
  total: number;
  outcome: TableOutcome;
} {
  const d20 = forcedD20 !== undefined ? Math.max(1, Math.min(20, forcedD20)) : rollSingleDie(20);
  const tierBonus = TIER_BONUS[tier]?.tableBonus ?? 0;
  const total = d20 + tierBonus;
  const table = kind === 'lesion' ? LESION_TABLE : TRAUMA_TABLE;
  const outcome = lookupTableOutcome(table, total);
  return { d20, tierBonus, total, outcome };
}

/**
 * Gera o `PlayerSheetPatch` para aplicar uma Lesão ou Trauma diretamente na ficha,
 * incluindo efeitos numéricos imediatos previstos no Beta 1.2.
 */
export function buildLesionOrTraumaPatch(
  sheet: CharacterSheet,
  kind: 'lesion' | 'trauma',
  outcome: TableOutcome,
  incrementSceneCounter = true
): PlayerSheetPatch {
  const entry: ConditionEntry = {
    id: `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: outcome.name,
    category: kind === 'lesion' ? 'lesao' : 'trauma',
    permanent: outcome.severity === 'permanent' || outcome.severity === 'fatal',
    effect: outcome.effect,
  };

  if (kind === 'lesion') {
    const patch: PlayerSheetPatch = {
      lesionTestsInScene: incrementSceneCounter
        ? sheet.lesionTestsInScene + 1
        : sheet.lesionTestsInScene,
    };

    if (outcome.severity !== 'relief') {
      patch.lesions = [...sheet.lesions, entry];
    }

    if (outcome.name === 'Surto de adrenalina') {
      patch.pv = { ...sheet.pv, current: Math.min(sheet.pv.max, sheet.pv.current + 1) };
      patch.status = 'ferido';
    } else if (outcome.name === 'Laceração profunda') {
      const nextMax = Math.max(1, sheet.pv.max - 2);
      patch.pv = { ...sheet.pv, max: nextMax, current: Math.min(sheet.pv.current, nextMax) };
    } else if (outcome.name === 'Morte lenta') {
      patch.pv = { ...sheet.pv, current: Math.max(1, sheet.pv.current) };
      patch.status = 'moribundo';
    } else if (outcome.name === 'Morte súbita') {
      patch.pv = { ...sheet.pv, current: 0 };
      patch.status = 'inativo';
    }

    return patch;
  }

  // Trauma
  const patch: PlayerSheetPatch = {
    traumaTestsInScene: incrementSceneCounter
      ? sheet.traumaTestsInScene + 1
      : sheet.traumaTestsInScene,
  };

  if (outcome.severity !== 'relief') {
    patch.traumas = [...sheet.traumas, entry];
  }

  if (outcome.name === 'Injeção de ânimo') {
    patch.pd = { ...sheet.pd, current: Math.min(sheet.pd.max, sheet.pd.current + 1) };
  } else if (outcome.name === 'Chaga da alma') {
    const nextMax = Math.max(1, sheet.pd.max - 2);
    patch.pd = { ...sheet.pd, max: nextMax, current: Math.min(sheet.pd.current, nextMax) };
  } else if (outcome.name === 'Pânico') {
    patch.dreadDie = sheet.dreadDie ? stepDie(sheet.dreadDie, 1, false) : 'd6';
  } else if (outcome.name === 'Colapso total') {
    patch.pd = { ...sheet.pd, current: 0 };
    patch.status = 'inativo';
  }

  return patch;
}

/**
 * Formata uma rolagem em texto limpo para colar no chat / Discord / Obsidian.
 */
export function formatRollForClipboard(roll: RollResult): string {
  const diceText = roll.dice
    .map((d) => {
      const prefix = d.kind === 'dread' ? 'Pavor d' : d.kind === 'bonus' ? '+d' : 'd';
      const flags: string[] = [];
      if (d.dropped) flags.push('descartado');
      if (d.cancelled) flags.push('anulado');
      const flagStr = flags.length > 0 ? ` [${flags.join(', ')}]` : '';
      return `${prefix}${d.sides}: ${d.value}${flagStr}`;
    })
    .join(', ');

  const statusParts: string[] = [];
  if (roll.dt !== undefined) {
    statusParts.push(`DT ${roll.dt}: ${roll.success ? 'Sucesso' : 'Falha'}`);
  }
  if (roll.isCritSuccess) statusParts.push('SUCESSO CRÍTICO');
  if (roll.isCritFailure) statusParts.push('FALHA CRÍTICA');
  if (roll.dreadCleared) statusParts.push('Pavor encerrado (rolou 1)');

  const suffix = statusParts.length > 0 ? ` · ${statusParts.join(' · ')}` : '';
  return `${roll.actorName} — ${roll.label}: (${diceText}) → Total ${roll.total} | RA ${roll.ra} | RB ${roll.rb}${suffix}`;
}

/**
 * Gera o arquivo Markdown Obsidian da ficha usando `obsidian-exporter` e inicia download no browser.
 */
export function downloadSheetAsMarkdown(sheet: CharacterSheet, assignedCards: CardData[]): string {
  const markdown = exportSheetToMarkdown(sheet, assignedCards);
  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sheet.name}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  return markdown;
}

/**
 * Formata um número de lados para passo de dado legível.
 */
export function sidesToStep(sides: number): DieStep {
  for (const [step, s] of Object.entries(DIE_SIDES) as [DieStep, number][]) {
    if (s === sides) return step;
  }
  return 'd6';
}

/**
 * Iniciais gravadas para o selo/monograma do personagem.
 */
export function getCharacterMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !['de', 'da', 'do', 'dos', 'das'].includes(w.toLowerCase()));
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

/* ==========================================================================
   RETRATO REATIVO, DESCANSO OP2, LEMBRETE DE CONDIÇÕES E CONJURAÇÃO
   ========================================================================== */

export type PortraitVitalState = 'morrendo' | 'machucado' | 'perturbado' | 'estavel';

export const VITAL_STATE_LABELS: Record<PortraitVitalState, string> = {
  morrendo: 'Morrendo',
  machucado: 'Machucado',
  perturbado: 'Perturbado',
  estavel: 'Estável',
};

/**
 * Classifica o estado visual reativo do retrato a partir de PV e PD atuais.
 * Prioridade: Morrendo (PV <= 0) > Machucado (PV <= 50%) > Perturbado (PD <= 35%) > Estável.
 */
export function getSheetVitalState(sheet: Pick<CharacterSheet, 'pv' | 'pd'>): PortraitVitalState {
  if (sheet.pv.current <= 0) return 'morrendo';
  if (sheet.pv.max > 0 && sheet.pv.current <= sheet.pv.max * 0.5) return 'machucado';
  if (sheet.pd.max > 0 && sheet.pd.current <= sheet.pd.max * 0.35) return 'perturbado';
  return 'estavel';
}

/**
 * Total de marcas ativas (condições + lesões + traumas) para a Barra de Grupo.
 */
export function getSheetActiveMarksCount(
  sheet: Pick<CharacterSheet, 'conditions' | 'lesions' | 'traumas'>
): number {
  return sheet.conditions.length + sheet.lesions.length + sheet.traumas.length;
}

/** Em campo (estrada), Em estalagem/vila segura e Em Valgris (aplica sozinho as alas ativas). */
export type RestOptionId = 'camp' | 'inn' | 'valgris';

/** Dados de 1d4 do descanso em campo (PV e PD). */
export interface CampRestRolls {
  pv: number;
  pd: number;
}

export interface CastleRestBonuses {
  hasActiveCapela: boolean;
  hasActiveForja: boolean;
  hasActiveCozinha: boolean;
}

/**
 * Detecta instalações ativas do Castelo de Valgris relevantes ao descanso.
 */
export function detectCastleRestBonuses(nodes: readonly CastleNode[]): CastleRestBonuses {
  const hasActive = (keyword: string) =>
    nodes.some((node) => {
      if (node.status !== 'active') return false;
      const haystack = `${node.id} ${node.title}`.toLowerCase();
      return haystack.includes(keyword);
    });

  return {
    hasActiveCapela: hasActive('capela'),
    hasActiveForja: hasActive('forja'),
    hasActiveCozinha: hasActive('cozinha'),
  };
}

export interface RestRecoveryPreview {
  pvBefore: number;
  pvAfter: number;
  pvDelta: number;
  pdBefore: number;
  pdAfter: number;
  pdDelta: number;
  paBefore: number;
  paAfter: number;
  paDelta: number;
  resetsSceneTests: boolean;
  restoresPa: boolean;
}

/**
 * Calcula a recuperação de PV, PD e PA por tipo de descanso (Descanso, Viagem e Economia — Homebrew):
 * - Em campo (acampamento na estrada): +1d4 PV e +1d4 PD (`rolls`; sem rolagem, nada recupera), sem reparo de PA.
 * - Em estalagem ou vila segura: metade do máximo de PV e de PD, sem reparo de PA.
 * - Em Valgris: PV total; PD total com a Capela ativa, senão metade; PA total com a Forja ativa.
 *   As alas ativas do Castelo são detectadas sozinhas (`bonuses`).
 */
export function computeRestRecovery(
  sheet: Pick<CharacterSheet, 'pv' | 'pd' | 'pa' | 'lesionTestsInScene' | 'traumaTestsInScene'>,
  option: RestOptionId,
  bonuses: Pick<CastleRestBonuses, 'hasActiveForja'> & Partial<Pick<CastleRestBonuses, 'hasActiveCapela'>>,
  rolls?: CampRestRolls
): RestRecoveryPreview {
  const halfPv = Math.ceil(Math.max(0, sheet.pv.max) * 0.5);
  const halfPd = Math.ceil(Math.max(0, sheet.pd.max) * 0.5);
  const curPv = Math.max(0, sheet.pv.current);
  const curPd = Math.max(0, sheet.pd.current);

  let pvAfter: number;
  let pdAfter: number;
  if (option === 'camp') {
    pvAfter = Math.min(sheet.pv.max, curPv + (rolls?.pv ?? 0));
    pdAfter = Math.min(sheet.pd.max, curPd + (rolls?.pd ?? 0));
  } else if (option === 'inn') {
    pvAfter = Math.min(sheet.pv.max, curPv + halfPv);
    pdAfter = Math.min(sheet.pd.max, curPd + halfPd);
  } else {
    pvAfter = sheet.pv.max;
    pdAfter = bonuses.hasActiveCapela ? sheet.pd.max : Math.min(sheet.pd.max, curPd + halfPd);
  }

  const restoresPa = option === 'valgris' && bonuses.hasActiveForja && sheet.pa.max > 0;
  const paAfter = restoresPa ? sheet.pa.max : sheet.pa.current;

  return {
    pvBefore: sheet.pv.current,
    pvAfter,
    pvDelta: Math.max(0, pvAfter - sheet.pv.current),
    pdBefore: sheet.pd.current,
    pdAfter,
    pdDelta: Math.max(0, pdAfter - sheet.pd.current),
    paBefore: sheet.pa.current,
    paAfter,
    paDelta: Math.max(0, paAfter - sheet.pa.current),
    resetsSceneTests: sheet.lesionTestsInScene > 0 || sheet.traumaTestsInScene > 0,
    restoresPa,
  };
}

/**
 * Monta o `PlayerSheetPatch` completo de descanso (PV/PD/PA + zera contadores de cena).
 */
export function buildRestSheetPatch(
  sheet: CharacterSheet,
  option: RestOptionId,
  bonuses: Pick<CastleRestBonuses, 'hasActiveForja'> & Partial<Pick<CastleRestBonuses, 'hasActiveCapela'>>,
  rolls?: CampRestRolls
): PlayerSheetPatch {
  const recovery = computeRestRecovery(sheet, option, bonuses, rolls);
  const patch: PlayerSheetPatch = {
    pv: {
      ...sheet.pv,
      current: recovery.pvAfter,
      nonLethal: 0,
    },
    pd: {
      ...sheet.pd,
      current: recovery.pdAfter,
    },
    lesionTestsInScene: 0,
    traumaTestsInScene: 0,
  };

  if (recovery.restoresPa) {
    patch.pa = {
      ...sheet.pa,
      current: recovery.paAfter,
    };
  }

  if (sheet.status === 'ferido' || sheet.status === 'moribundo') {
    if (recovery.pvAfter > sheet.pv.max * 0.5) {
      patch.status = 'ativo';
    } else if (sheet.status === 'moribundo' && recovery.pvAfter > 0) {
      patch.status = 'ferido';
    }
  }

  return patch;
}

export const SUPPLY_DIE_LADDER: readonly DieStep[] = ['d4', 'd6', 'd8', 'd10', 'd12'] as const;

export interface SupplyDieRollOutcome {
  die: DieStep;
  rolled: number;
  steppedDown: boolean;
  exhausted: boolean;
  nextDie: DieStep | null;
}

/**
 * Rola o Dado de Suprimento (d12 -> d10 -> d8 -> d6 -> d4 -> esgotado).
 * Em resultado 1 ou 2, sinaliza queda de passo.
 */
export function rollSupplyDieCheck(
  currentDie: DieStep,
  forcedRoll?: number
): SupplyDieRollOutcome {
  const normalized: DieStep = SUPPLY_DIE_LADDER.includes(currentDie) ? currentDie : 'd6';
  const sides = DIE_SIDES[normalized];
  const rolled =
    forcedRoll !== undefined
      ? Math.max(1, Math.min(sides, Math.round(forcedRoll)))
      : rollSingleDie(sides);
  const steppedDown = rolled <= 2;

  if (!steppedDown) {
    return {
      die: normalized,
      rolled,
      steppedDown: false,
      exhausted: false,
      nextDie: normalized,
    };
  }

  const idx = SUPPLY_DIE_LADDER.indexOf(normalized);
  if (idx <= 0) {
    return {
      die: normalized,
      rolled,
      steppedDown: true,
      exhausted: true,
      nextDie: null,
    };
  }

  return {
    die: normalized,
    rolled,
    steppedDown: true,
    exhausted: false,
    nextDie: SUPPLY_DIE_LADDER[idx - 1],
  };
}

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

/**
 * Identifica se uma habilidade da ficha representa um ritual conjurável.
 */
export function isRitualAbility(ability: Pick<AbilityEntry, 'source' | 'name'>): boolean {
  if (ability.source === 'ritual') return true;
  return /\britual\b/i.test(ability.name);
}

/**
 * Extrai custo em PD de um ritual (priorizando `costPd`, com fallback para texto "N PD").
 */
export function extractRitualCostPd(ability: Pick<AbilityEntry, 'costPd' | 'desc'>): number {
  if (typeof ability.costPd === 'number' && Number.isFinite(ability.costPd) && ability.costPd > 0) {
    return Math.floor(ability.costPd);
  }
  const match = ability.desc.match(/(\d+)\s*PD\b/i);
  return match ? Number(match[1]) : 0;
}

/**
 * Extrai a DT explícita de um ritual (padrão 7 para 1º círculo).
 */
export function extractRitualDt(text: string | undefined, fallback = 7): number {
  if (!text) return fallback;
  const match = text.match(/\bDT\s*(\d{1,2})\b/i);
  return match ? Number(match[1]) : fallback;
}

/**
 * Calcula o patch operacional ao conjurar um ritual (gastando PD ou PV via Pagar com a Vida).
 */
export function computeRitualSpendPatch(
  sheet: Pick<CharacterSheet, 'pv' | 'pd'>,
  cost: number,
  payWithLife: boolean
): PlayerSheetPatch | null {
  const safeCost = Math.max(0, Math.floor(cost));
  if (safeCost === 0) return null;

  if (payWithLife) {
    return {
      pv: {
        ...sheet.pv,
        current: Math.max(0, sheet.pv.current - safeCost),
      },
    };
  }

  return {
    pd: {
      ...sheet.pd,
      current: Math.max(0, sheet.pd.current - safeCost),
    },
  };
}
