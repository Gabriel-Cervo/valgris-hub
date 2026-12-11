import { describe, expect, it } from 'vitest';
import {
  CHASE_PRESETS,
  CREATURE_TABLE,
  breathDice,
  createChase,
  createStealth,
  discardMatches,
  limitFor,
  nextChaseRound,
  rollHiding,
  runCreaturePhase,
  runnersBelowLimit,
  setRunnerPa,
  spendBreath,
} from '../lib/scenes';

const sheets = [
  { id: 'a', skills: { vigor: 'd8' } },
  { id: 'b', skills: { vigor: 'd4' } },
] as never[];

describe('perseguição', () => {
  it('fôlego é metade do Vigor em dados d6', () => {
    expect([breathDice('d4'), breathDice('d6'), breathDice('d8'), breathDice('d10'), breathDice('d12')]).toEqual([2, 3, 4, 5, 6]);
  });

  it('limites do Pântano e quem fica abaixo', () => {
    let chase = createChase(sheets, CHASE_PRESETS[0]);
    expect(chase.runners.map((r) => r.breath)).toEqual([4, 2]);
    chase = nextChaseRound(chase);
    expect(limitFor(chase)).toBe(5);
    chase = setRunnerPa(chase, 'a', 6);
    expect(runnersBelowLimit(chase).map((r) => r.sheetId)).toEqual(['b']);
    expect(nextChaseRound(nextChaseRound(nextChaseRound(chase))).round).toBe(4);
  });

  it('gastar fôlego rola d6 e nunca passa do que resta', () => {
    const chase = createChase(sheets);
    const out = spendBreath(chase, 'b', 5, () => 3);
    expect(out.rolled).toEqual([3, 3]);
    expect(out.chase.runners[1].breath).toBe(0);
  });
});

describe('furtividade', () => {
  it('dados de esconderijo ficam com o valor rolado e em ordem decrescente', () => {
    const rolls = [3, 6];
    const st = rollHiding(createStealth(sheets), 'a', ['d8', 'd8'], () => rolls.shift() as number);
    expect(st.hiding.a).toEqual([6, 3]);
  });

  it('busca descobre todos os dados com o mesmo valor', () => {
    expect(discardMatches([6, 3, 3], [3])).toEqual([6]);
  });

  it('d10 = 3 procura todos com d10 e descarta os iguais', () => {
    const base = { ...createStealth(sheets), hiding: { a: [7, 2], b: [5] } };
    const seq = [3, 7]; // d10 da tabela, depois a busca
    const out = runCreaturePhase(base, () => seq.shift() as number);
    expect(out.d10).toBe(3);
    expect(out.stealth.hiding).toEqual({ a: [2], b: [5] });
    expect(CREATURE_TABLE).toHaveLength(10);
  });
});
