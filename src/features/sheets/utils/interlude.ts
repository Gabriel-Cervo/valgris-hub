import { SKILL_MAP, stepDie } from '../../../lib/op2-rules';
import { newId } from '../../../lib/id';
import type { CharacterSheet, ClockEntry, DieStep, PlayerSheetPatch, SkillId } from '../../../types';

/*
 * Interlúdios (Homebrew): Fogueira — "Descanso, Viagem e Economia" §3; Tempo no Castelo —
 * "Gerenciamento de Base". Os textos das perguntas vêm da Tabela de Encontros §9.
 */

export interface FiresideTheme {
  roll: 1 | 2 | 3 | 4;
  suit: string;
  title: string;
  question: string;
}

export const FIRESIDE_THEMES: readonly FiresideTheme[] = [
  {
    roll: 1,
    suit: 'Copas',
    title: 'Quem ficou para trás',
    question:
      'Quem o seu personagem deixou em outra vila, casa ou estrada — e o que essa pessoa diria se o visse agora?',
  },
  {
    roll: 2,
    suit: 'Espadas',
    title: 'Medo ou marca antiga',
    question:
      'Qual foi a primeira vez em que o seu personagem sentiu medo de verdade (antes mesmo de Wissembach ou Valgris)?',
  },
  {
    roll: 3,
    suit: 'Ouros',
    title: 'Um desejo simples',
    question:
      'Se o inverno passasse em paz e o Outro Lado não existisse, que vida ou ofício simples o seu personagem escolheria?',
  },
  {
    roll: 4,
    suit: 'Paus',
    title: 'Segredo ou arrependimento',
    question: 'Que promessa quebrada, dívida ou erro do passado o seu personagem prefere não contar em voz alta?',
  },
];

export const firesideTheme = (roll: number): FiresideTheme =>
  FIRESIDE_THEMES[Math.min(3, Math.max(0, Math.round(roll) - 1))];

/** Recompensa "+1d4 PD": soma a rolagem sem passar do máximo. */
export function buildFiresidePdPatch(sheet: Pick<CharacterSheet, 'pd'>, roll: number): PlayerSheetPatch {
  return { pd: { ...sheet.pd, current: Math.max(sheet.pd.current, Math.min(sheet.pd.max, sheet.pd.current + roll)) } };
}

/** Junta uma anotação à Vantagem de Preparação sem apagar a que já existe. */
export function appendPrepNote(current: string | undefined, note: string): string {
  const base = (current ?? '').trim();
  if (!base) return note;
  return base.includes(note) ? base : `${base} · ${note}`;
}

export const FIRESIDE_BONUS_NOTE = 'Fogueira: +d4 em 1 teste na próxima cena';

export type CastleActivityId = 'lesao' | 'treino' | 'fabricar' | 'ritual' | 'trauma' | 'relacao';

export const CASTLE_ACTIVITIES: ReadonlyArray<{ id: CastleActivityId; title: string; summary: string }> = [
  {
    id: 'lesao',
    title: 'Superar lesão',
    summary:
      'Relógio de 3 fatias (moderada) ou 4 (perda severa). Cada fase preenche 1; teste DT 10 da perícia afetada ou Vigor dá +1. Completo: +3 PD máximos e parte da penalidade some (o Mestre ajusta).',
  },
  {
    id: 'treino',
    title: 'Treinar perícia',
    summary:
      '+1 passo temporário até o próximo abrigo. Com um Mestre (d10+) na perícia, abre um Relógio de Treino: 1 fatia por fase, +1 com teste DT 10. Completo: o passo vira permanente.',
  },
  {
    id: 'fabricar',
    title: 'Fabricar ou consertar',
    summary:
      'Ofício, Medicina ou Sobrevivência. DT 7 (simples), 10 (comum), 13 (complexo) ou 16 (raro); para consertar item ou Pontos de Armadura, DT −3.',
  },
  {
    id: 'ritual',
    title: 'Estudar ou aprender ritual',
    summary: 'Decifrar um símbolo, copiar páginas para o caderno ou consultar a Biblioteca Infinita (com o Mestre).',
  },
  {
    id: 'trauma',
    title: 'Tratar trauma',
    summary: 'Dedicar tempo a curar um trauma curável (5–14). A Capela dá +1 passo. O Mestre decide o teste.',
  },
  {
    id: 'relacao',
    title: 'Fortalecer relação',
    summary: 'Uma cena breve com outro personagem ou morador para criar ou evoluir uma Relação.',
  },
];

export const CRAFT_DIFFICULTIES: ReadonlyArray<{ id: string; label: string; dt: number }> = [
  { id: 'simples', label: 'Simples', dt: 7 },
  { id: 'comum', label: 'Comum', dt: 10 },
  { id: 'complexo', label: 'Complexo ou tático', dt: 13 },
  { id: 'raro', label: 'Raro', dt: 16 },
];

export const craftDt = (dt: number, repair: boolean): number => (repair ? dt - 3 : dt);

export interface InterludeTestOption {
  id: string;
  label: string;
  dice: [DieStep, DieStep];
}

/** Atributo + perícia da ficha, na forma que o motor de rolagem espera. */
export function skillTest(sheet: Pick<CharacterSheet, 'attributes' | 'skills'>, id: SkillId): InterludeTestOption {
  const skill = SKILL_MAP[id];
  return { id, label: skill.label, dice: [sheet.attributes[skill.attribute], sheet.skills[id]] };
}

/** Perícias de fabricação: cada Ofício especializado da ficha, mais Ofício, Medicina e Sobrevivência. */
export function craftTests(sheet: Pick<CharacterSheet, 'attributes' | 'skills' | 'crafts'>): InterludeTestOption[] {
  const oficio = SKILL_MAP.oficio;
  const specialized: InterludeTestOption[] = sheet.crafts.map((craft) => ({
    id: `craft:${craft.name}`,
    label: `${oficio.label} (${craft.name})`,
    dice: [sheet.attributes[oficio.attribute], craft.die],
  }));
  return [
    ...specialized,
    skillTest(sheet, 'oficio'),
    skillTest(sheet, 'medicina'),
    skillTest(sheet, 'sobrevivencia'),
  ];
}

/** Treinar até d6/d8 pede 3 fatias; até d10/d12, 4. `null` se não há mais passo humano. */
export function trainingSlices(current: DieStep): 3 | 4 | null {
  if (current === 'd12' || current === 'd20') return null;
  const target = stepDie(current, 1);
  return target === 'd6' || target === 'd8' ? 3 : 4;
}

export interface ClockPhaseInput {
  /** Relógio existente; vazio abre um novo com os dados abaixo. */
  clockId?: string;
  title: string;
  kind: ClockEntry['kind'];
  total: number;
  testPassed: boolean;
}

/** Uma fase de abrigo dedicada a um relógio: +1 fatia, +1 extra se o teste passou. */
export function advanceClock(
  clocks: readonly ClockEntry[],
  input: ClockPhaseInput
): { clocks: ClockEntry[]; clock: ClockEntry; completed: boolean } {
  const gain = input.testPassed ? 2 : 1;
  const existing = input.clockId ? clocks.find((c) => c.id === input.clockId) : undefined;
  const base: ClockEntry = existing ?? {
    id: newId('clock'),
    title: input.title,
    kind: input.kind,
    filled: 0,
    total: input.total,
  };
  const clock = { ...base, filled: Math.min(base.total, base.filled + gain) };
  const next = existing ? clocks.map((c) => (c.id === clock.id ? clock : c)) : [...clocks, clock];
  return { clocks: next, clock, completed: clock.filled >= clock.total };
}
