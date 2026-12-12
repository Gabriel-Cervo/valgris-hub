import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { buildCommandPaletteItems } from '../lib/command-palette';
import { ImprovTab } from '../features/dm/improv/ImprovTab';
import { FACTORY_TABLES, allTables } from '../lib/factory-tables';
import { generateNpc, generatePlace, rerollNpcField } from '../lib/improv-generators';
import { rollTable, uncoveredRolls } from '../lib/roll-tables';
import { CASTLE_TARGET, deliverLoot, parseLoot } from '../lib/loot';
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

describe('espólio em um toque (B5)', () => {
  it('reconhece prata e item', () => {
    expect(parseLoot('3 moedas de prata, em uma bolsa')).toMatchObject({ kind: 'silver', amount: 3 });
    expect(parseLoot('1 moeda de prata, num sapato')).toMatchObject({ kind: 'silver', amount: 1 });
    expect(parseLoot('Faca de caça bem afiada')).toMatchObject({ kind: 'item', title: 'Faca de caça bem afiada' });
  });

  it('entrega prata ao cofre mantendo castle.silver e resources.silver iguais, e registra', () => {
    const state = createInitialCampaignState();
    const before = state.castle.silver;
    const next = deliverLoot(state, parseLoot('4 moedas de prata'), CASTLE_TARGET);
    expect(next.castle.silver).toBe(before + 4);
    expect(next.resources.silver).toBe(before + 4);
    expect(next.dm?.sessionLog?.some((e) => e.kind === 'espolio')).toBe(true);
  });

  it('entrega prata e item a um PJ', () => {
    const state = createInitialCampaignState();
    const pc = state.sheets[0];
    const withSilver = deliverLoot(state, parseLoot('2 moedas de prata'), pc.id);
    expect(withSilver.sheets[0].silver).toBe((pc.silver ?? 0) + 2);
    const withItem = deliverLoot(state, parseLoot('Corda de cânhamo (15 metros)'), pc.id);
    const card = withItem.cards[withItem.cards.length - 1];
    expect(card.ownerSheetId).toBe(pc.id);
    expect(withItem.sheets[0].assignedCardIds).toContain(card.id);
  });
});

describe('atividade por PJ (C4)', () => {
  it('conta rolagens, acertos e críticos de cada ficha', async () => {
    const { pcActivity } = await import('../lib/pc-activity');
    const state = createInitialCampaignState();
    const id = state.sheets[0].id;
    const base = { actorName: 'x', label: 'Atletismo', dice: [], ra: 5, rb: 2, isCritSuccess: false, isCritFailure: false };
    const history = [
      { ...base, id: '1', timestamp: '2026-12-13T10:00:00Z', sheetId: id, total: 9, success: true },
      { ...base, id: '2', timestamp: '2026-12-13T10:05:00Z', sheetId: id, total: 4, success: false, isCritFailure: true },
      { ...base, id: '3', timestamp: '2026-12-13T10:06:00Z', sheetId: 'outro', total: 20 },
    ] as never[];
    const [a] = pcActivity(state, history);
    expect(a).toMatchObject({ rolls: 2, successRate: 50, critFailure: 1, highestTotal: 9, averageTotal: 6.5 });
    expect(a.timeline[0].id).toBe('2');
  });
});

describe('descansos no registro de atividade', () => {
  it('registra o descanso e não conta como rolagem', async () => {
    const { pcActivity } = await import('../lib/pc-activity');
    const { buildRestLogEntry, buildRestSheetPatch } = await import('../features/sheets/utils/rest');
    const state = createInitialCampaignState();
    const base = state.sheets[0];
    const sheet = { ...base, pv: { ...base.pv, current: base.pv.max - 3 }, pd: { ...base.pd, current: base.pd.max } };
    const patch = buildRestSheetPatch(sheet, 'camp', { hasActiveForja: false }, { pv: 2, pd: 4 });
    const entry = buildRestLogEntry(sheet, 'camp', patch);
    expect(entry.label).toBe('Descanso em campo · +2 PV');
    const [a] = pcActivity(state, [entry]);
    expect(a).toMatchObject({ rolls: 0, rests: 1, highestTotal: 0, averageTotal: null });
    expect(a.timeline[0].id).toBe(entry.id);
  });
});
