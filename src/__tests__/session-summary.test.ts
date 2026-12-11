import { describe, expect, it } from 'vitest';
import {
  buildCastleSection,
  buildEncounterAndRollsSection,
  buildHexcrawlSection,
  buildImprovSections,
  buildPartyTableSection,
  buildResourcesSection,
  buildSessionSummaryMarkdown,
  localDateKey,
} from '../lib/session-summary';
import { createInitialCampaignState } from '../lib/seed-campaign';
import {
  formatHelpText,
  parseCliArgs,
  parseEnvContent,
} from '../../scripts/pull-supabase';
import type { CampaignState, CardData, RollResult } from '../types';

function makeRichCampaignState(): CampaignState {
  const state = createInitialCampaignState('franca-medieval');
  state.meta.sessionCount = 3;
  state.meta.revision = 14;

  // 1) Estado dos PJs (PV, PD, PA, Dado de Pavor, Condições, Lesões, Traumas)
  const vivienne = state.sheets.find((s) => s.alias === 'Pierre') ?? state.sheets[0];
  vivienne.name = 'Vivienne de Lioncourt';
  vivienne.alias = 'Pierre';
  vivienne.pv = { current: 14, max: 18, nonLethal: 2 };
  vivienne.pd = { current: 11, max: 14 };
  vivienne.pa = { current: 1, max: 2 };
  vivienne.dreadDie = 'd6';
  vivienne.conditions = [
    {
      id: 'cond-1',
      name: 'Vulnerável',
      category: 'essencial',
      effect: '+d4 dano',
      stacks: 2,
    },
  ];
  vivienne.lesions = [
    {
      id: 'les-1',
      name: 'Contusão',
      category: 'lesao',
      effect: 'Físico -1 passo',
      clockFilled: 1,
      clockTotal: 4,
    },
  ];
  vivienne.traumas = [
    {
      id: 'tr-1',
      name: 'Pânico',
      category: 'trauma',
      effect: 'Recebe Dado de Pavor',
    },
  ];
  vivienne.prepAdvantage = 'Refeição reforçada (+d4 Vigor)';
  vivienne.clocks = [
    { id: 'clk-pj', title: 'Cicatrizar costela', kind: 'lesao', filled: 2, total: 4 },
  ];

  const louis = state.sheets.find((s) => s.name === 'Louis') ?? state.sheets[1];
  louis.pv = { current: 16, max: 16 };
  louis.pd = { current: 9, max: 16 };
  louis.pa = { current: 0, max: 1 };
  louis.dreadDie = null;
  louis.conditions = [];
  louis.lesions = [];
  louis.traumas = [];

  // 2) Recursos e cargas de cartas atribuídas
  state.resources = {
    silver: 12,
    balms: 2,
    medals: 'Medalhas de cidadãos honorários de Wissembach',
    notes: 'Inclui 2 pratas do escambo na Encruzilhada.',
  };

  const cardAstrolabio: CardData = {
    id: 'card-astrolabio',
    tipo: 'item',
    titulo: 'Astrolábio de Latão',
    elemento: 'conhecimento',
    icone: 'compass',
    cargas: 3,
    cargasUsadas: 1,
    efeito: 'Aponta distorções na Membrana.',
    tamanho: 'poker',
    ownerSheetId: louis.id,
  };
  const cardBalsamo: CardData = {
    id: 'card-balsamo-yule',
    tipo: 'item',
    titulo: 'Bálsamo de Pinheiro',
    elemento: 'mundano',
    icone: 'flask',
    cargas: 'unico',
    cargasUsadas: 0,
    efeito: 'Recupera 2d4 PV.',
    tamanho: 'poker',
  };
  const cardGrupo: CardData = {
    id: 'card-sino-vigia',
    tipo: 'item',
    titulo: 'Sino da Vigília',
    elemento: 'energia',
    icone: 'bell',
    cargas: 2,
    cargasUsadas: 2,
    efeito: 'Afasta sombras menores.',
    tamanho: 'poker',
  };

  vivienne.assignedCardIds = [cardBalsamo.id];
  vivienne.cardChargesUsed = { [cardBalsamo.id]: 1 };
  louis.assignedCardIds = [cardAstrolabio.id];
  louis.cardChargesUsed = { [cardAstrolabio.id]: 2 };
  state.cards = [cardAstrolabio, cardBalsamo, cardGrupo];

  // 3) Castelo de Valgris
  state.castle.attention = 2;
  state.castle.supplyDie = 'd8';
  state.castle.membraneState = 'danificada';
  state.castle.silver = 12;
  state.castle.clocks = [
    { id: 'c-forja', title: 'Reerguer a Forja', kind: 'projeto', filled: 3, total: 6 },
  ];
  state.castle.tarotLog = [
    {
      id: 'tarot-1',
      timestamp: new Date('2026-12-13T19:30:00').toISOString(),
      characterName: 'Louis',
      question: 'Onde está o coração de Monet?',
      arcanaName: 'O Eremita',
      group: 'luz',
      focus: 'Pista precisa de quem já passou por ali.',
      lossCount: 0,
    },
  ];

  // 4) Mapa 3D dos Vosges
  state.hexcrawl.partyHex = { q: 0, r: 1 };
  state.hexcrawl.hexes = [
    {
      q: 0,
      r: 0,
      elevationMeters: 351,
      heightLevel: 3,
      baseTile: 'road_m',
      baseRotation: 0,
      terrainFeature: null,
      terrainRotation: 0,
      poiModel: 'castle_red',
      poiRotation: 0,
      visibility: 'populated',
      title: 'Castelo de Valgris',
      description: 'Base segura do grupo.',
    },
    {
      q: -1,
      r: 1,
      elevationMeters: 450,
      heightLevel: 4,
      baseTile: 'road_m',
      baseRotation: 0,
      terrainFeature: 'trees_a_small',
      terrainRotation: 0,
      poiModel: 'lumbermill_yellow',
      poiRotation: 0,
      visibility: 'populated',
      title: 'Bosque do Gautier',
      description: 'Carvoaria de Gautier.',
    },
    {
      q: 0,
      r: 1,
      elevationMeters: 381,
      heightLevel: 3,
      baseTile: 'road_g',
      baseRotation: 0,
      terrainFeature: 'trees_a_small',
      terrainRotation: 0,
      poiModel: 'tent_camp',
      poiRotation: 0,
      visibility: 'terrain',
      title: 'Encruzilhada de Acesso',
      description: 'Entroncamento nevado.',
    },
    {
      q: 1,
      r: 3,
      elevationMeters: 212,
      heightLevel: 0,
      baseTile: 'grass',
      baseRotation: 0,
      terrainFeature: 'hills_b',
      terrainRotation: 0,
      poiModel: 'ruins_destroyed',
      poiRotation: 0,
      visibility: 'rumored',
      title: 'Ruínas de Monet',
      description: 'Povoado incendiado.',
      rumorTitle: 'Ruínas de Monet (Boato)',
      rumorDescription: 'Ninguém volta de lá vivo.',
    },
    {
      q: -2,
      r: 0,
      elevationMeters: 399,
      heightLevel: 3,
      baseTile: 'grass',
      baseRotation: 0,
      terrainFeature: 'trees_b_large',
      terrainRotation: 0,
      poiModel: 'pagan_grove',
      poiRotation: 0,
      visibility: 'hidden',
      title: 'Bosque Secreto Oculto',
      description: 'Não deve aparecer.',
    },
  ];

  // 5) Encontro e Rolagens
  if (state.dm) {
    state.dm.encounter = {
      active: true,
      name: 'Caçada ao Javali de Yule',
      round: 2,
      currentPhase: 'corpo-a-corpo',
      membraneState: 'danificada',
      countdownName: 'Chegada da Nevasca',
      countdownCurrent: 3,
      countdownMax: 5,
      combatants: [
        {
          id: 'comb-javali',
          kind: 'threat',
          refId: 'javali-yule',
          name: 'Javali de Yule',
          pvCurrent: 9,
          pvMax: 22,
          rd: '1',
          declaredPhase: 'corpo-a-corpo',
          actedThisRound: false,
          conditions: ['Vulnerável'],
        },
      ],
      dmNotes: 'Recua para a mata se cair abaixo de 6 PV.',
    };
    state.dm.sessionNotes = 'Mascate Benoît agradeceu e ofereceu desconto futuro.';
  }

  const rolls: RollResult[] = [
    {
      id: 'r-old',
      timestamp: new Date('2026-11-28T20:10:00').toISOString(),
      actorName: 'Jacques',
      label: 'Luta (sessão anterior)',
      dice: [],
      total: 10,
      ra: 6,
      rb: 4,
      dt: 7,
      success: true,
      isCritSuccess: false,
      isCritFailure: false,
    },
    {
      id: 'r-secret',
      timestamp: new Date('2026-12-13T20:12:00').toISOString(),
      actorName: 'Mestre',
      label: 'Percepção Secreta do Cultista',
      dice: [],
      total: 15,
      ra: 9,
      rb: 6,
      dt: 10,
      success: true,
      isCritSuccess: false,
      isCritFailure: false,
      secret: true,
    },
    {
      id: 'r-pub-1',
      timestamp: new Date('2026-12-13T20:15:00').toISOString(),
      actorName: 'Louis',
      label: 'Bruxaria',
      dice: [],
      total: 14,
      ra: 8,
      rb: 6,
      dt: 10,
      success: true,
      isCritSuccess: false,
      isCritFailure: false,
    },
    {
      id: 'r-pub-2',
      timestamp: new Date('2026-12-13T21:05:00').toISOString(),
      actorName: 'Pierre',
      label: 'Disciplina',
      dice: [],
      total: 12,
      ra: 6,
      rb: 6,
      dt: 10,
      dreadDieValue: 1,
      dreadCleared: true,
      success: true,
      isCritSuccess: true,
      isCritFailure: false,
    },
  ];
  state.rollHistory = rolls;

  return state;
}

describe('session-summary — Exportação pós-sessão para Obsidian', () => {
  it('gera relatório completo em Markdown pt-BR com PJs, recursos, cargas, Castelo, Mapa 3D, encontro e rolagens públicas', () => {
    const state = makeRichCampaignState();
    const now = new Date('2026-12-13T22:30:00');
    const md = buildSessionSummaryMarkdown(state, now);

    // Cabeçalho + metadados
    expect(md).toContain('### Registro do Valgris Hub (2026-12-13)');
    expect(md).toContain('França Medieval · Sessão 3 · revisão 14');

    // Estado dos PJs (tabela com PV, PD, PA, Dado de Pavor, Condições, Lesões e Traumas)
    expect(md).toContain('| PJ | PV | PD | PA | Dado de Pavor | Condições | Lesões | Traumas |');
    expect(md).toContain(
      '| [[Vivienne de Lioncourt\\|Pierre]] | 14/18 (2 NL) | 11/14 | 1/2 | `d6` | Vulnerável (x2) | Contusão (1/4) | Pânico |'
    );
    expect(md).toContain('| [[Louis]] | 16/16 | 9/16 | 0/1 | — | — | — | — |');
    expect(md).toContain('Refeição reforçada (+d4 Vigor)');
    expect(md).toContain('Cicatrizar costela (`2/4`)');

    // Recursos do Grupo + cargas das cartas atribuídas
    expect(md).toContain('#### Recursos do Grupo');
    expect(md).toContain(
      '- **Moedas de prata:** 12 · **Medalhas:** Medalhas de cidadãos honorários de Wissembach'
    );
    expect(md).toContain('**Astrolábio de Latão** *(Louis)*: `2/3`');
    expect(md).toContain('**Bálsamo de Pinheiro** *(Pierre)*: `1/1 (uso único · esgotada)`');
    expect(md).toContain('**Sino da Vigília** *(Grupo)*: `2/2 · esgotada`');

    // Castelo de Valgris
    expect(md).toContain('#### [[Castelo de Valgris]]');
    expect(md).toContain(
      '- **Membrana:** 3. Danificada · **Atenção:** `2` · **Dado de Suprimento:** `d8` · **Cofre:** 12 pratas'
    );
    expect(md).toContain('**Alas ativas / construídas');
    expect(md).toContain('**Cozinha e Despensa**');
    expect(md).toContain('**Alas disponíveis');
    expect(md).toContain('Reerguer a Forja (`3/6`)');
    expect(md).toContain('**Louis** tirou **O Eremita** *(luz)*');

    // Mapa 3D dos Vosges
    expect(md).toContain('#### Mapa 3D dos Vosges');
    expect(md).toContain('- **Posição atual do grupo:** **Encruzilhada de Acesso** `(0, 1)`');
    expect(md).toContain('- **Hexes revelados — Populado (2):**');
    expect(md).toContain('`(-1, 1)` **Bosque do Gautier**');
    expect(md).toContain('`(0, 0)` **Castelo de Valgris**');
    expect(md).toContain('- **Hexes revelados — Terreno (1):**');
    expect(md).toContain('`(0, 1)` Encruzilhada de Acesso');
    expect(md).toContain('- **Rumores ativos (1):**');
    expect(md).toContain('`(1, 3)` **Ruínas de Monet (Boato)** — Ninguém volta de lá vivo.');
    expect(md).not.toContain('Bosque Secreto Oculto');

    // Encontro ativo e rolagens públicas (excluindo segredos e sessões anteriores)
    expect(md).toContain('#### Encontro e Rolagens da Sessão');
    expect(md).toContain(
      '**Caçada ao Javali de Yule** *(ativo)* · Rodada `2` · Fase: Corpo a Corpo · Membrana: 3. Danificada'
    );
    expect(md).toContain('Chegada da Nevasca `3/5`');
    expect(md).toContain('**Javali de Yule:** `9/22` PV · RD 1 · Vulnerável');
    expect(md).toContain('> [!danger]- Notas do encontro (somente mestre)');
    expect(md).toContain('> Recua para a mata se cair abaixo de 6 PV.');
    expect(md).toContain('**Rolagens públicas da sessão (2):**');
    expect(md).toContain('`20:15` **Louis** — Bruxaria: **14** (DT 10 · sucesso) · RA 8 / RB 6');
    expect(md).toContain(
      '`21:05` **Pierre** — Disciplina: **12** (DT 10 · crítico) · RA 6 / RB 6 · Pavor 1 — dissipado'
    );
    expect(md).not.toContain('Percepção Secreta do Cultista');
    expect(md).not.toContain('Luta (sessão anterior)');

    // Notas do escudo recolhidas
    expect(md).toContain('> [!danger]- Notas do Escudo (somente mestre)');
    expect(md).toContain('> Mascate Benoît agradeceu e ofereceu desconto futuro.');
  });

  it('funciona no dia seguinte à sessão (fallback para o último dia com rolagens públicas) e sem dados de DM (modo --public)', () => {
    const state = makeRichCampaignState();
    state.dm = null;

    // Exportação executada 1 dia depois da sessão
    const nextDay = new Date('2026-12-14T10:00:00');
    const md = buildSessionSummaryMarkdown(state, nextDay);

    expect(md).toContain('### Registro do Valgris Hub (2026-12-14)');
    expect(md).toContain('**Últimas rolagens públicas (2026-12-13 · 2):**');
    expect(md).toContain('**Louis** — Bruxaria: **14**');
    expect(md).not.toContain('Percepção Secreta do Cultista');
    expect(md).not.toContain('Notas do Escudo');

    // Quando onlyTodayRolls=true, não inclui rolagens de ontem
    const strictSection = buildEncounterAndRollsSection(state, nextDay, { onlyTodayRolls: true });
    expect(strictSection).toContain('Nenhum encontro ativo e nenhuma rolagem pública registrada.');
  });

  it('escapa caracteres de tabela e trata listas vazias sem quebrar Markdown', () => {
    const state = makeRichCampaignState();
    state.sheets[0].conditions = [
      { id: 'c-pipe', name: 'Frio | Neve', category: 'essencial', effect: 'Dano frio' },
    ];
    const partyMd = buildPartyTableSection([state.sheets[0]]);
    expect(partyMd).toContain('Frio \\| Neve');

    state.cards = [];
    for (const s of state.sheets) {
      s.assignedCardIds = [];
      s.cardChargesUsed = {};
    }
    const resMd = buildResourcesSection(state);
    expect(resMd).toContain('nenhuma carga usada ou rastreada.');

    state.castle.nodes = [];
    const castleMd = buildCastleSection(state.castle);
    expect(castleMd).toContain('Alas ativas / construídas (0):** nenhuma.');

    state.hexcrawl.hexes = [];
    const hexMd = buildHexcrawlSection(state.hexcrawl);
    expect(hexMd).toContain('Posição atual do grupo:** `(0, 1)`');
    expect(hexMd).toContain('Rumores ativos (0):** nenhum.');
  });

  it('localDateKey formata AAAA-MM-DD com zeros à esquerda', () => {
    expect(localDateKey(new Date(2026, 0, 5, 9, 30))).toBe('2026-01-05');
  });
});

describe('session-summary — seções de improviso do Escudo (A4)', () => {
  const now = new Date('2026-12-13T22:30:00');
  const at = (hhmm: string) => new Date(`2026-12-13T${hhmm}:00`).toISOString();

  function stateWithImprov(): CampaignState {
    const state = makeRichCampaignState();
    const dm = state.dm!;
    dm.secrets = [
      {
        id: 's1',
        text: 'O livro da torre escreveu uma linha nova.',
        caseName: 'A Noite de Yule',
        revealed: true,
        revealedTo: ['Louis', 'Céline'],
        revealedAt: at('21:40'),
      },
      { id: 's2', text: 'Segredo ainda escondido.', revealed: false, revealedTo: [] },
      {
        id: 's3',
        text: 'Pista de uma sessão antiga.',
        revealed: true,
        revealedTo: ['Louis'],
        revealedAt: new Date('2026-11-22T21:00:00').toISOString(),
      },
    ];
    dm.sessionNpcs = [
      {
        id: 'n1',
        name: 'Greta Keller',
        trade: 'Parteira',
        trait: 'Sussurra no fim das frases',
        wants: 'Reencontrar alguém que desapareceu',
        knows: 'Viu algo estranho na estrada',
        hides: 'Abrigou alguém procurado em casa',
        underPressure: 'Foge, sem olhar para trás',
        savedAt: at('21:10'),
        relationNote: 'Deve um favor ao grupo',
      },
    ];
    dm.sessionLog = [
      { id: 'l1', kind: 'tabela', text: 'Oráculo sim ou não: Sim, mas… (com custo) (1d6 = 4)', at: at('21:50') },
      { id: 'l2', kind: 'relogio', text: 'O pântano se espalha: 2/6 → 3/6', at: at('21:55') },
      { id: 'l3', kind: 'viagem', text: 'Dia 2, manhã: pântano de morte — rastros de crianças', at: at('20:30') },
      { id: 'l4', kind: 'espolio', text: '3 moedas de prata entregues ao cofre do Castelo', at: at('22:00') },
      { id: 'l5', kind: 'tabela', text: 'Resultado antigo demais', at: new Date('2026-12-10T10:00:00').toISOString() },
    ];
    dm.challenges = dm.challenges.slice(0, 1).map((c) => ({
      ...c,
      state: 'Investigado',
      information: c.information.map((i, idx) => ({ ...i, revealed: idx === 0 })),
    }));
    return state;
  }

  it('gera as seções pedidas: pistas, NPCs, estado do caso, tabelas, relógios, viagem e espólio', () => {
    const md = buildSessionSummaryMarkdown(stateWithImprov(), now);
    expect(md).toContain('#### Pistas descobertas');
    expect(md).toContain('- O livro da torre escreveu uma linha nova. — revelada a Louis, Céline *(A Noite de Yule)*');
    expect(md).not.toContain('Segredo ainda escondido.');
    expect(md).not.toContain('Pista de uma sessão antiga.');

    expect(md).toContain('#### NPCs e relações alterados');
    expect(md).toContain('- **Greta Keller** *(Parteira)* — Deve um favor ao grupo');
    expect(md).toContain('````markdown');
    expect(md).toContain('papel: Parteira');
    expect(md).toContain('- **O que faz sob pressão:** Foge, sem olhar para trás');

    expect(md).toContain('#### Mudanças no estado do caso');
    expect(md).toContain('Investigado');

    expect(md).toContain('#### Resultados fixados das tabelas');
    expect(md).toContain('Oráculo sim ou não: Sim, mas… (com custo) (1d6 = 4)');
    expect(md).not.toContain('Resultado antigo demais');
    expect(md).toContain('#### Relógios que avançaram');
    expect(md).toContain('O pântano se espalha: 2/6 → 3/6');
    expect(md).toContain('#### Eventos de viagem');
    expect(md).toContain('#### Espólio entregue');
    expect(md).toContain('`22:00` 3 moedas de prata entregues ao cofre do Castelo');
  });

  it('sem o que dizer, nenhuma seção de improviso aparece (e sem estado de Mestre também não)', () => {
    const state = makeRichCampaignState();
    state.dm!.secrets = [];
    state.dm!.sessionNpcs = [];
    state.dm!.sessionLog = [];
    state.dm!.challenges = [];
    expect(buildImprovSections(state, now)).toEqual([]);
    expect(buildImprovSections({ ...state, dm: null }, now)).toEqual([]);
  });

  it('sem notas do Mestre, o NPC sai só como linha (sem o bloco com o que esconde)', () => {
    const md = buildSessionSummaryMarkdown(stateWithImprov(), now, { includeDmNotes: false });
    expect(md).toContain('- **Greta Keller** *(Parteira)*');
    expect(md).not.toContain('Abrigou alguém procurado em casa');
  });
});

describe('pull-supabase CLI — parser de .env, argumentos e ajuda', () => {
  it('faz parse seguro de arquivos .env ignorando comentários e mantendo aspas', () => {
    const parsed = parseEnvContent(`
      # Comentário
      VITE_SUPABASE_URL="https://exemplo.supabase.co"
      export VITE_SUPABASE_ANON_KEY='chave-anon-publica'
      VALGRIS_SLUG=franca-medieval # comentário inline
      VALGRIS_GM_SECRET="segredo-com-espaco"
    `);

    expect(parsed).toEqual({
      VITE_SUPABASE_URL: 'https://exemplo.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'chave-anon-publica',
      VALGRIS_SLUG: 'franca-medieval',
      VALGRIS_GM_SECRET: 'segredo-com-espaco',
    });
  });

  it('interpreta flags CLI (--slug, --gm, --public, --out, --json, --help)', () => {
    const opts = parseCliArgs([
      '--slug',
      'minha-campanha',
      '--gm=meu-segredo',
      '--out',
      'resumo.md',
      '--json=backup.json',
    ]);
    expect(opts).toEqual({
      help: false,
      usePublic: false,
      slug: 'minha-campanha',
      gmSecret: 'meu-segredo',
      outPath: 'resumo.md',
      jsonPath: 'backup.json',
    });

    expect(parseCliArgs(['--public', '--help'])).toEqual({
      help: true,
      usePublic: true,
    });

    expect(() => parseCliArgs(['--flag-invalida'])).toThrow(/Opção desconhecida/);
  });

  it('exibe ajuda clara sem vazar segredos reais', () => {
    const help = formatHelpText();
    expect(help).toContain('npm run pull:supabase');
    expect(help).toContain('--slug');
    expect(help).toContain('--gm');
    expect(help).toContain('--public');
    expect(help).toContain('--out');
    expect(help).toContain('--json');
    expect(help).toContain('src/data/live-backup.json');
    expect(help).toContain('VITE_SUPABASE_URL');
    expect(help).toContain('VALGRIS_GM_SECRET');
  });
});

describe('recap público e hipóteses (B4)', () => {
  it('hipóteses dos jogadores viram seção do resumo e o recap chega ao jogador', async () => {
    const { buildSessionSummaryMarkdown, playerHypotheses } = await import('../lib/session-summary');
    const { createInitialCampaignState } = await import('../lib/seed-campaign');
    const { sanitizeCampaignForPlayer } = await import('../lib/sanitize');
    const state = createInitialCampaignState();
    state.sheets[0] = { ...state.sheets[0], publicNotes: 'Passado.\nHipótese: o moleiro é o culpado\n- hipotese: a sineta é falsa' };
    state.meta = { ...state.meta, recap: { text: 'Chegaram ao moinho.', updatedAt: '2026-12-13T00:00:00Z' } };
    expect(playerHypotheses(state.sheets).map((h) => h.text)).toEqual(['o moleiro é o culpado', 'a sineta é falsa']);
    expect(buildSessionSummaryMarkdown(state)).toContain('#### Hipóteses dos jogadores');
    expect(sanitizeCampaignForPlayer(state).meta.recap?.text).toBe('Chegaram ao moinho.');
  });
});
