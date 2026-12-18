import { describe, expect, it } from 'vitest';
import { evaluateAttackDamagePreview } from '../features/sheets/sheet-utils';

describe('evaluateAttackDamagePreview', () => {
  it('calcula fórmulas de dano OP2 com RA e RB', () => {
    expect(evaluateAttackDamagePreview('RA + 2', 7, 3)).toEqual({
      formula: 'RA + 2',
      computed: 9,
    });
    expect(evaluateAttackDamagePreview('RB + 1', 8, 4)).toEqual({
      formula: 'RB + 1',
      computed: 5,
    });
    expect(evaluateAttackDamagePreview('RA', 6, 2, true)).toEqual({
      formula: 'RA',
      computed: 6,
      critHint: 'Crítico: some as 2 maiores rolagens ao bônus.',
    });
  });

  it('preserva fórmulas livres sem quebrar', () => {
    const out = evaluateAttackDamagePreview('2d6 + fogo', 7, 2);
    expect(out.formula).toBe('2d6 + fogo');
    expect(out.computed).toBeNull();
  });
});
