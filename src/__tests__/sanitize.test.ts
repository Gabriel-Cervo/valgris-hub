import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RUMOR_DESCRIPTION,
  DEFAULT_RUMOR_TITLE,
  LOCKED_CASTLE_ICON,
  LOCKED_CASTLE_TITLE,
  applyPlayerSheetPatch,
  filterWhispersForPlayer,
  sanitizeCampaignForPlayer,
  sanitizeCardsForPlayer,
  sanitizeCastleForPlayer,
  sanitizeCastleNodeForPlayer,
  sanitizeHexForPlayer,
  sanitizeHexMapForPlayer,
  sanitizeMapForPlayers,
  sanitizePlayerSheetPatch,
  sanitizePublicRollEntry,
  sanitizeRollHistoryForPlayer,
  sanitizeSheetForPlayer,
  sanitizeWhisperForPlayer,
  MAX_PARTY_SILVER,
  MAX_RELATIONS,
  restoreCastleNode,
  applyPlayerCardPatch,
} from '../lib/sanitize';
import { createDefaultCastleNodes, createDefaultCastleState } from '../lib/seed-campaign';
import type {
  CampaignState,
  CardData,
  CastleNode,
  CharacterSheet,
  HexTile,
  PlayerWhisper,
  RollResult,
} from '../types';

function makeSheet(overrides: Partial<CharacterSheet> = {}): CharacterSheet {
  return {
    id: 'celine',
    name: 'Céline',
    alias: 'A Cartógrafa',
    playerName: 'Cris',
    profile: 'Analista',
    vocation: 'Erudita',
    level: 3,
    tier: 'iniciante',
    status: 'ativo',
    pv: { current: 14, max: 16, nonLethal: 2 },
    pd: { current: 10, max: 12 },
    pa: { current: 3, max: 4 },
    dreadDie: 'd6',
    lesionTestsInScene: 1,
    traumaTestsInScene: 0,
    attributes: { fisico: 'd6', mente: 'd10', emocao: 'd8' },
    skills: {
      acrobacia: 'd4',
      animais: 'd4',
      aptidao: 'd8',
      atletismo: 'd4',
      bruxaria: 'd8',
      crime: 'd4',
      disciplina: 'd8',
      enganacao: 'd6',
      furtividade: 'd6',
      inspecionar: 'd10',
      intimidar: 'd4',
      intuicao: 'd8',
      luta: 'd4',
      medicina: 'd6',
      oficio: 'd6',
      percepcao: 'd8',
      persuasao: 'd6',
      pontaria: 'd4',
      sobrevivencia: 'd6',
      vigor: 'd6',
    },
    aptitudes: [{ name: 'Heráldica', die: 'd8' }],
    crafts: [{ name: 'Cartografia', die: 'd6' }],
    attacks: [
      {
        id: 'atk-1',
        name: 'Adaga de Prata',
        attribute: 'fisico',
        skill: 'luta',
        damageFormula: '1d4',
        range: 'corpo-a-corpo',
        phase: 'corpo-a-corpo',
        desc: 'Leve e discreta.',
      },
    ],
    abilities: [
      {
        id: 'ab-1',
        name: 'Leitura Rápida',
        source: 'perfil',
        costPd: 1,
        desc: 'Analisa uma pista em segundos.',
      },
    ],
    conditions: [
      {
        id: 'cond-1',
        name: 'Frio',
        category: 'combate',
        effect: '-1 passo em Físico',
      },
    ],
    lesions: [],
    traumas: [],
    relations: [{ id: 'rel-1', target: 'Louis', bond: 'Companheiro de biblioteca' }],
    clocks: [{ id: 'clk-1', title: 'Traduzir grimório', kind: 'projeto', filled: 2, total: 6 }],
    assignedCardIds: ['card-public-1', 'card-dm-only', 'card-hidden'],
    cardChargesUsed: {
      'card-public-1': 1,
      'card-dm-only': 2,
      'card-hidden': 1,
    },
    prepAdvantage: 'Mapa das trilhas dos Vosges',
    equipmentNotes: 'Lanterna a óleo, caderno de mapas',
    publicNotes: 'Procurando rastros do solstício.',
    dmNotes: 'SPOILER_SENTINEL_SHEET_DM_NOTES',
    secretNotes: 'SPOILER_SENTINEL_SHEET_SECRET_NOTES',
    sourceFile: '01 - O Grupo/Céline.md',
    ...overrides,
  };
}

function makeCards(): CardData[] {
  return [
    {
      id: 'card-public-1',
      tipo: 'item',
      titulo: 'Bálsamo dos Vosges',
      elemento: 'mundano',
      icone: 'flask',
      cargas: 2,
      efeito: 'Recupera 2d4 PV.',
      tamanho: 'poker',
      visibility: 'public',
      hidden: false,
      ownerSheetId: 'celine',
    },
    {
      id: 'card-default-public',
      tipo: 'boato',
      titulo: 'Sinos no Nevoeiro',
      elemento: 'morte',
      icone: 'bell',
      efeito: 'Dizem que o sino da torre toca sem badalo.',
      tamanho: 'poker',
    },
    {
      id: 'card-dm-only',
      tipo: 'ritual',
      titulo: 'SPOILER_SENTINEL_CARD_DM_ONLY_TITLE',
      elemento: 'medo',
      icone: 'eye',
      efeito: 'SPOILER_SENTINEL_CARD_DM_ONLY_EFFECT',
      tamanho: 'tarot',
      visibility: 'dm_only',
      hidden: false,
      ownerSheetId: 'celine',
    },
    {
      id: 'card-hidden',
      tipo: 'item',
      titulo: 'SPOILER_SENTINEL_CARD_HIDDEN_TITLE',
      elemento: 'conhecimento',
      icone: 'key',
      efeito: 'SPOILER_SENTINEL_CARD_HIDDEN_EFFECT',
      tamanho: 'poker',
      visibility: 'public',
      hidden: true,
      ownerSheetId: 'celine',
    },
    {
      id: 'card-both-secret',
      tipo: 'ala',
      titulo: 'SPOILER_SENTINEL_CARD_BOTH_SECRET',
      elemento: 'sangue',
      icone: 'flame',
      efeito: 'SPOILER_SENTINEL_CARD_BOTH_SECRET_EFFECT',
      tamanho: 'tarot',
      visibility: 'dm_only',
      hidden: true,
    },
  ];
}

function makeCastleNodes(): CastleNode[] {
  return [
    {
      id: 'cozinha',
      title: 'Cozinha de Valgris',
      subtitle: 'Arrumada por Pierre',
      branch: 'sustento',
      icon: 'utensils',
      status: 'active',
      level: 1,
      parentIds: ['nucleo'],
      position: { x: -160, y: 80 },
      costSilver: 0,
      costText: 'Já restaurada',
      description: 'Lareira quente e despensa seca.',
      benefit: '+1d4 PV em descanso completo.',
      prepAdvantage: 'Ração quente para a viagem.',
      resident: 'Pierre',
      secretNotes: 'SPOILER_SENTINEL_CASTLE_ACTIVE_SECRET',
    },
    {
      id: 'forja',
      title: 'Forja do Pátio',
      subtitle: 'Fole quebrado',
      branch: 'guerra',
      icon: 'hammer',
      status: 'available',
      level: 1,
      parentIds: ['nucleo'],
      position: { x: 160, y: 80 },
      costSilver: 6,
      costText: '6 moedas de prata ou ajuda de um ferreiro',
      description: 'Bigorna enferrujada pronta para reparo.',
      benefit: 'Permite reparar armas e forjar pontas de prata.',
      prepAdvantage: 'Lâmina afiada (+1 passo no primeiro ataque).',
      resident: 'Ferreiro visitante',
      secretNotes: 'SPOILER_SENTINEL_CASTLE_AVAILABLE_SECRET',
    },
    {
      id: 'cripta-oculta',
      title: 'SPOILER_SENTINEL_LOCKED_TITLE',
      subtitle: 'SPOILER_SENTINEL_LOCKED_SUBTITLE',
      branch: 'arcano',
      icon: 'skull',
      status: 'locked',
      level: 3,
      parentIds: ['biblioteca'],
      position: { x: 0, y: -220 },
      costSilver: 42,
      costText: 'SPOILER_SENTINEL_LOCKED_COST',
      description: 'SPOILER_SENTINEL_LOCKED_DESC',
      benefit: 'SPOILER_SENTINEL_LOCKED_BENEFIT',
      prepAdvantage: 'SPOILER_SENTINEL_LOCKED_PREP',
      resident: 'SPOILER_SENTINEL_LOCKED_RESIDENT',
      element: 'morte',
      secretNotes: 'SPOILER_SENTINEL_LOCKED_SECRET',
    },
  ];
}

function makeHexes(): HexTile[] {
  return [
    {
      q: 0,
      r: 0,
      elevationMeters: 520,
      heightLevel: 3,
      baseTile: 'grass',
      baseRotation: 2,
      terrainFeature: 'hills_trees',
      terrainRotation: 1,
      poiModel: 'castle',
      poiRotation: 3,
      poiScale: 1.2,
      visibility: 'populated',
      title: 'Castelo de Valgris',
      description: 'A fortaleza do grupo nos Vosges.',
      secretNotes: 'SPOILER_SENTINEL_HEX_POPULATED_SECRET',
      lat: 48.9,
      lon: 7.7,
    },
    {
      q: 1,
      r: 0,
      elevationMeters: 640,
      heightLevel: 4,
      baseTile: 'rock',
      baseRotation: 4,
      terrainFeature: 'mountain_dense',
      terrainRotation: 2,
      poiModel: 'SPOILER_SENTINEL_HEX_TERRAIN_POI',
      poiRotation: 5,
      poiScale: 1.5,
      visibility: 'terrain',
      title: 'SPOILER_SENTINEL_HEX_TERRAIN_TITLE',
      description: 'SPOILER_SENTINEL_HEX_TERRAIN_DESC',
      rumorTitle: 'SPOILER_SENTINEL_HEX_TERRAIN_RUMOR_TITLE',
      rumorDescription: 'SPOILER_SENTINEL_HEX_TERRAIN_RUMOR_DESC',
      secretNotes: 'SPOILER_SENTINEL_HEX_TERRAIN_SECRET',
    },
    {
      q: 0,
      r: 1,
      elevationMeters: 410,
      heightLevel: 2,
      baseTile: 'swamp',
      baseRotation: 1,
      terrainFeature: 'dead_trees',
      terrainRotation: 3,
      poiModel: 'SPOILER_SENTINEL_HEX_RUMORED_POI',
      poiRotation: 2,
      poiScale: 1.1,
      visibility: 'rumored',
      title: 'SPOILER_SENTINEL_HEX_RUMORED_TRUE_TITLE',
      description: 'SPOILER_SENTINEL_HEX_RUMORED_TRUE_DESC',
      rumorTitle: 'Fumaça no Pântano',
      rumorDescription: 'Carvoeiros viram luzes verdes ao sul.',
      secretNotes: 'SPOILER_SENTINEL_HEX_RUMORED_SECRET',
    },
    {
      q: -1,
      r: 1,
      elevationMeters: 380,
      heightLevel: 2,
      baseTile: 'grass',
      baseRotation: 0,
      terrainFeature: 'trees',
      terrainRotation: 0,
      poiModel: 'SPOILER_SENTINEL_HEX_RUMORED_FALLBACK_POI',
      poiRotation: 4,
      visibility: 'rumored',
      title: 'SPOILER_SENTINEL_HEX_RUMORED_FALLBACK_TRUE_TITLE',
      description: 'SPOILER_SENTINEL_HEX_RUMORED_FALLBACK_TRUE_DESC',
      rumorTitle: '',
      rumorDescription: '',
      secretNotes: 'SPOILER_SENTINEL_HEX_RUMORED_FALLBACK_SECRET',
    },
    {
      q: 2,
      r: -1,
      elevationMeters: 890,
      heightLevel: 6,
      baseTile: 'snow',
      baseRotation: 5,
      terrainFeature: 'SPOILER_SENTINEL_HEX_HIDDEN_TERRAIN',
      terrainRotation: 4,
      poiModel: 'SPOILER_SENTINEL_HEX_HIDDEN_POI',
      poiRotation: 3,
      poiScale: 2,
      visibility: 'hidden',
      title: 'SPOILER_SENTINEL_HEX_HIDDEN_TITLE',
      description: 'SPOILER_SENTINEL_HEX_HIDDEN_DESC',
      rumorTitle: 'SPOILER_SENTINEL_HEX_HIDDEN_RUMOR_TITLE',
      rumorDescription: 'SPOILER_SENTINEL_HEX_HIDDEN_RUMOR_DESC',
      secretNotes: 'SPOILER_SENTINEL_HEX_HIDDEN_SECRET',
      lat: 49.1,
      lon: 7.9,
    },
  ];
}

function makeRolls(): RollResult[] {
  return [
    {
      id: 'roll-public',
      timestamp: '2026-12-10T18:00:00Z',
      actorName: 'Céline',
      sheetId: 'celine',
      label: 'Inspecionar (Mente)',
      dice: [
        { sides: 10, value: 9, kind: 'normal' },
        { sides: 10, value: 7, kind: 'normal' },
      ],
      total: 16,
      ra: 9,
      rb: 7,
      dt: 12,
      success: true,
      isCritSuccess: false,
      isCritFailure: false,
      secret: false,
    },
    {
      id: 'roll-secret',
      timestamp: '2026-12-10T18:01:00Z',
      actorName: 'SPOILER_SENTINEL_SECRET_ROLL_ACTOR',
      label: 'SPOILER_SENTINEL_SECRET_ROLL_LABEL',
      dice: [{ sides: 12, value: 11, kind: 'normal' }],
      total: 11,
      ra: 11,
      rb: 11,
      isCritSuccess: false,
      isCritFailure: false,
      secret: true,
    },
  ];
}

function makeFullCampaign(): CampaignState {
  return {
    version: 1,
    meta: {
      slug: 'franca-medieval',
      title: 'França Medieval',
      subtitle: 'Castelo de Valgris — Século XIII',
      system: 'Ordem Paranormal 2 — Beta 1.2 + Homebrews',
      sessionCount: 2,
      updatedAt: '2026-12-10T18:00:00Z',
    },
    resources: {
      silver: 10,
      balms: 1,
      medals: 'Cidadãos honorários de Wissembach',
      notes: 'Chaves de ferro de Valgris em posse do grupo.',
    },
    sheets: [makeSheet()],
    cards: makeCards(),
    castle: {
      name: 'Castelo de Valgris',
      silver: 10,
      attention: 0,
      supplyDie: 'd6',
      membraneState: 'estavel',
      nodes: makeCastleNodes(),
      residents: [
        {
          id: 'res-gautier',
          name: 'Gautier, o Carvoeiro',
          role: 'Contato local',
          status: 'contato',
          notes: 'Fornece carvão e notícias dos Vosges.',
        },
      ],
      tarotArcana: [{ numero: 0, nome: 'O Louco', grupo: 'ambigua', foco: 'Novo começo' }],
      tarotLog: [],
      clocks: [{ id: 'cc-1', title: 'Inverno de Yule', kind: 'frente', filled: 1, total: 6 }],
    },
    hexcrawl: {
      version: 1,
      slug: 'franca-medieval',
      title: 'Vosges do Norte',
      subtitle: 'Ao redor de Valgris',
      hexScaleKm: 6,
      radius: 4,
      atmosphere: 'yule',
      partyHex: { q: 0, r: 0 },
      hexes: makeHexes(),
    },
    dm: {
      threats: [
        {
          id: 'threat-1',
          name: 'SPOILER_SENTINEL_DM_THREAT_NAME',
          element: 'morte',
          role: 'chefe',
          level: 5,
          pv: 60,
          rd: '5',
          presence: 'DT 15',
          attributes: { fisico: 'd12', mente: 'd8', emocao: 'd10' },
          skillsText: 'Luta d12',
          attacks: [{ name: 'Garra', desc: '2d8 Morte' }],
          abilities: [],
          strategy: [],
          anchors: [{ name: 'Sino', desc: 'SPOILER_SENTINEL_DM_THREAT_ANCHOR' }],
          dmNotes: 'SPOILER_SENTINEL_DM_THREAT_NOTES',
        },
      ],
      challenges: [
        {
          id: 'poi-1',
          name: 'SPOILER_SENTINEL_DM_POI_NAME',
          type: 'ponto-de-interesse',
          state: 'selado',
          description: 'Porta de ferro',
          skills: 'Inspecionar',
          challenges: [],
          information: [],
          interactions: [],
          resources: [],
          context: 'SPOILER_SENTINEL_DM_POI_CONTEXT',
        },
      ],
      encounter: {
        active: true,
        name: 'SPOILER_SENTINEL_DM_ENCOUNTER_NAME',
        round: 2,
        currentPhase: 'geral',
        membraneState: 'danificada',
        combatants: [],
        dmNotes: 'SPOILER_SENTINEL_DM_ENCOUNTER_NOTES',
      },
      playerPins: {
        celine: 'SPOILER_SENTINEL_PIN_9942',
      },
      sessionNotes: 'SPOILER_SENTINEL_DM_SESSION_NOTES',
    },
    rollHistory: makeRolls(),
  };
}

describe('sanitizeCampaignForPlayer — blindagem anti-spoiler completa', () => {
  it('remove 100% dos sentinelas secretos em TODOS os módulos (zero vazamento no JSON)', () => {
    const raw = makeFullCampaign();
    const sanitized = sanitizeCampaignForPlayer(raw);
    const serialized = JSON.stringify(sanitized);

    expect(serialized).not.toContain('SPOILER_SENTINEL_');
    expect(sanitized.dm).toBeNull();
  });

  it('não muta o objeto original do Mestre (função pura)', () => {
    const raw = makeFullCampaign();
    const beforeSnapshot = JSON.stringify(raw);

    const sanitized = sanitizeCampaignForPlayer(raw);
    sanitized.sheets[0].pv.current = 1;
    sanitized.castle.nodes[0].title = 'Alterado';
    sanitized.hexcrawl.hexes[0].title = 'Alterado';

    expect(JSON.stringify(raw)).toBe(beforeSnapshot);
    expect(raw.dm).not.toBeNull();
    expect(raw.sheets[0].dmNotes).toBe('SPOILER_SENTINEL_SHEET_DM_NOTES');
  });

  it('remove campos desconhecidos/extras anexados no nível raiz do estado', () => {
    const rawWithStraySecret = {
      ...makeFullCampaign(),
      gmSecret: 'SPOILER_SENTINEL_STRAY_GM_SECRET',
      playerPins: { celine: 'SPOILER_SENTINEL_STRAY_PIN' },
      whispers: [
        {
          id: 'w-stray',
          targetSheetId: 'celine',
          kind: 'note',
          text: 'SPOILER_SENTINEL_STRAY_WHISPER',
          createdAt: '2026-12-11T00:00:00Z',
        },
      ],
      playerWhispers: [{ id: 'w-stray-2', text: 'SPOILER_SENTINEL_STRAY_WHISPER_2' }],
    } as CampaignState;

    const sanitized = sanitizeCampaignForPlayer(rawWithStraySecret);
    expect(sanitized).not.toHaveProperty('gmSecret');
    expect(sanitized).not.toHaveProperty('playerPins');
    expect(sanitized).not.toHaveProperty('whispers');
    expect(sanitized).not.toHaveProperty('playerWhispers');
    expect(JSON.stringify(sanitized)).not.toContain('SPOILER_SENTINEL_');
  });
});

describe('sanitizeWhisperForPlayer & filterWhispersForPlayer — isolamento de sussurros', () => {
  const sampleWhispers: PlayerWhisper[] = [
    {
      id: 'w-celine-note',
      targetSheetId: 'celine',
      kind: 'note',
      text: 'Você nota tinta fresca no selo.',
      createdAt: '2026-12-11T01:00:00Z',
      dismissed: false,
    },
    {
      id: 'w-celine-blind',
      targetSheetId: 'celine',
      kind: 'blind_roll',
      text: 'Role Percepção sem ver o resultado.',
      skillHint: 'percepcao',
      attrHint: 'mente',
      createdAt: '2026-12-11T01:01:00Z',
      dismissed: false,
      blindRollResult: {
        dice: [
          { sides: 10, value: 9 },
          { sides: 8, value: 7 },
        ],
        total: 16,
        label: 'Mente + Percepção',
        rolledAt: '2026-12-11T01:01:30Z',
      },
    },
    {
      id: 'w-celine-dismissed',
      targetSheetId: 'celine',
      kind: 'note',
      text: 'Já lido.',
      createdAt: '2026-12-11T00:30:00Z',
      dismissed: true,
    },
    {
      id: 'w-louis-note',
      targetSheetId: 'louis',
      kind: 'note',
      text: 'SPOILER_SENTINEL_LOUIS_PRIVATE',
      createdAt: '2026-12-11T01:02:00Z',
      dismissed: false,
    },
  ];

  it('remove blindRollResult sem mutar o sussurro original do Mestre', () => {
    const clean = sanitizeWhisperForPlayer(sampleWhispers[1]);
    expect(clean).not.toHaveProperty('blindRollResult');
    expect(clean.id).toBe('w-celine-blind');
    expect(sampleWhispers[1].blindRollResult?.total).toBe(16);
  });

  it('isola apenas sussurros pendentes do PJ alvo e bloqueia observadores e outros PJs', () => {
    const forCeline = filterWhispersForPlayer(sampleWhispers, 'celine');
    expect(forCeline.map((w) => w.id)).toEqual(['w-celine-note', 'w-celine-blind']);
    expect(forCeline.every((w) => !('blindRollResult' in w))).toBe(true);
    expect(JSON.stringify(forCeline)).not.toContain('SPOILER_SENTINEL_LOUIS_PRIVATE');
    expect(JSON.stringify(forCeline)).not.toContain('16');

    const forLouis = filterWhispersForPlayer(sampleWhispers, 'louis');
    expect(forLouis.map((w) => w.id)).toEqual(['w-louis-note']);

    expect(filterWhispersForPlayer(sampleWhispers, null)).toEqual([]);
    expect(filterWhispersForPlayer(sampleWhispers, undefined)).toEqual([]);
  });

  it('remove campo whispers avulso eventualmente anexado à ficha', () => {
    const sheetWithWhispers = {
      ...makeSheet(),
      whispers: [{ id: 'w1', text: 'SPOILER_SENTINEL_SHEET_WHISPER' }],
    } as CharacterSheet;
    const clean = sanitizeSheetForPlayer(sheetWithWhispers);
    expect(clean).not.toHaveProperty('whispers');
    expect(JSON.stringify(clean)).not.toContain('SPOILER_SENTINEL_');
  });
});

describe('sanitizeSheetForPlayer — fichas dos PJs', () => {
  it('remove dmNotes, secretNotes e referências a cartas ocultas mantendo dados públicos', () => {
    const sheet = makeSheet();
    const hiddenIds = new Set(['card-dm-only', 'card-hidden']);
    const clean = sanitizeSheetForPlayer(sheet, hiddenIds);

    expect(clean).not.toHaveProperty('dmNotes');
    expect(clean).not.toHaveProperty('secretNotes');
    expect(clean.name).toBe('Céline');
    expect(clean.pv).toEqual({ current: 14, max: 16, nonLethal: 2 });
    expect(clean.publicNotes).toBe('Procurando rastros do solstício.');
    expect(clean.assignedCardIds).toEqual(['card-public-1']);
    expect(clean.cardChargesUsed).toEqual({ 'card-public-1': 1 });
  });
});

describe('sanitizeCardsForPlayer — baralho de cartas', () => {
  it('remove cartas dm_only e hidden=true e mantém cartas públicas', () => {
    const cleanCards = sanitizeCardsForPlayer(makeCards());
    const ids = cleanCards.map((c) => c.id);

    expect(ids).toEqual(['card-public-1', 'card-default-public']);
    expect(cleanCards.every((c) => c.visibility !== 'dm_only' && c.hidden !== true)).toBe(true);
  });
});

describe('sanitizeCastleForPlayer — árvore do Castelo de Valgris', () => {
  it('zera título, descrição, custo, benefício, preparo, residente, elemento e segredos de nós locked', () => {
    const [activeNode, availableNode, lockedNode] = makeCastleNodes();

    const cleanLocked = sanitizeCastleNodeForPlayer(lockedNode);
    expect(cleanLocked.id).toBe('cripta-oculta');
    expect(cleanLocked.status).toBe('locked');
    expect(cleanLocked.title).toBe(LOCKED_CASTLE_TITLE);
    expect(cleanLocked.icon).toBe(LOCKED_CASTLE_ICON);
    expect(cleanLocked.branch).toBe('arcano');
    expect(cleanLocked.parentIds).toEqual(['biblioteca']);
    expect(cleanLocked.position).toEqual({ x: 0, y: -220 });
    expect(cleanLocked.level).toBe(3);
    expect(cleanLocked.costText).toBe('');
    expect(cleanLocked.description).toBe('');
    expect(cleanLocked.benefit).toBe('');
    expect(cleanLocked.prepAdvantage).toBe('');
    expect(cleanLocked).not.toHaveProperty('subtitle');
    expect(cleanLocked).not.toHaveProperty('costSilver');
    expect(cleanLocked).not.toHaveProperty('resident');
    expect(cleanLocked).not.toHaveProperty('element');
    expect(cleanLocked).not.toHaveProperty('secretNotes');

    const cleanAvailable = sanitizeCastleNodeForPlayer(availableNode);
    expect(cleanAvailable.title).toBe('Forja do Pátio');
    expect(cleanAvailable.costSilver).toBe(6);
    expect(cleanAvailable.costText).toContain('6 moedas de prata');
    expect(cleanAvailable.benefit).toContain('pontas de prata');
    expect(cleanAvailable).not.toHaveProperty('secretNotes');

    const cleanActive = sanitizeCastleNodeForPlayer(activeNode);
    expect(cleanActive.title).toBe('Cozinha de Valgris');
    expect(cleanActive.benefit).toContain('+1d4 PV');
    expect(cleanActive.prepAdvantage).toContain('Ração quente');
    expect(cleanActive.resident).toBe('Pierre');
    expect(cleanActive).not.toHaveProperty('secretNotes');
  });

  it('preserva recursos, residentes e tarô ao sanitizar CastleState inteiro', () => {
    const campaign = makeFullCampaign();
    const cleanCastle = sanitizeCastleForPlayer(campaign.castle);

    expect(cleanCastle.silver).toBe(10);
    expect(cleanCastle.attention).toBe(0);
    expect(cleanCastle.supplyDie).toBe('d6');
    expect(cleanCastle.nodes).toHaveLength(3);
    expect(JSON.stringify(cleanCastle)).not.toContain('SPOILER_SENTINEL_');
  });
});

describe('sanitizeHexForPlayer / sanitizeHexMapForPlayer — 4 estados de Fog of War', () => {
  it('aplica exatamente os 4 estados (hidden, rumored, terrain, populated) sem secretNotes', () => {
    const [populated, terrain, rumored, rumoredFallback, hidden] = makeHexes();

    // 1. hidden
    const cleanHidden = sanitizeHexForPlayer(hidden);
    expect(cleanHidden).toEqual({
      q: 2,
      r: -1,
      elevationMeters: 0,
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
    });
    expect(cleanHidden).not.toHaveProperty('secretNotes');
    expect(cleanHidden).not.toHaveProperty('poiScale');
    expect(cleanHidden).not.toHaveProperty('lat');

    // 2. rumored (com rumor customizado)
    const cleanRumored = sanitizeHexForPlayer(rumored);
    expect(cleanRumored).toEqual({
      q: 0,
      r: 1,
      elevationMeters: 410,
      heightLevel: 2,
      baseTile: 'swamp',
      baseRotation: 1,
      terrainFeature: 'dead_trees',
      terrainRotation: 3,
      poiModel: null,
      poiRotation: 0,
      visibility: 'rumored',
      title: 'Fumaça no Pântano',
      description: 'Carvoeiros viram luzes verdes ao sul.',
      rumorTitle: 'Fumaça no Pântano',
      rumorDescription: 'Carvoeiros viram luzes verdes ao sul.',
    });
    expect(cleanRumored).not.toHaveProperty('secretNotes');

    // 2b. rumored (sem texto de rumor -> fallback padrão)
    const cleanRumoredFallback = sanitizeHexForPlayer(rumoredFallback);
    expect(cleanRumoredFallback.title).toBe(DEFAULT_RUMOR_TITLE);
    expect(cleanRumoredFallback.description).toBe(DEFAULT_RUMOR_DESCRIPTION);
    expect(cleanRumoredFallback.poiModel).toBeNull();
    expect(cleanRumoredFallback).not.toHaveProperty('secretNotes');

    // 3. terrain
    const cleanTerrain = sanitizeHexForPlayer(terrain);
    expect(cleanTerrain).toEqual({
      q: 1,
      r: 0,
      elevationMeters: 640,
      heightLevel: 4,
      baseTile: 'rock',
      baseRotation: 4,
      terrainFeature: 'mountain_dense',
      terrainRotation: 2,
      poiModel: null,
      poiRotation: 0,
      visibility: 'terrain',
      title: '',
      description: '',
    });
    expect(cleanTerrain).not.toHaveProperty('secretNotes');
    expect(cleanTerrain).not.toHaveProperty('rumorTitle');

    // 4. populated
    const cleanPopulated = sanitizeHexForPlayer(populated);
    expect(cleanPopulated.title).toBe('Castelo de Valgris');
    expect(cleanPopulated.poiModel).toBe('castle');
    expect(cleanPopulated.poiScale).toBe(1.2);
    expect(cleanPopulated).not.toHaveProperty('secretNotes');
  });

  it('mantém alias sanitizeMapForPlayers idêntico a sanitizeHexMapForPlayer', () => {
    const rawMap = makeFullCampaign().hexcrawl;
    expect(sanitizeMapForPlayers(rawMap)).toEqual(sanitizeHexMapForPlayer(rawMap));
  });
});

describe('sanitizeRollHistoryForPlayer & sanitizePublicRollEntry', () => {
  it('remove rolagens secretas do DM e impede jogador de injetar secret=true', () => {
    const cleanRolls = sanitizeRollHistoryForPlayer(makeRolls());
    expect(cleanRolls).toHaveLength(1);
    expect(cleanRolls[0].id).toBe('roll-public');

    const forgedRoll = sanitizePublicRollEntry(makeRolls()[1]);
    expect(forgedRoll.secret).toBe(false);
  });
});

describe('applyPlayerSheetPatch & sanitizePlayerSheetPatch — allow-list estrita do jogador', () => {
  it('permite atualizar apenas campos editáveis do próprio PJ e bloqueia tampering', () => {
    const sheet = makeSheet();
    const hiddenIds = new Set(['card-dm-only', 'card-hidden']);

    const hostilePatch = {
      id: 'hacked-id',
      name: 'Deus Supremo',
      level: 20,
      attributes: { fisico: 'd20', mente: 'd20', emocao: 'd20' },
      dmNotes: 'SOBRESCRITO',
      secretNotes: 'SOBRESCRITO',
      assignedCardIds: ['card-public-1', 'card-god-mode'],
      pv: { current: 9, max: 16, nonLethal: 4 },
      pd: { current: 7 },
      pa: { current: 2 },
      dreadDie: 'd8',
      status: 'ferido',
      publicNotes: 'Ferida no braço esquerdo.',
      cardChargesUsed: {
        'card-public-1': 2,
        'card-dm-only': 99, // tentativa de adulterar carta oculta
        'card-neg': -5, // valor negativo inválido
      },
    };

    const sanitizedPatch = sanitizePlayerSheetPatch(hostilePatch);
    expect(sanitizedPatch).not.toHaveProperty('id');
    expect(sanitizedPatch).not.toHaveProperty('name');
    expect(sanitizedPatch).not.toHaveProperty('level');
    expect(sanitizedPatch).not.toHaveProperty('attributes');
    expect(sanitizedPatch).not.toHaveProperty('dmNotes');
    expect(sanitizedPatch).not.toHaveProperty('secretNotes');
    expect(sanitizedPatch).not.toHaveProperty('assignedCardIds');
    expect(sanitizedPatch.cardChargesUsed).not.toHaveProperty('card-neg');

    const updated = applyPlayerSheetPatch(sheet, hostilePatch, hiddenIds);

    // Campos permitidos foram atualizados
    expect(updated.pv).toEqual({ current: 9, max: 16, nonLethal: 4 });
    expect(updated.pd).toEqual({ current: 7, max: 12 });
    expect(updated.pa).toEqual({ current: 2, max: 4 });
    expect(updated.dreadDie).toBe('d8');
    expect(updated.status).toBe('ferido');
    expect(updated.publicNotes).toBe('Ferida no braço esquerdo.');
    expect(updated.cardChargesUsed['card-public-1']).toBe(2);

    // Campos protegidos permaneceram intactos
    expect(updated.id).toBe('celine');
    expect(updated.name).toBe('Céline');
    expect(updated.level).toBe(3);
    expect(updated.attributes).toEqual(sheet.attributes);
    expect(updated.dmNotes).toBe('SPOILER_SENTINEL_SHEET_DM_NOTES');
    expect(updated.secretNotes).toBe('SPOILER_SENTINEL_SHEET_SECRET_NOTES');
    expect(updated.assignedCardIds).toEqual(sheet.assignedCardIds);
    // Cargas de cartas ocultas preservadas sem adulteração
    expect(updated.cardChargesUsed['card-dm-only']).toBe(2);
    expect(updated.cardChargesUsed['card-hidden']).toBe(1);
  });

  it('ignora dreadDie e status com valores fora do domínio válido', () => {
    const sheet = makeSheet();
    const updated = applyPlayerSheetPatch(sheet, {
      dreadDie: 'd100',
      status: 'invencivel',
    });

    expect(updated.dreadDie).toBe('d6');
    expect(updated.status).toBe('ativo');
  });
});

describe('supabase/schema.sql — auditoria estática de segurança e paridade', () => {
  const schemaUrl = new URL('../../supabase/schema.sql', import.meta.url);
  const sql = readFileSync(schemaUrl, 'utf-8');

  it('ativa RLS nas tabelas privadas e NÃO cria policy SELECT direta em campaigns nem player_whispers', () => {
    expect(sql).toContain('alter table public.campaigns enable row level security;');
    expect(sql).toContain('alter table public.campaigns_public enable row level security;');
    expect(sql).toContain('alter table public.player_whispers enable row level security;');
    expect(sql).toContain('revoke all on table public.campaigns from anon, authenticated;');
    expect(sql).toContain('revoke all on table public.player_whispers from anon, authenticated;');
    expect(sql).not.toMatch(/create\s+policy\s+[\s\S]*?\son\s+public\.campaigns\b(?!_public)/i);
    expect(sql).not.toMatch(/create\s+policy\s+[\s\S]*?\son\s+public\.player_whispers\b/i);
    expect(sql).not.toMatch(/alter\s+publication\s+supabase_realtime\s+add\s+table\s+public\.player_whispers/i);
    expect(sql).toMatch(/create\s+policy\s+"Public read sanitized campaigns"\s+on\s+public\.campaigns_public/i);
    expect(sql).toContain('alter publication supabase_realtime add table public.campaigns_public;');
  });

  it('define todas as RPCs security definer com search_path seguro e grants explícitos', () => {
    const requiredRpcs = [
      'create_campaign',
      'get_gm_campaign',
      'upsert_gm_campaign',
      'verify_player_pin',
      'update_player_sheet_state',
      'append_roll_log',
      'send_player_whisper',
      'get_dm_whispers',
      'get_player_whispers',
      'resolve_player_whisper',
    ];

    for (const rpc of requiredRpcs) {
      expect(sql).toMatch(new RegExp(`create\\s+or\\s+replace\\s+function\\s+public\\.${rpc}\\b`, 'i'));
      expect(sql).toMatch(new RegExp(`grant\\s+execute\\s+on\\s+function\\s+public\\.${rpc}\\b`, 'i'));
    }

    expect(sql).toContain('set search_path = public, extensions');
    expect(sql).toContain('create extension if not exists pgcrypto;');
    expect(sql).toContain("gen_salt('bf'");
    expect(sql).toContain('crypt(');
  });

  it('espelha no SQL todas as regras anti-spoiler de sanitize.ts', () => {
    expect(sql).toContain('public.sanitize_campaign_data(raw_data jsonb)');
    expect(sql).toContain("'dm', 'null'::jsonb");
    expect(sql).toContain('Necessário desbloquear');
    expect(sql).toContain("<> 'dm_only'");
    expect(sql).toContain("s - 'dmNotes' - 'secretNotes'");
    expect(sql).toContain("n - 'secretNotes'");
    expect(sql).toContain("h - 'secretNotes'");
    expect(sql).toContain("when 'hidden'");
    expect(sql).toContain("when 'rumored'");
    expect(sql).toContain("when 'terrain'");
    expect(sql).toContain("r->>'secret'");
  });
});

describe('retrato do PJ no patch do jogador', () => {
  it('aceita imagem embutida ou https e recusa o resto', () => {
    expect(sanitizePlayerSheetPatch({ avatarUrl: 'data:image/webp;base64,AAAA' }).avatarUrl).toBe(
      'data:image/webp;base64,AAAA'
    );
    expect(sanitizePlayerSheetPatch({ avatarUrl: 'https://exemplo.com/a.png' }).avatarUrl).toBe(
      'https://exemplo.com/a.png'
    );
    expect(sanitizePlayerSheetPatch({ avatarUrl: 'javascript:alert(1)' })).not.toHaveProperty('avatarUrl');
    expect(sanitizePlayerSheetPatch({ avatarUrl: 'data:text/html;base64,AAAA' })).not.toHaveProperty('avatarUrl');
    expect(
      sanitizePlayerSheetPatch({ avatarUrl: `data:image/png;base64,${'A'.repeat(400_001)}` })
    ).not.toHaveProperty('avatarUrl');
    expect(sanitizePlayerSheetPatch({ avatarUrl: null }).avatarUrl).toBeNull();
  });
});

describe('patch do jogador — relações e cofre do castelo', () => {
  it('aceita relações válidas, descarta lixo e aplica na ficha', () => {
    const sheet = makeSheet();
    const patch = sanitizePlayerSheetPatch({
      relations: [
        { id: 'rel-1', target: 'Gautier', bond: 'Me deve um favor.', bonus: '+1d6' },
        { id: '', target: 'sem id' },
        { id: 'rel-2', target: '   ' },
        'texto solto',
      ],
    });
    expect(patch.relations).toEqual([
      { id: 'rel-1', target: 'Gautier', bond: 'Me deve um favor.', bonus: '+1d6' },
    ]);
    const next = applyPlayerSheetPatch(sheet, patch);
    expect(next.relations).toHaveLength(1);
    expect(next.relations[0].target).toBe('Gautier');
  });

  it('limita a quantidade de relações', () => {
    const many = Array.from({ length: MAX_RELATIONS + 5 }, (_, i) => ({ id: `r${i}`, target: `NPC ${i}` }));
    expect(sanitizePlayerSheetPatch({ relations: many }).relations).toHaveLength(MAX_RELATIONS);
  });

  it('aceita prata do cofre só entre 0 e o limite, sem alterar a ficha', () => {
    expect(sanitizePlayerSheetPatch({ partySilver: 12.7 }).partySilver).toBe(12);
    expect(sanitizePlayerSheetPatch({ partySilver: -1 }).partySilver).toBeUndefined();
    expect(sanitizePlayerSheetPatch({ partySilver: MAX_PARTY_SILVER + 1 }).partySilver).toBeUndefined();
    const sheet = makeSheet();
    expect(applyPlayerSheetPatch(sheet, { partySilver: 5 })).not.toHaveProperty('partySilver');
  });
});

describe('patch do jogador — prata pessoal da ficha', () => {
  it('aceita prata pessoal entre 0 e o limite e grava só na ficha, sem mexer no cofre do castelo', () => {
    expect(sanitizePlayerSheetPatch({ silver: 7.9 }).silver).toBe(7);
    expect(sanitizePlayerSheetPatch({ silver: -1 }).silver).toBeUndefined();
    expect(sanitizePlayerSheetPatch({ silver: '3' }).silver).toBeUndefined();
    expect(sanitizePlayerSheetPatch({ silver: MAX_PARTY_SILVER + 1 }).silver).toBeUndefined();
    const sheet = makeSheet();
    expect(applyPlayerSheetPatch(sheet, { silver: 4 }).silver).toBe(4);
    expect(applyPlayerSheetPatch(sheet, {}).silver).toBe(sheet.silver);
  });
});

describe('restoreCastleNode', () => {
  const base = () => {
    const nodes = createDefaultCastleNodes();
    const c = createDefaultCastleState();
    return {
      castle: {
        ...c,
        silver: 10,
        nodes: [
          { ...nodes[0], id: 'n1', status: 'available' as const, costSilver: 8 },
          { ...nodes[0], id: 'n2', status: 'locked' as const, costSilver: 2 },
        ],
      },
      resources: { silver: 10 },
    } as unknown as CampaignState;
  };
  it('ativa o nó e desconta do cofre', () => {
    const out = restoreCastleNode(base(), 'n1');
    expect(out.castle.nodes[0].status).toBe('active');
    expect(out.castle.silver).toBe(2);
    expect(out.resources.silver).toBe(2);
  });
  it('não faz nada sem prata suficiente, em nó bloqueado ou inexistente', () => {
    const poor = { ...base(), castle: { ...base().castle, silver: 5 } };
    expect(restoreCastleNode(poor, 'n1')).toBe(poor);
    const b = base();
    expect(restoreCastleNode(b, 'n2')).toBe(b);
    expect(restoreCastleNode(b, 'zzz')).toBe(b);
  });
});


describe('applyPlayerCardPatch', () => {
  const state = () =>
    ({
      sheets: [
        { id: 'a', assignedCardIds: [] },
        { id: 'b', assignedCardIds: [] },
      ],
      cards: [
        { id: 'livre', tipo: 'item', visibility: 'public' },
        { id: 'secreta', tipo: 'item', visibility: 'dm_only', hidden: true },
        { id: 'do-b', tipo: 'item', ownerSheetId: 'b' },
        { id: 'ritual-x', tipo: 'ritual' },
      ],
    }) as unknown as CampaignState;

  it('vincula só item público, sem dono e sem duplicar', () => {
    const out = applyPlayerCardPatch(state(), 'a', {
      addCardIds: ['livre', 'secreta', 'do-b', 'ritual-x', 'nao-existe', 'livre'],
    });
    expect(out.sheets[0].assignedCardIds).toEqual(['livre']);
  });

  it('cria carta rápida pública, do jogador, e a vincula', () => {
    const out = applyPlayerCardPatch(state(), 'a', {
      newCards: [
        { id: 'minha-faca-1', titulo: ' Faca ', efeito: 'Corta', cargas: 3 },
        { id: 'ID RUIM', titulo: 'x', efeito: '' },
        { id: 'sem-nome-1', titulo: '   ', efeito: '' },
      ],
    });
    const card = out.cards.find((c) => c.id === 'minha-faca-1')!;
    expect(card).toMatchObject({
      titulo: 'Faca',
      tipo: 'item',
      cargas: 3,
      ownerSheetId: 'a',
      visibility: 'public',
      custom: true,
    });
    expect(out.cards).toHaveLength(5);
    expect(out.sheets[0].assignedCardIds).toEqual(['minha-faca-1']);
  });
});
