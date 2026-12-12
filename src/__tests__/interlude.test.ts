import { describe, expect, it } from 'vitest';
import {
  advanceClock,
  appendPrepNote,
  buildFiresidePdPatch,
  craftDt,
  craftTests,
  firesideTheme,
  skillTest,
  trainingSlices,
} from '../features/sheets/sheet-utils';
import { applyPlayerSheetPatch } from '../lib/sanitize';
import vaultSnapshot from '../data/vault-snapshot.json';
import type { VaultSnapshot } from '../types';

const sheet = (vaultSnapshot as unknown as VaultSnapshot).sheets[0];

describe('Interlúdios (Homebrew OP2)', () => {
  it('sorteia um dos 4 temas da Fogueira pelo 1d4', () => {
    expect(firesideTheme(1).suit).toBe('Copas');
    expect(firesideTheme(4).suit).toBe('Paus');
  });

  it('recupera PD sem passar do máximo', () => {
    const hurt = { ...sheet, pd: { current: sheet.pd.max - 1, max: sheet.pd.max } };
    const rested = applyPlayerSheetPatch(hurt, buildFiresidePdPatch(hurt, 4));
    expect(rested.pd.current).toBe(sheet.pd.max);
  });

  it('anota bônus sem apagar a Vantagem de Preparação nem duplicar', () => {
    expect(appendPrepNote(undefined, 'Fogueira')).toBe('Fogueira');
    expect(appendPrepNote('Aço afiado', 'Fogueira')).toBe('Aço afiado · Fogueira');
    expect(appendPrepNote('Aço afiado · Fogueira', 'Fogueira')).toBe('Aço afiado · Fogueira');
  });

  it('monta os testes com atributo + perícia e Ofícios da ficha, com DT −3 no conserto', () => {
    expect(skillTest(sheet, 'vigor').dice).toEqual([sheet.attributes.fisico, sheet.skills.vigor]);
    const withCraft = { ...sheet, crafts: [{ name: 'Metalurgia', die: 'd8' as const }] };
    expect(craftTests(withCraft)[0]).toMatchObject({
      label: 'Ofício (Metalurgia)',
      dice: [sheet.attributes.mente, 'd8'],
    });
    expect(craftDt(10, true)).toBe(7);
    expect(craftDt(10, false)).toBe(10);
  });

  it('pede 3 fatias até d6/d8, 4 até d10/d12 e nada acima de d12', () => {
    expect(trainingSlices('d4')).toBe(3);
    expect(trainingSlices('d6')).toBe(3);
    expect(trainingSlices('d8')).toBe(4);
    expect(trainingSlices('d10')).toBe(4);
    expect(trainingSlices('d12')).toBeNull();
  });

  it('abre o relógio, preenche 1 (ou 2 com teste) e marca como completo sem passar do total', () => {
    const first = advanceClock([], { title: 'Treino', kind: 'treino', total: 3, testPassed: false });
    expect(first.clock.filled).toBe(1);
    expect(first.completed).toBe(false);
    const second = advanceClock(first.clocks, {
      clockId: first.clock.id,
      title: 'Treino',
      kind: 'treino',
      total: 3,
      testPassed: true,
    });
    expect(second.clocks).toHaveLength(1);
    expect(second.clock.filled).toBe(3);
    expect(second.completed).toBe(true);
  });
});
