/** Cenas de Perseguição e Furtividade (vault: 06 - Sistema). Lógica pura, rolador injetável. */
import type { ChaseScene, CharacterSheet, DieStep, StealthScene } from '../types';
import { rollSingleDie } from './op2-rules';
import type { DieRoller } from './roll-tables';

const dieSides = (d: DieStep): number => Number(d.slice(1));

/** Dados de fôlego (d6) = metade do Vigor, em passos: d4→2, d6→3, d8→4, d10→5, d12→6. */
export function breathDice(vigor: DieStep | undefined): number {
  const sides = vigor ? dieSides(vigor) : 4;
  return Math.max(2, Math.min(6, sides / 2));
}

export interface ChasePreset {
  id: string;
  label: string;
  rounds: number;
  limits: Array<{ round: number; pa: number }>;
  consequence: string;
}

export const CHASE_PRESETS: readonly ChasePreset[] = [
  {
    id: 'pantano',
    label: 'Pântano (enxurrada)',
    rounds: 4,
    limits: [
      { round: 2, pa: 5 },
      { round: 3, pa: 15 },
      { round: 4, pa: 25 },
    ],
    consequence: 'Arrastado: não age mais e sofre d6 por rodada até o fim.',
  },
  {
    id: 'cruachan',
    label: 'Cruachan (Ellén Trechend)',
    rounds: 5,
    limits: [
      { round: 3, pa: 15 },
      { round: 4, pa: 20 },
      { round: 5, pa: 30 },
    ],
    consequence: 'Alcançado: morre (só o de menor PA em cada limite).',
  },
  {
    id: 'livre',
    label: 'Livre (~5 PA por rodada)',
    rounds: 4,
    limits: [
      { round: 2, pa: 10 },
      { round: 3, pa: 15 },
      { round: 4, pa: 20 },
    ],
    consequence: 'Alcançado: defina a consequência da cena.',
  },
];

export function createChase(
  sheets: Pick<CharacterSheet, 'id' | 'skills'>[],
  preset: ChasePreset = CHASE_PRESETS[0],
  name = 'Perseguição'
): ChaseScene {
  return {
    name,
    rounds: preset.rounds,
    round: 1,
    limits: preset.limits.map((l) => ({ ...l })),
    consequence: preset.consequence,
    runners: sheets.map((s) => ({ sheetId: s.id, pa: 0, breath: breathDice(s.skills?.vigor) })),
  };
}

export const limitFor = (chase: ChaseScene, round = chase.round) =>
  chase.limits.find((l) => l.round === round)?.pa ?? null;

/** Quem está abaixo do limite da rodada atual (e ainda não foi alcançado). */
export function runnersBelowLimit(chase: ChaseScene) {
  const limit = limitFor(chase);
  if (limit === null) return [];
  return chase.runners.filter((r) => !r.caught && r.pa < limit);
}

export function setRunnerPa(chase: ChaseScene, sheetId: string, pa: number): ChaseScene {
  const value = Math.max(0, Math.min(999, Math.round(pa)));
  return { ...chase, runners: chase.runners.map((r) => (r.sheetId === sheetId ? { ...r, pa: value } : r)) };
}

/** Gasta (ou recupera, delta<0) dados de fôlego e devolve os valores rolados. */
export function spendBreath(
  chase: ChaseScene,
  sheetId: string,
  count: number,
  roller: DieRoller = rollSingleDie
): { chase: ChaseScene; rolled: number[] } {
  const runner = chase.runners.find((r) => r.sheetId === sheetId);
  if (!runner) return { chase, rolled: [] };
  const n = Math.max(0, Math.min(count, runner.breath));
  const rolled = Array.from({ length: n }, () => roller(6));
  return {
    chase: { ...chase, runners: chase.runners.map((r) => (r === runner ? { ...r, breath: r.breath - n } : r)) },
    rolled,
  };
}

export const recoverBreath = (chase: ChaseScene, sheetId: string, count = 2): ChaseScene => ({
  ...chase,
  runners: chase.runners.map((r) => (r.sheetId === sheetId ? { ...r, breath: Math.min(9, r.breath + count) } : r)),
});

export const toggleCaught = (chase: ChaseScene, sheetId: string): ChaseScene => ({
  ...chase,
  runners: chase.runners.map((r) => (r.sheetId === sheetId ? { ...r, caught: !r.caught } : r)),
});

export function nextChaseRound(chase: ChaseScene): ChaseScene {
  return { ...chase, round: Math.min(chase.rounds, chase.round + 1) };
}

// ── Furtividade ──────────────────────────────────────────────────────────────

export function createStealth(sheets: Pick<CharacterSheet, 'id'>[], areaName = 'Primeira área', areaNeed = 4): StealthScene {
  return {
    areaName,
    areaNeed,
    areaProgress: 0,
    round: 1,
    phase: 'personagens',
    hiding: Object.fromEntries(sheets.map((s) => [s.id, []])),
  };
}

/** Teste de esconderijo: os dados não somam, ficam com o valor rolado para cima. */
export function rollHiding(
  stealth: StealthScene,
  sheetId: string,
  dice: DieStep[],
  roller: DieRoller = rollSingleDie
): StealthScene {
  const rolled = dice.map((d) => roller(dieSides(d))).sort((a, b) => b - a);
  return { ...stealth, hiding: { ...stealth.hiding, [sheetId]: rolled } };
}

export const isHidden = (stealth: StealthScene, sheetId: string) => (stealth.hiding[sheetId] ?? []).length > 0;

export function setHidingDice(stealth: StealthScene, sheetId: string, dice: number[]): StealthScene {
  return { ...stealth, hiding: { ...stealth.hiding, [sheetId]: [...dice].sort((a, b) => b - a) } };
}

export type CreatureAction =
  | { d10: number; text: string; search?: { who: 'todos'; dice: Array<[number, number]> } }
  | { d10: number; text: string; searchOne: true };

export const CREATURE_TABLE: readonly CreatureAction[] = [
  { d10: 1, text: 'O Mestre diz dois números à escolha: todos descartam esconderijos com esses valores.' },
  { d10: 2, text: 'Sopro na nuca: uma criatura chega muito perto de um personagem. Ele escolhe ficar parado (perde 2d6 PD) ou sair de perto (perde um dado de esconderijo).' },
  { d10: 3, text: 'Procuram todos, rolando d10.', search: { who: 'todos', dice: [[1, 10]] } },
  { d10: 4, text: 'Procuram todos, rolando 2d8.', search: { who: 'todos', dice: [[2, 8]] } },
  { d10: 5, text: 'Procuram todos, rolando 3d6.', search: { who: 'todos', dice: [[3, 6]] } },
  { d10: 6, text: 'Procuram todos, rolando d8.', search: { who: 'todos', dice: [[1, 8]] } },
  { d10: 7, text: 'Procuram todos, rolando 2d6. Uma criatura salta na direção de um personagem.', search: { who: 'todos', dice: [[2, 6]] } },
  { d10: 8, text: 'Procuram um personagem: d12, 2d10 ou 3d8, conforme o maior esconderijo dele (d12 → d12; d10 → 2d10; d8 ou menor → 3d8).', searchOne: true },
  { d10: 9, text: 'Procuram um personagem: d10, 2d8 ou 3d6, pela mesma lógica.', searchOne: true },
  { d10: 10, text: 'As criaturas param por um momento. Não procuram nesta rodada.' },
];

/** Descarta de `hiding` todo dado com valor igual a algum dos rolados (cada valor rolado descobre os iguais). */
export function discardMatches(hiding: number[], searchRolled: number[]): number[] {
  const found = new Set(searchRolled);
  return hiding.filter((v) => !found.has(v));
}

export interface CreaturePhaseResult {
  stealth: StealthScene;
  d10: number;
  text: string;
  searchRolled: number[];
}

/** Rola a fase das criaturas e já aplica as buscas "todos". Buscas em um alvo ficam para o Mestre (sorteio do alvo). */
export function runCreaturePhase(stealth: StealthScene, roller: DieRoller = rollSingleDie): CreaturePhaseResult {
  const d10 = roller(10);
  const row = CREATURE_TABLE[d10 - 1];
  let hiding = stealth.hiding;
  let searchRolled: number[] = [];
  if ('search' in row && row.search) {
    searchRolled = row.search.dice.flatMap(([n, sides]) => Array.from({ length: n }, () => roller(sides)));
    hiding = Object.fromEntries(Object.entries(hiding).map(([id, dice]) => [id, discardMatches(dice, searchRolled)]));
  }
  const summary =
    searchRolled.length > 0 ? `${row.text} Rolagem: ${searchRolled.join(', ')}.` : row.text;
  return {
    stealth: { ...stealth, hiding, lastCreatureAction: `d10 ${d10}: ${summary}` },
    d10,
    text: summary,
    searchRolled,
  };
}

export function nextStealthPhase(stealth: StealthScene): StealthScene {
  return stealth.phase === 'personagens'
    ? { ...stealth, phase: 'criaturas' }
    : { ...stealth, phase: 'personagens', round: stealth.round + 1 };
}

export const addProgress = (stealth: StealthScene, delta: number): StealthScene => ({
  ...stealth,
  areaProgress: Math.max(0, Math.min(stealth.areaNeed, stealth.areaProgress + delta)),
});
