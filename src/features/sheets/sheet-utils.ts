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
  CharacterSheet,
  ClockEntry,
  ConditionEntry,
  DieStep,
  PlayerSheetPatch,
  RelationEntry,
  RollResult,
  SkillId,
  UserRole,
} from '../../types';

export const BOND_CLOCK_PREFIX = 'bond-pips:';
export const MAX_BOND_POINTS = 3;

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
