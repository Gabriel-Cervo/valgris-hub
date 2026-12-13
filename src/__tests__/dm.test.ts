import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  addThreatToEncounter,
  adjustCombatantHp,
  advanceEncounterPhase,
  buildCampaignMarkdownBundle,
  DmRestrictedView,
  DmScreenPage,
  filterChallenges,
  filterThreats,
  groupPoiInformationBySkill,
  mergeImportedNotesIntoCampaign,
  parseObsidianInput,
  parseThreatAttackDice,
  poiFreeInformation,
  poiInfoLockedBy,
  rollThreatAttack,
  toggleCombatantCondition,
} from '../features/dm';
import { createInitialCampaignState } from '../lib/seed-campaign';
import * as storeModule from '../lib/store';
import type { CampaignContextValue } from '../lib/store';
import type { EncounterState, PointOfInterestEntry, ThreatEntry } from '../types';

function makeThreat(overrides: Partial<ThreatEntry> = {}): ThreatEntry {
  return {
    id: 'threat-lobo-cinzento',
    name: 'Lobo Cinzento',
    element: 'sangue',
    role: 'lacaio',
    level: 2,
    pv: 14,
    rd: '1',
    presence: '1d4 PD (Disciplina DT 7)',
    attributes: { fisico: 'd8', mente: 'd4', emocao: 'd6' },
    skillsText: 'Luta d8, Percepção d8, Furtividade d6',
    immunities: '—',
    oppression: 'Oprimido por Morte (+1 passo)',
    description: 'UM LOBO ESQUÁLIDO DE OLHOS VERMELHOS.',
    attacks: [
      {
        name: 'Ataque corpo a corpo — Mordida',
        desc: 'Teste d8 + d8 · Dano RA + 2.',
      },
      {
        name: 'Ataque à distância — Uivo Rubro',
        desc: 'Teste d6 + d6 · DT 9 · Dano RA.',
      },
    ],
    abilities: [{ name: 'Matilha', desc: '+d4 quando outro lobo está adjacente.' }],
    strategy: [{ name: 'Tática', desc: 'Cerca o alvo isolado.' }],
    legend: 'Os lobos que provam sangue sob a lua cheia não voltam à mata.',
    anchors: [{ name: 'Âncora — Presa de Ferro', desc: 'Cravada no pinheiro antigo.' }],
    caseName: 'A Noite de Yule',
    status: 'em preparação',
    ...overrides,
  };
}

function makePoi(overrides: Partial<PointOfInterestEntry> = {}): PointOfInterestEntry {
  return {
    id: 'poi-yule-altar',
    name: 'Altar da Capela',
    type: 'ponto-de-interesse',
    caseName: 'A Noite de Yule',
    scene: 'Cena 1 - Chegada',
    order: 'Ponto 1',
    state: 'Intacto',
    description: 'Um altar frio coberto de cera derretida.',
    related: 'Cripta',
    skills: 'Percepção · Bruxaria',
    solutionPiece: 'Selo de prata escondido',
    challenges: [{ name: 'Gaveta Trancada — Crime (DT 9)', desc: 'Abre o fundo falso.' }],
    information: [
      { name: 'Bruxaria 10', desc: 'A cera pulsa como sangue.', revealed: false },
      { name: 'Percepção 6', desc: 'Há marcas de unhas na pedra.', revealed: false },
      { name: 'Bruxaria 6', desc: 'Um círculo incompleto sob o pano.', revealed: true },
    ],
    interactions: [{ name: 'Interagir — Erguer o pano', desc: 'Revela o símbolo.' }],
    resources: [{ name: 'Selo de Prata', desc: 'Dentro da gaveta.', taken: false }],
    context: 'SEGREDO EXCLUSIVO DO DM: O padre ocultou o selo para impedir o ritual.',
    persistentState: 'Após aberto, o altar perde a aura fria.',
    ...overrides,
  };
}

function makeEncounter(overrides: Partial<EncounterState> = {}): EncounterState {
  return {
    active: false,
    name: 'Emboscada na Neve',
    round: 1,
    currentPhase: 'geral',
    membraneState: 'danificada',
    countdownName: 'Avanço da Nevasca',
    countdownCurrent: 0,
    countdownMax: 5,
    combatants: [],
    dmNotes: '',
    ...overrides,
  };
}

describe('DM Screen — Guarda de Papel (anti-spoiler)', () => {
  it('DmRestrictedView exibe tela discreta sem vazar dados do DM', () => {
    const html = renderToStaticMarkup(React.createElement(DmRestrictedView));
    expect(html).toContain('Acesso restrito ao Mestre');
    expect(html).not.toContain('SEGREDO EXCLUSIVO DO DM');
  });

  it('DmScreenPage bloqueia acesso quando jogador (isDm=false) ou em prévia (previewAsPlayer=true)', () => {
    const baseState = createInitialCampaignState('franca-medieval');
    baseState.dm = {
      threats: [makeThreat({ name: 'Ameaça Secreta X' })],
      challenges: [makePoi()],
      encounter: makeEncounter(),
      playerPins: { celine: '9876' },
      sessionNotes: 'Nota ultra secreta',
    };

    const makeMockCtx = (overrides: Partial<CampaignContextValue>): CampaignContextValue => ({
      state: baseState,
      rawState: baseState,
      sync: { kind: 'local' },
      session: {
        role: 'player',
        slug: 'franca-medieval',
        gmSecret: null,
        playerSheetId: 'celine',
        playerPin: null,
        previewAsPlayer: false,
        mode: 'local',
      },
      isDm: false,
      effectiveRole: 'player',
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
    });

    // 1. Jogador puro
    const spy = vi.spyOn(storeModule, 'useCampaign').mockReturnValue(makeMockCtx({}));
    const playerHtml = renderToStaticMarkup(React.createElement(DmScreenPage));
    expect(playerHtml).toContain('Acesso restrito ao Mestre');
    expect(playerHtml).not.toContain('Ameaça Secreta X');
    expect(playerHtml).not.toContain('SEGREDO EXCLUSIVO DO DM');
    expect(playerHtml).not.toContain('9876');

    // 2. DM em modo "Ver como Jogador" (previewAsPlayer=true)
    spy.mockReturnValue(
      makeMockCtx({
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
    const previewHtml = renderToStaticMarkup(React.createElement(DmScreenPage));
    expect(previewHtml).toContain('Acesso restrito ao Mestre');
    expect(previewHtml).toContain('Sair da prévia de jogador');
    expect(previewHtml).not.toContain('Ameaça Secreta X');
    expect(previewHtml).not.toContain('SEGREDO EXCLUSIVO DO DM');

    // 3. DM real (sem prévia) vê o Escudo Tático no padrão Dossiê de Ferro e Lacre
    spy.mockReturnValue(
      makeMockCtx({
        isDm: true,
        effectiveRole: 'dm',
        session: {
          role: 'dm',
          slug: 'franca-medieval',
          gmSecret: 'valgris-mestre',
          playerSheetId: null,
          playerPin: null,
          previewAsPlayer: false,
          mode: 'local',
        },
      })
    );
    const dmHtml = renderToStaticMarkup(React.createElement(DmScreenPage));
    expect(dmHtml).toContain('Ferramentas do Mestre');
    expect(dmHtml).toContain('Ameaça Secreta X');
    expect(dmHtml).not.toMatch(/rounded-xl|rounded-2xl|bg-slate-|bg-cobalt-|font-bold|transition-all/);

    spy.mockRestore();
  });
});

describe('DM Screen — Ameaças, Filtros e Rolagem de Ataques', () => {
  it('filtra ameaças por elemento, papel, caso e texto', () => {
    const list = [
      makeThreat({ id: 't1', name: 'Lobo Rubro', element: 'sangue', role: 'lacaio', caseName: 'A Noite de Yule' }),
      makeThreat({ id: 't2', name: 'O Flautista', element: 'morte', role: 'chefe', caseName: 'A Canção da Montanha' }),
      makeThreat({ id: 't3', name: 'Espectro da Torre', element: 'conhecimento', role: 'forca-invencivel', caseName: 'O Castelo Sem Nome' }),
    ];

    expect(
      filterThreats(list, { query: '', element: 'morte', role: 'all', caseName: 'all' }).map((t) => t.id)
    ).toEqual(['t2']);

    expect(
      filterThreats(list, { query: '', element: 'all', role: 'forca-invencivel', caseName: 'all' }).map((t) => t.id)
    ).toEqual(['t3']);

    expect(
      filterThreats(list, { query: 'flautista', element: 'all', role: 'all', caseName: 'A Canção da Montanha' }).map((t) => t.id)
    ).toEqual(['t2']);
  });

  it('extrai dados, DT, dano e fase de ataques de ameaças e executa rolagem OP2', () => {
    const threat = makeThreat();
    const melee = parseThreatAttackDice(threat.attacks[0], threat);
    expect(melee.dice).toEqual(['d8', 'd8']);
    expect(melee.phase).toBe('corpo-a-corpo');
    expect(melee.dt).toBe(7);
    expect(melee.damageFormula).toBe('RA + 2');

    const ranged = parseThreatAttackDice(threat.attacks[1], threat);
    expect(ranged.dice).toEqual(['d6', 'd6']);
    expect(ranged.phase).toBe('distancia');
    expect(ranged.dt).toBe(9);

    const secretRoll = rollThreatAttack(threat, threat.attacks[0], { secret: true });
    expect(secretRoll.secret).toBe(true);
    expect(secretRoll.actorName).toBe('Lobo Cinzento');
    expect(secretRoll.dice).toHaveLength(2);
    expect(secretRoll.total).toBeGreaterThanOrEqual(2);
    expect(secretRoll.total).toBeLessThanOrEqual(16);
    expect(secretRoll.ra).toBeGreaterThanOrEqual(secretRoll.rb);

    const publicRoll = rollThreatAttack(threat, threat.attacks[1], {
      secret: false,
      actorName: 'Lobo Cinzento 2',
    });
    expect(publicRoll.secret).toBe(false);
    expect(publicRoll.actorName).toBe('Lobo Cinzento 2');
  });
});

describe('DM Screen — Pontos de Interesse & Quadro de Informações', () => {
  it('agrupa Quadro de Informações por perícia e ordena por DT crescente preservando índices originais', () => {
    const poi = makePoi();
    const grouped = groupPoiInformationBySkill(poi.information);

    expect(grouped).toHaveLength(2);
    const bruxaria = grouped.find((g) => g.skill === 'Bruxaria');
    expect(bruxaria).toBeDefined();
    expect(bruxaria?.entries.map((e) => e.dt)).toEqual([6, 10]);
    expect(bruxaria?.entries.map((e) => e.index)).toEqual([2, 0]);
    expect(bruxaria?.entries[0].entry.revealed).toBe(true);

    const percepcao = grouped.find((g) => g.skill === 'Percepção');
    expect(percepcao?.entries.map((e) => e.dt)).toEqual([6]);
    expect(percepcao?.entries[0].index).toBe(1);
  });

  it('separa as pistas trancadas por desafio de acesso das pistas livres', () => {
    const poi = makePoi({
      challenges: [
        { name: 'Porta selada', desc: '' },
        { name: 'Guarda', desc: '' },
      ],
      information: [
        { name: 'Bruxaria 10', desc: 'Atrás da porta', lockedBy: 'Porta selada' },
        { name: 'Percepção 6', desc: 'Livre' },
        { name: 'Bruxaria 6', desc: 'Desafio apagado volta a ser livre', lockedBy: 'Cofre' },
      ],
    });
    const free = poiFreeInformation(poi).flatMap((g) => g.entries.map((e) => e.index));
    expect(free.sort()).toEqual([1, 2]);
    const locked = poiInfoLockedBy(poi, 'Porta selada').flatMap((g) => g.entries);
    expect(locked.map((e) => e.index)).toEqual([0]);
    expect(locked[0].dt).toBe(10);
    expect(poiInfoLockedBy(poi, 'Guarda')).toEqual([]);
  });

  it('filtra Pontos de Interesse por caso, cena, estado normalizado e texto', () => {
    const list = [
      makePoi({ id: 'p1', name: 'Altar', state: 'intacto', caseName: 'Caso A', scene: 'Cena 1' }),
      makePoi({ id: 'p2', name: 'Cripta', state: 'Investigado', caseName: 'Caso A', scene: 'Cena 2' }),
      makePoi({ id: 'p3', name: 'Torre', state: 'Esgotado', caseName: 'Caso B', scene: 'Cena 1' }),
    ];

    expect(
      filterChallenges(list, { query: '', caseName: 'Caso A', scene: 'all', state: 'Intacto' }).map(
        (c) => c.id
      )
    ).toEqual(['p1']);

    expect(
      filterChallenges(list, { query: 'cripta', caseName: 'all', scene: 'Cena 2', state: 'all' }).map(
        (c) => c.id
      )
    ).toEqual(['p2']);
  });
});

describe('DM Screen — Rastreador de Encontro (Fases do OP2 Beta 1.2)', () => {
  it('adiciona múltiplas instâncias numeradas sem colisão e renomeia instância única existente', () => {
    const threat = makeThreat({ name: 'Lobo' });
    let enc = makeEncounter();

    // 1st single add -> "Lobo"
    enc = addThreatToEncounter(enc, threat, 1);
    expect(enc.active).toBe(true);
    expect(enc.combatants.map((c) => c.name)).toEqual(['Lobo']);

    // Adding 2 more -> renames existing to "Lobo 1" and adds "Lobo 2", "Lobo 3"
    enc = addThreatToEncounter(enc, threat, 2);
    expect(enc.combatants.map((c) => c.name)).toEqual(['Lobo 1', 'Lobo 2', 'Lobo 3']);
    expect(enc.combatants.every((c) => c.pvCurrent === 14 && c.pvMax === 14)).toBe(true);
  });

  it('avança exatamente pelas 3 fases do OP2 Beta 1.2 e reinicia ações na nova rodada', () => {
    const threat = makeThreat({ name: 'Bandido' });
    let enc = addThreatToEncounter(makeEncounter(), threat, 1);
    enc = {
      ...enc,
      combatants: enc.combatants.map((c) => ({
        ...c,
        actedThisRound: true,
        declaredPhase: 'corpo-a-corpo',
      })),
    };

    expect(enc.round).toBe(1);
    expect(enc.currentPhase).toBe('geral');

    enc = advanceEncounterPhase(enc);
    expect(enc.round).toBe(1);
    expect(enc.currentPhase).toBe('distancia');
    expect(enc.combatants[0].actedThisRound).toBe(true);

    enc = advanceEncounterPhase(enc);
    expect(enc.round).toBe(1);
    expect(enc.currentPhase).toBe('corpo-a-corpo');

    // Wrapping to Round 2 resets actedThisRound and declaredPhase
    enc = advanceEncounterPhase(enc);
    expect(enc.round).toBe(2);
    expect(enc.currentPhase).toBe('geral');
    expect(enc.combatants[0].actedThisRound).toBe(false);
    expect(enc.combatants[0].declaredPhase).toBeNull();
  });

  it('ajusta PV com clamping [0..pvMax] e alterna condições de combatentes', () => {
    const threat = makeThreat({ pv: 10 });
    let enc = addThreatToEncounter(makeEncounter(), threat, 1);
    const id = enc.combatants[0].id;

    enc = adjustCombatantHp(enc, id, -15);
    expect(enc.combatants[0].pvCurrent).toBe(0);

    enc = adjustCombatantHp(enc, id, 25);
    expect(enc.combatants[0].pvCurrent).toBe(10);

    enc = toggleCombatantCondition(enc, id, 'Vulnerável');
    expect(enc.combatants[0].conditions).toEqual(['Vulnerável']);

    enc = toggleCombatantCondition(enc, id, 'Vulnerável');
    expect(enc.combatants[0].conditions).toEqual([]);
  });
});

describe('DM Screen — Importar & Exportar Obsidian (.md & statblock)', () => {
  it('detecta tanto notas Markdown completas quanto blocos statblock YAML colados diretamente', () => {
    const rawStatblock = `layout: OP2 - Criatura Morte
name: Sombra do Poço
elemento: Morte
papel: Lacaio
nivel: Nível 2
hp: 12
rd: "1"
presenca: "1d4 PD"
atributos:
  - d6
  - d4
  - d8
pericias: "Furtividade d8, Luta d6"
ataques:
  - name: "Toque Gélido"
    desc: "Teste d6 + d6 · Dano RA + 1."`;

    const parsed = parseObsidianInput(rawStatblock);
    expect(parsed.kind).toBe('threat');
    if (parsed.kind === 'threat') {
      expect(parsed.threat.name).toBe('Sombra do Poço');
      expect(parsed.threat.element).toBe('morte');
      expect(parsed.threat.pv).toBe(12);
    }

    const poiMd = `---
tipo: ponto de interesse
caso: A Noite de Yule
estado: intacto
---

# Poço Congelado

\`\`\`statblock
layout: OP2 - Ponto de Interesse
nome: Poço Congelado
estado: Intacto
descricao: >
  Água negra congelada com marcas circulares.
pericias: "Percepção · Bruxaria"
informacoes:
  - name: "Percepção 6"
    desc: "Há uma chave presa sob o gelo."
contexto: >
  A chave abre o portão sul.
\`\`\``;

    const parsedPoi = parseObsidianInput(poiMd, 'Poço Congelado.md');
    expect(parsedPoi.kind).toBe('poi');

    // Merge into campaign state without duplicating
    const initial = createInitialCampaignState('franca-medieval');
    const firstMerge = mergeImportedNotesIntoCampaign(initial, [parsed, parsedPoi]);
    expect(firstMerge.summary.threatsAdded).toBe(1);
    expect(firstMerge.summary.challengesAdded).toBe(1);
    expect(firstMerge.nextState.dm?.threats.some((t) => t.name === 'Sombra do Poço')).toBe(true);
    expect(firstMerge.nextState.dm?.challenges.some((c) => c.name === 'Poço Congelado')).toBe(true);

    // Re-importing the same items updates instead of duplicating
    const secondMerge = mergeImportedNotesIntoCampaign(firstMerge.nextState, [parsed, parsedPoi]);
    expect(secondMerge.summary.threatsUpdated).toBe(1);
    expect(secondMerge.summary.challengesUpdated).toBe(1);
    expect(secondMerge.nextState.dm?.threats.length).toBe(firstMerge.nextState.dm?.threats.length);
  });

  it('gera pacote Markdown completo do Obsidian contendo PJs, Ameaças, POIs e Castelo', () => {
    const state = createInitialCampaignState('franca-medieval');
    if (state.dm) {
      state.dm.threats = [makeThreat()];
      state.dm.challenges = [makePoi()];
    }
    const bundle = buildCampaignMarkdownBundle(state);
    expect(bundle).toContain('## Fichas dos Personagens');
    expect(bundle).toContain('## Ameaças');
    expect(bundle).toContain('Lobo Cinzento');
    expect(bundle).toContain('## Pontos de Interesse e Desafios');
    expect(bundle).toContain('Altar da Capela');
    expect(bundle).toContain('## Castelo de Valgris');
  });
});

describe('resumo da sessão para o Obsidian', async () => {
  const { buildSessionSummaryMarkdown } = await import('../features/dm/session-summary');
  const { createInitialCampaignState } = await import('../lib/seed-campaign');

  it('lista os PJs, os recursos e só as rolagens do dia', () => {
    const state = createInitialCampaignState();
    const now = new Date('2026-12-13T22:00:00');
    state.rollHistory = [
      { id: 'a', timestamp: new Date('2026-12-13T20:15:00').toISOString(), actorName: 'Louis', label: 'Ocultismo', dice: [], total: 14, ra: 8, rb: 6, dt: 12, success: true, isCritSuccess: false, isCritFailure: false },
      { id: 'b', timestamp: new Date('2026-11-28T20:15:00').toISOString(), actorName: 'Jacques', label: 'Luta', dice: [], total: 3, ra: 2, rb: 1, isCritSuccess: false, isCritFailure: false },
    ];
    const md = buildSessionSummaryMarkdown(state, now);
    expect(md).toContain('### Registro do Valgris Hub (2026-12-13)');
    for (const sheet of state.sheets) expect(md).toContain(sheet.name);
    expect(md).toContain('moedas de prata');
    expect(md).toContain('Louis: Ocultismo = 14 (DT 12) · sucesso');
    expect(md).not.toContain('Jacques: Luta');
  });
});
