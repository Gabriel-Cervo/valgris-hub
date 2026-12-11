import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { buildCommandPaletteItems } from '../components/CommandPaletteModal';
import { ImprovTab } from '../features/dm/improv/ImprovTab';
import { FACTORY_TABLES, allTables } from '../lib/factory-tables';
import { generateNpc, generatePlace, rerollNpcField } from '../lib/improv-generators';
import { rollTable, uncoveredRolls } from '../lib/roll-tables';
import { appendLog } from '../lib/session-log';
import { createInitialCampaignState } from '../lib/seed-campaign';
import type { DmState } from '../types';

const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('tabelas de fábrica', () => {
  it('têm ids únicos, entradas e cobrem todos os números do dado', () => {
    const ids = new Set<string>();
    for (const t of FACTORY_TABLES) {
      expect(ids.has(t.id)).toBe(false);
      ids.add(t.id);
      expect(t.entries.length).toBeGreaterThan(0);
      expect(uncoveredRolls(t)).toEqual([]);
      expect(t.origin).toBe('fabrica');
    }
  });

  it('trazem o conjunto pedido: nomes, rumores, clima por estação, reação, complicação por elemento, oráculo, achados, lugar e ganchos', () => {
    const names = FACTORY_TABLES.map((t) => t.name).join(' | ');
    for (const part of [
      'Nomes masculinos',
      'Nomes femininos',
      'Sobrenomes',
      'Rumores de estalagem',
      'Clima — primavera',
      'Clima — verão',
      'Clima — outono',
      'Clima — inverno',
      'Reação de NPC',
      'Sangue',
      'Morte',
      'Conhecimento',
      'Energia',
      'Oráculo',
      'Achados e espólio',
      'Lugar — detalhes',
      'Ganchos de início forte',
      'pântano de morte',
    ]) {
      expect(names).toContain(part);
    }
    const reacao = FACTORY_TABLES.find((t) => t.id === 'fab-reacao-npc')!;
    expect(reacao.dice).toBe('2d6');
    expect(rollTable(reacao, seq(1, 1)).text).toMatch(/^Hostil/);
    expect(rollTable(reacao, seq(6, 6)).text).toMatch(/^Prestativo/);
    for (const id of ['fab-rumores', 'fab-achados', 'fab-ganchos']) {
      expect(FACTORY_TABLES.find((t) => t.id === id)?.dice).toBe('1d12');
    }
    const oraculo = FACTORY_TABLES.find((t) => t.id === 'fab-oraculo')!;
    expect(rollTable(oraculo, seq(1)).text).toMatch(/^Não, e/);
    expect(rollTable(oraculo, seq(6)).text).toMatch(/^Sim, e/);
  });

  it('a tabela do Mestre com o mesmo id substitui a de fábrica', () => {
    const mine = { ...FACTORY_TABLES[0], name: 'Minha', origin: 'custom' as const };
    const merged = allTables([mine]);
    expect(merged.find((t) => t.id === mine.id)?.name).toBe('Minha');
    expect(merged).toHaveLength(FACTORY_TABLES.length);
  });
});

describe('geradores', () => {
  it('NPC traz nome, ofício, voz e as 4 linhas do Guia de Escrita', () => {
    const npc = generateNpc(FACTORY_TABLES, 'feminino');
    for (const key of ['name', 'trade', 'trait', 'wants', 'knows', 'hides', 'underPressure'] as const) {
      expect(npc[key].length).toBeGreaterThan(2);
    }
    expect(npc.name.split(' ').length).toBeGreaterThanOrEqual(2);
  });

  it('rerrolar uma linha mexe só nela', () => {
    const npc = generateNpc(FACTORY_TABLES);
    const next = rerollNpcField(FACTORY_TABLES, npc, 'wants');
    expect(next.wants).not.toBe(npc.wants);
    expect({ ...next, wants: '' }).toEqual({ ...npc, wants: '' });
  });

  it('lugar tem nome e três detalhes distintos', () => {
    const place = generatePlace(FACTORY_TABLES);
    expect(place.name.length).toBeGreaterThan(4);
    expect(place.details).toHaveLength(3);
    expect(new Set(place.details).size).toBe(3);
  });
});

describe('diário da sessão', () => {
  it('acrescenta entradas por tipo', () => {
    const dm = createInitialCampaignState().dm as DmState;
    const next = appendLog(appendLog(dm, 'tabela', 'Oráculo: Sim'), 'viagem', 'Dia 2');
    expect(next.sessionLog?.map((e) => e.kind)).toEqual(['tabela', 'viagem']);
    expect(appendLog(dm, 'tabela', '   ')).toBe(dm);
  });
});

describe('Cmd+K e Improviso', () => {
  it('a paleta lista as ferramentas e todas as tabelas do Improviso (só Mestre)', () => {
    const state = createInitialCampaignState();
    const items = buildCommandPaletteItems(state, 'dm').filter((i) => i.category === 'improv');
    expect(items.length).toBe(4 + FACTORY_TABLES.length);
    expect(items.find((i) => i.title === 'NPC na hora')?.improv).toEqual({ section: 'npc' });
    expect(items.find((i) => i.id === 'improv-table:fab-oraculo')?.improv).toEqual({
      section: 'tabelas',
      tableId: 'fab-oraculo',
    });
    expect(buildCommandPaletteItems(state, 'player')).toEqual([]);
  });

  it('a aba Improviso renderiza com tabelas, NPC, lugar e segredos', () => {
    const state = createInitialCampaignState();
    const html = renderToStaticMarkup(
      React.createElement(ImprovTab, { state, dm: state.dm as DmState, onUpdateDm: vi.fn(), onUpdateState: vi.fn() })
    );
    expect(html).toContain('Tabelas');
    expect(html).toContain('NPC na hora');
    expect(html).toContain('Rumores de estalagem');
  });
});
