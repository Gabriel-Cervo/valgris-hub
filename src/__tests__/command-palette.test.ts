import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '../components/AppShell';
import {
  buildCommandPaletteItems,
  countMatchesByCategory,
  fuzzyMatchScore,
  normalizeSearchText,
  searchCommandPaletteItems,
} from '../lib/command-palette';
import { CommandPaletteModal } from '../components/CommandPaletteModal';
import { ShortcutsDialog } from '../components/ShortcutsDialog';
import { OP2_QUICK_RULES } from '../lib/op2-quick-rules';
import { COMBAT_PHASES, ESSENTIAL_CONDITIONS, MEMBRANE_STATES } from '../lib/op2-rules';
import { createInitialCampaignState } from '../lib/seed-campaign';
import * as storeModule from '../lib/store';
import type { CampaignContextValue } from '../lib/store';
import type { CampaignState } from '../types';

function makeTestCampaign(): CampaignState {
  const base = createInitialCampaignState('franca-medieval');
  if (base.dm) {
    base.dm.threats = [
      {
        id: 't-flautista',
        name: 'O Flautista',
        element: 'morte',
        role: 'chefe',
        level: 4,
        pv: 32,
        rd: '2',
        presence: '1d6 PD (Disciplina DT 10)',
        attributes: { fisico: 'd8', mente: 'd10', emocao: 'd10' },
        skillsText: 'Atuação d12, Furtividade d8, Luta d8',
        description: 'FIGURA ESGUIA ENVOLTA EM LODO.',
        attacks: [{ name: 'Melodia Cortante', desc: 'Teste d10 + d10 · Dano RA + 3.' }],
        abilities: [{ name: 'Eco do Órgão', desc: 'Atrai crianças próximas.' }],
        strategy: [{ name: 'Fuga', desc: 'Evita combate direto.' }],
        anchors: [{ name: 'Flauta de Osso', desc: 'Arrancada no Salão do Órgão.' }],
        caseName: 'A Canção da Montanha',
        dmNotes: 'SEGREDO_AMEACA_FLAUTISTA',
      },
      {
        id: 't-lobo',
        name: 'Lobo Rubro',
        element: 'sangue',
        role: 'lacaio',
        level: 2,
        pv: 14,
        rd: '1',
        presence: '1d4 PD',
        attributes: { fisico: 'd8', mente: 'd4', emocao: 'd6' },
        skillsText: 'Luta d8, Percepção d8',
        attacks: [{ name: 'Mordida', desc: 'Teste d8 + d8 · Dano RA + 2.' }],
        abilities: [],
        strategy: [],
        anchors: [],
        caseName: 'A Noite de Yule',
        dmNotes: 'SEGREDO_AMEACA_LOBO_RUBRO',
      },
    ];
    base.dm.challenges = [
      {
        id: 'poi-altar',
        name: 'Altar da Capela',
        type: 'ponto-de-interesse',
        caseName: 'A Noite de Yule',
        scene: 'Cena 1',
        state: 'Intacto',
        description: 'Um altar coberto de cera.',
        skills: 'Percepção · Bruxaria',
        solutionPiece: 'Selo de Prata',
        challenges: [],
        information: [
          { name: 'Percepção 7', desc: 'Marcas de unhas na pedra.', revealed: false },
          { name: 'Bruxaria 10', desc: 'Círculo de Sangue sob o pano.', revealed: true },
        ],
        interactions: [],
        resources: [],
        context: 'SEGREDO_POI_PADRE_OCULTOU_SELO',
      },
    ];
  }

  base.hexcrawl.hexes = [
    {
      q: 0,
      r: 0,
      elevationMeters: 420,
      heightLevel: 3,
      baseTile: 'grass',
      baseRotation: 0,
      terrainFeature: null,
      terrainRotation: 0,
      poiModel: 'castle',
      poiRotation: 0,
      visibility: 'populated',
      title: 'Castelo de Valgris',
      description: 'Fortaleza nos Vosges.',
      secretNotes: 'SEGREDO_HEX_CRIPTA_TORRE',
    },
    {
      q: 1,
      r: -1,
      elevationMeters: 310,
      heightLevel: 2,
      baseTile: 'grass',
      baseRotation: 0,
      terrainFeature: 'trees',
      terrainRotation: 0,
      poiModel: null,
      poiRotation: 0,
      visibility: 'rumored',
      title: '',
      description: '',
      rumorTitle: 'Clareira dos Sussurros',
      rumorDescription: 'Lenhadores evitam o local ao cair da noite.',
      secretNotes: 'SEGREDO_HEX_CLAREIRA_LOBO',
    },
    {
      q: 2,
      r: 0,
      elevationMeters: 280,
      heightLevel: 1,
      baseTile: 'grass',
      baseRotation: 0,
      terrainFeature: null,
      terrainRotation: 0,
      poiModel: null,
      poiRotation: 0,
      visibility: 'hidden',
      title: '',
      description: '',
    },
  ];

  return base;
}

function makeMockCtx(
  state: CampaignState,
  overrides: Partial<CampaignContextValue> = {}
): CampaignContextValue {
  return {
    state,
    rawState: state,
    sync: { kind: 'local' },
    session: {
      role: 'dm',
      slug: 'franca-medieval',
      gmSecret: 'valgris-mestre',
      playerSheetId: null,
      playerPin: null,
      previewAsPlayer: false,
      mode: 'local',
    },
    isDm: true,
    effectiveRole: 'dm',
    loading: false,
    saving: false,
    notice: null,
    error: null,
    whispers: [],
    sessionFeedback: [],
    sendWhisper: vi.fn(),
    dismissWhisper: vi.fn(),
    submitBlindRoll: vi.fn(),
    submitSessionFeedback: vi.fn(),
    updateCampaign: vi.fn(),
    updatePlayerSheet: vi.fn(),
    appendRoll: vi.fn(),
    publishToSupabase: vi.fn(),
    resetFromVaultSnapshot: vi.fn(),
    switchToDm: vi.fn(),
    switchToPlayer: vi.fn(),
    togglePreviewAsPlayer: vi.fn(),
    setPlayerPin: vi.fn(),
    dismissNotice: vi.fn(),
    ...overrides,
  };
}

describe('OP2 Quick Rules (op2-quick-rules.ts)', () => {
  it('inclui os blocos essenciais e coincide 100% com op2-rules.ts', () => {
    const ids = OP2_QUICK_RULES.map((r) => r.id);
    expect(ids).toContain('rule-dts-passos');
    expect(ids).toContain('rule-combat-phases');
    expect(ids).toContain('rule-conditions');
    expect(ids).toContain('rule-membrane');
    expect(ids).toContain('rule-rest-supply');
    expect(ids).toContain('rule-pay-with-life');
    expect(ids).toContain('rule-dread-escalation');

    const combatRule = OP2_QUICK_RULES.find((r) => r.id === 'rule-combat-phases')!;
    for (const phase of COMBAT_PHASES) {
      expect(combatRule.rows.some((row) => row.label === phase.label)).toBe(true);
    }

    const condRule = OP2_QUICK_RULES.find((r) => r.id === 'rule-conditions')!;
    for (const cond of ESSENTIAL_CONDITIONS) {
      expect(condRule.rows.some((row) => row.label === cond.name && row.note === cond.effect)).toBe(
        true
      );
    }

    const membraneRule = OP2_QUICK_RULES.find((r) => r.id === 'rule-membrane')!;
    for (const state of MEMBRANE_STATES) {
      expect(
        membraneRule.rows.some((row) => row.label === state.label && row.note === state.ruleSummary)
      ).toBe(true);
    }
  });
});

describe('Paleta de Comandos — Indexação e Busca Fuzzy', () => {
  it('indexa todas as 7 categorias para DM e ignora hexes sem título nem rumorTitle', () => {
    const state = makeTestCampaign();
    const items = buildCommandPaletteItems(state, 'dm');

    const byCategory = (cat: string) => items.filter((i) => i.category === cat);
    expect(byCategory('threat')).toHaveLength(2);
    expect(byCategory('poi')).toHaveLength(1);
    expect(byCategory('sheet').length).toBe(state.sheets.length);
    expect(byCategory('rule').length).toBe(OP2_QUICK_RULES.length);
    expect(byCategory('castle').length).toBe(state.castle.nodes.length);
    expect(byCategory('card').length).toBe(state.cards.length);

    // Apenas os 2 hexes com title ou rumorTitle devem entrar (ignora hex (2,0) vazio)
    const hexItems = byCategory('hex');
    expect(hexItems).toHaveLength(2);
    expect(hexItems.map((h) => h.title)).toEqual(['Castelo de Valgris', 'Clareira dos Sussurros']);
  });

  it('normaliza acentos e ranqueia match exato/prefixo acima de substring e corpo', () => {
    expect(normalizeSearchText('Céline — Percepção')).toBe('celine — percepcao');

    const exact = fuzzyMatchScore('O Flautista', {
      title: 'O Flautista',
      subtitle: 'Morte · Chefe',
      keywords: 'morte',
      body: '',
    });
    const prefix = fuzzyMatchScore('O Flaut', {
      title: 'O Flautista',
      subtitle: 'Morte · Chefe',
      keywords: 'morte',
      body: '',
    });
    const subseq = fuzzyMatchScore('fltst', {
      title: 'O Flautista',
      subtitle: 'Morte · Chefe',
      keywords: 'morte',
      body: '',
    });
    const bodyOnly = fuzzyMatchScore('flautista', {
      title: 'Altar da Capela',
      subtitle: 'POI',
      keywords: '',
      body: 'Pista ligada ao flautista na montanha.',
    });

    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(subseq);
    expect(subseq).toBeGreaterThan(bodyOnly);
    expect(bodyOnly).toBeGreaterThan(0);
  });

  it('busca por múltiplos tokens, acentos, notas secretas e filtra por categoria', () => {
    const state = makeTestCampaign();
    const items = buildCommandPaletteItems(state, 'dm');

    // Multi-token: ameaça de sangue
    const wolfResults = searchCommandPaletteItems(items, 'lobo sangue');
    expect(wolfResults.length).toBeGreaterThan(0);
    expect(wolfResults[0].item.id).toBe('threat:t-lobo');

    // Busca sem acento em PJ (Céline)
    const celineResults = searchCommandPaletteItems(items, 'celine', 'sheet');
    expect(celineResults.some((r) => normalizeSearchText(r.item.title).includes('celine'))).toBe(
      true
    );

    // Busca por regra rápida (Pagar com a Vida / DT 10)
    const lifeResults = searchCommandPaletteItems(items, 'pagar vida', 'rule');
    expect(lifeResults[0]?.item.id).toBe('rule:rule-pay-with-life');

    // Busca por secretNotes do hex
    const secretHexResults = searchCommandPaletteItems(items, 'SEGREDO_HEX_CLAREIRA_LOBO');
    expect(secretHexResults).toHaveLength(1);
    expect(secretHexResults[0].item.category).toBe('hex');
    expect(secretHexResults[0].item.title).toBe('Clareira dos Sussurros');

    // Contagem por categoria bate com o total
    const counts = countMatchesByCategory(items, 'valgris');
    const sum =
      counts.threat +
      counts.poi +
      counts.sheet +
      counts.rule +
      counts.castle +
      counts.hex +
      counts.card;
    expect(counts.all).toBe(sum);
    expect(counts.hex).toBeGreaterThanOrEqual(1);
  });
});

/** Os componentes leem estado e ações por hooks separados; o mock vale para os três. */
function spyCampaignHooks() {
  const spies = [
    vi.spyOn(storeModule, 'useCampaign'),
    vi.spyOn(storeModule, 'useCampaignState'),
    vi.spyOn(storeModule, 'useCampaignActions'),
  ];
  return {
    mockReturnValue(value: ReturnType<typeof storeModule.useCampaign>) {
      for (const s of spies) (s as unknown as { mockReturnValue: (v: unknown) => void }).mockReturnValue(value);
    },
    mockRestore() {
      for (const s of spies) s.mockRestore();
    },
  };
}

describe('Paleta de Comandos — Guarda Anti-Spoiler (DM-only)', () => {
  it('buildCommandPaletteItems retorna vazio quando effectiveRole !== dm', () => {
    const state = makeTestCampaign();
    expect(buildCommandPaletteItems(state, 'player')).toEqual([]);
  });

  it('CommandPaletteModal nunca renderiza para jogador ou DM em prévia de jogador', () => {
    const state = makeTestCampaign();
    const spy = spyCampaignHooks();

    // 1. Jogador comum
    spy.mockReturnValue(
      makeMockCtx(state, {
        isDm: false,
        effectiveRole: 'player',
        session: {
          role: 'player',
          slug: 'franca-medieval',
          gmSecret: null,
          playerSheetId: 'pj-celine',
          playerPin: null,
          previewAsPlayer: false,
          mode: 'local',
        },
      })
    );
    const playerHtml = renderToStaticMarkup(
      React.createElement(CommandPaletteModal, {
        open: true,
        onClose: vi.fn(),
        onSelectTab: vi.fn(),
      })
    );
    expect(playerHtml).toBe('');
    expect(playerHtml).not.toContain('SEGREDO_AMEACA_FLAUTISTA');
    expect(playerHtml).not.toContain('SEGREDO_POI_PADRE_OCULTOU_SELO');
    expect(playerHtml).not.toContain('SEGREDO_HEX_CRIPTA_TORRE');

    // 2. DM em previewAsPlayer
    spy.mockReturnValue(
      makeMockCtx(state, {
        isDm: true,
        effectiveRole: 'player',
        session: {
          role: 'dm',
          slug: 'franca-medieval',
          gmSecret: 'valgris-mestre',
          playerSheetId: null,
          playerPin: null,
          previewAsPlayer: true,
          mode: 'local',
        },
      })
    );
    const previewHtml = renderToStaticMarkup(
      React.createElement(CommandPaletteModal, {
        open: true,
        onClose: vi.fn(),
        onSelectTab: vi.fn(),
      })
    );
    expect(previewHtml).toBe('');

    // 3. DM ativo renderiza paleta com Quick Peek e sem classes anti-padrão R3
    spy.mockReturnValue(makeMockCtx(state));
    const dmHtml = renderToStaticMarkup(
      React.createElement(CommandPaletteModal, {
        open: true,
        onClose: vi.fn(),
        onSelectTab: vi.fn(),
      })
    );
    expect(dmHtml).toContain('Paleta de comandos do Mestre');
    expect(dmHtml).toContain('O Flautista');
    expect(dmHtml).toContain('Lobo Rubro');
    expect(dmHtml).toContain('SEGREDO_AMEACA_LOBO_RUBRO');
    expect(dmHtml).not.toMatch(/rounded-xl|rounded-2xl|font-bold|transition-all|bg-slate-/);

    spy.mockRestore();
  });

  it('AppShell exibe botão ⌘K e ShortcutsDialog lista ⌘/Ctrl+K apenas para DM', () => {
    const state = makeTestCampaign();
    const spy = spyCampaignHooks();

    // Jogador: sem botão ⌘K mesmo se callback fosse passado por engano
    spy.mockReturnValue(
      makeMockCtx(state, {
        isDm: false,
        effectiveRole: 'player',
      })
    );
    const playerShellHtml = renderToStaticMarkup(
      React.createElement(AppShell, {
        activeTab: 'sheets',
        onSelectTab: vi.fn(),
        onOpenCommandPalette: vi.fn(),
        children: React.createElement('div', null, 'conteudo'),
      })
    );
    expect(playerShellHtml).not.toContain('⌘K');
    expect(playerShellHtml).not.toContain('Sussurros');

    // DM em prévia: sem botão ⌘K
    spy.mockReturnValue(
      makeMockCtx(state, {
        isDm: true,
        effectiveRole: 'player',
        session: {
          role: 'dm',
          slug: 'franca-medieval',
          gmSecret: 'valgris-mestre',
          playerSheetId: null,
          playerPin: null,
          previewAsPlayer: true,
          mode: 'local',
        },
      })
    );
    const previewShellHtml = renderToStaticMarkup(
      React.createElement(AppShell, {
        activeTab: 'sheets',
        onSelectTab: vi.fn(),
        onOpenCommandPalette: vi.fn(),
        children: React.createElement('div', null, 'conteudo'),
      })
    );
    expect(previewShellHtml).not.toContain('⌘K');
    expect(previewShellHtml).not.toContain('Sussurros');

    // DM ativo: botão ⌘K presente
    spy.mockReturnValue(makeMockCtx(state));
    const dmShellHtml = renderToStaticMarkup(
      React.createElement(AppShell, {
        activeTab: 'sheets',
        onSelectTab: vi.fn(),
        onOpenCommandPalette: vi.fn(),
        children: React.createElement('div', null, 'conteudo'),
      })
    );
    expect(dmShellHtml).toContain('⌘K');
    expect(dmShellHtml).toContain('Sussurros');

    // ShortcutsDialog respeita isDm
    const playerShortcuts = renderToStaticMarkup(
      React.createElement(ShortcutsDialog, { isDm: false, onClose: vi.fn() })
    );
    expect(playerShortcuts).not.toContain('Paleta de comandos');

    const dmShortcuts = renderToStaticMarkup(
      React.createElement(ShortcutsDialog, { isDm: true, onClose: vi.fn() })
    );
    expect(dmShortcuts).toContain('Paleta de comandos');
    expect(dmShortcuts).toContain('⌘/Ctrl');

    spy.mockRestore();
  });
});
