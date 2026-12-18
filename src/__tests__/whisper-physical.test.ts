import { describe, expect, it } from 'vitest';
import { buildPhysicalBlindRoll } from '../components/WhisperOverlay';

describe('buildPhysicalBlindRoll', () => {
  it('calcula total, RA, RB e anulação por Pavor a partir de dados físicos', () => {
    const res = buildPhysicalBlindRoll('Mente + Percepção', ['d8', 'd6'], [6, 4], 'd6', 6);
    expect(res.total).toBe(4); // 6 anulado pelo Pavor 6
    expect(res.ra).toBe(6);
    expect(res.rb).toBe(4);
    expect(res.dreadDieValue).toBe(6);
    expect(res.dice[0]?.cancelled).toBe(true);
  });

  it('detecta sucesso crítico, falha crítica e dissipação de Pavor no 1', () => {
    const crit = buildPhysicalBlindRoll('Físico + Luta', ['d8', 'd8'], [7, 7]);
    expect(crit.isCritSuccess).toBe(true);
    expect(crit.total).toBe(14);

    const fumble = buildPhysicalBlindRoll('Físico + Luta', ['d6', 'd6'], [1, 1], 'd6', 1);
    expect(fumble.isCritFailure).toBe(true);
    expect(fumble.dreadCleared).toBe(true);
  });
});
