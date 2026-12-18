import { ATTRIBUTES, DIE_SIDES, SKILLS, SKILL_MAP, parseDieStep, stepDie } from '../../../lib/op2-rules';
import type { AbilityEntry, AttackEntry, AttributeKey, CharacterSheet, DieStep, RollResult, SkillId } from '../../../types';

export interface DiceRollDraft {
  label: string;
  dice: DieStep[];
  dt?: number;
  critThreshold?: number;
  useDreadDie?: boolean;
  sourceNote?: string;
  damageFormula?: string;
}

/** Calcula prévia numérica de dano OP2 quando a fórmula usa RA/RB (ex.: "RA + 2", "RB + 1", "RA"). */
export function evaluateAttackDamagePreview(
  formula: string,
  ra: number,
  rb: number,
  isCritSuccess = false
): { formula: string; computed: number | null; critHint?: string } {
  const clean = formula.trim();
  if (!clean) return { formula: '', computed: null };
  const match = /^(RA|RB)\s*(?:([+-])\s*(\d+))?$/i.exec(clean);
  if (!match) {
    return {
      formula: clean,
      computed: null,
      ...(isCritSuccess ? { critHint: 'Crítico: some os 2 maiores dados.' } : {}),
    };
  }
  const base = match[1].toUpperCase() === 'RB' ? rb : ra;
  const mod = match[3] ? Number.parseInt(match[3], 10) * (match[2] === '-' ? -1 : 1) : 0;
  return {
    formula: clean,
    computed: Math.max(0, base + mod),
    ...(isCritSuccess ? { critHint: 'Crítico: some as 2 maiores rolagens ao bônus.' } : {}),
  };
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
    damageFormula: attack.damageFormula || undefined,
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
 * Formata um número de lados para passo de dado legível.
 */
export function sidesToStep(sides: number): DieStep {
  for (const [step, s] of Object.entries(DIE_SIDES) as [DieStep, number][]) {
    if (s === sides) return step;
  }
  return 'd6';
}
