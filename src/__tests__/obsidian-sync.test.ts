import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  exportCardNoteToMarkdown,
  exportCardToMarkdown,
  exportCastleStateToMarkdown,
  exportPoiToMarkdown,
  exportSheetToMarkdown,
  exportThreatToMarkdown,
} from '../lib/obsidian-exporter';
import {
  extractCardsFromMarkdown,
  parseCharacterMarkdown,
  parseObsidianMarkdown,
  parsePointOfInterestMarkdown,
  parseThreatMarkdown,
} from '../lib/obsidian-parser';
import type { VaultSnapshot } from '../types/campaign';
import type { CardData } from '../types/cards';
import type { PointOfInterestEntry, ThreatEntry } from '../types/dm';
import type { CharacterSheet } from '../types/sheet';

const SNAPSHOT_PATH = path.resolve(process.cwd(), 'src/data/vault-snapshot.json');

describe('obsidian-parser', () => {
  it('parseia ficha de PJ completa incluindo segredo em callout danger e cards embutidos', () => {
    const md = `---
tipo: pj
campanha: França Medieval
jogador: Cris
vocação: Princesa
perfil: Vigilante
nível: 3
pv: 18
pd: 14
pa: 0
status: ativo
ficha rpgpedia: https://rpgpedia.com/ficha/ordem-paranormal-2/test
statblock: inline
name: Céline
hp: 18
ac: 0
level: 3
---

# Céline

**Perfil:** Vigilante · **Vocação:** Princesa · **Nível:** 3

## Ficha

\`\`\`statblock
layout: OP2 - Criatura
name: Céline
player: true
hp: 18
ac: 0
level: 3
elemento: Vigilante
papel: Princesa
nivel: Nível 3
rd: "0 PA · PD 14"
atributos:
  - d6
  - d4
  - d12
pericias: "Animais d10, Aptidão (Nobreza d10, Erudição d8, Artes d6), Enganação d8, Pontaria d8, Ofício (Herborismo d6)"
ataques:
  - name: "Arco (À distância)"
    desc: "Teste d6 + d8 (Físico + Pontaria) · Dano RA + 1."
  - name: "Ataque com Espectro"
    desc: "Teste d6 + d4 + d6 (Físico + Luta + lobo) · Dano RA + 1."
habilidades:
  - name: "Prontidão (Perfil)"
    desc: "1x/rodada, gasta 2 PD para rerrolar um dado."
  - name: "Amor pela Descoberta"
    desc: "Recupera 1 PD ao examinar um ponto de interesse."
\`\`\`

## Referência rápida de mesa

- **Equipamento de combate:** Arco (\`RA + 1\`), Espectro.

## História e notas do mestre

- Veio aos Vosges no inverno.

> [!danger]- Segredo da personagem (somente mestre e Cris)
> - **Quem é Espectro:** o namorado transformado em lobo.

## Cards imprimíveis (Valgris Press)

\`\`\`card
tipo: item
titulo: Arco de Céline
subtitulo: Arma · Céline
elemento: mundano
icone: feather
custo: "1 ação"
efeito: >
  Ataque à distância com **Físico + Pontaria**. Dano **RA + 1**.
flavor: "Corda encerada contra a neve."
\`\`\`
`;

    const sheet = parseCharacterMarkdown(md, '01 - O Grupo/Céline.md');
    expect(sheet).not.toBeNull();
    expect(sheet!.id).toBe('pj-celine');
    expect(sheet!.playerName).toBe('Cris');
    expect(sheet!.profile).toBe('Vigilante');
    expect(sheet!.pv).toEqual({ current: 18, max: 18 });
    expect(sheet!.pd).toEqual({ current: 14, max: 14 });
    expect(sheet!.attributes).toEqual({ fisico: 'd6', mente: 'd4', emocao: 'd12' });
    expect(sheet!.skills.animais).toBe('d10');
    expect(sheet!.skills.aptidao).toBe('d10');
    expect(sheet!.skills.oficio).toBe('d6');
    expect(sheet!.skills.luta).toBe('d4');
    expect(sheet!.aptitudes).toHaveLength(3);
    expect(sheet!.crafts).toEqual([{ name: 'Herborismo', die: 'd6' }]);
    expect(sheet!.attacks[0]).toMatchObject({
      attribute: 'fisico',
      skill: 'pontaria',
      damageFormula: 'RA + 1',
      phase: 'distancia',
    });
    expect(sheet!.attacks[1].extraDice).toEqual(['d6']);
    expect(sheet!.abilities[0].costPd).toBe(2);
    expect(sheet!.abilities[1].costPd).toBeUndefined();
    expect(sheet!.publicNotes).toContain('Veio aos Vosges');
    expect(sheet!.publicNotes).not.toContain('namorado');
    expect(sheet!.secretNotes).toContain('namorado transformado em lobo');
    expect(sheet!.assignedCardIds).toEqual(['item-arco-de-celine']);
  });

  it('parseia criatura em formato legado ([!example]) e formato moderno (statblock)', () => {
    const legacyMd = `---
tipo: criatura
elemento: Morte
papel: chefe
pv: 40
caso: A Canção da Montanha
---

# O Flautista

> [!quote] Descrição
> UM HOMEM ALTO E MAGRO DEMAIS.

## Estratégia

| Rodada | Ação |
|---|---|
| 1 | Presença Aterradora |
| 2 | Melodia que Desperta |

## Ficha

> [!example] O Flautista
> **Físico** d8 · **Mente** d8 · **Emoção** d10 · **PV** 40
> **Perícias:** Acrobacia d8, Aptidão (artes) d12
> **Redução de dano:** imune enquanto tiver a flauta; sem ela, RD 5.
>
> **Ataque corpo a corpo.** Coto de osso (teste d8 + d8, dano RA +3).

## Habilidades

- **Presença Aterradora.** Sofrem 2d6 de dano emocional.
- **Não Cantem.** Quem cantarola sofre 2d6 de absorção.

## Enigma de Medo

- **Lenda que originou a criatura:** "o homem dos ratos".

| Âncora | Onde está | Como destruir |
|---|---|---|
| Flauta de osso | Na mão esquerda | Tocar o órgão |
`;

    const legacyThreat = parseThreatMarkdown(legacyMd, 'Flautista.md');
    expect(legacyThreat).not.toBeNull();
    expect(legacyThreat!.element).toBe('morte');
    expect(legacyThreat!.role).toBe('chefe');
    expect(legacyThreat!.pv).toBe(40);
    expect(legacyThreat!.attributes).toEqual({ fisico: 'd8', mente: 'd8', emocao: 'd10' });
    expect(legacyThreat!.attacks).toHaveLength(1);
    expect(legacyThreat!.abilities).toHaveLength(2);
    expect(legacyThreat!.strategy).toHaveLength(2);
    expect(legacyThreat!.anchors).toHaveLength(1);
    expect(legacyThreat!.legend).toContain('homem dos ratos');
  });

  it('parseia Ponto de Interesse legado (tabelas) e detecta tipo automaticamente', () => {
    const poiMd = `---
tipo: ponto de interesse
campanha: França Medieval
caso: A Canção da Montanha
cena: Cena 2 - O Salão do Órgão
ordem: 9
estado: intacto
peça da solução: flauta de osso 5
---

# Roda das Crianças

> [!quote] Cabeçalho
> **Seis crianças em roda**
>
> Seis crianças paradas de mãos dadas.
>
> **Pontos visíveis relacionados:** [[Órgão de Pedra]]

## Quadro de informações

| Perícia | DT | Informação objetiva para os jogadores | Condição |
|---|---:|---|---|
| Percepção | 6 | Uma menina segura uma flauta de osso. | |
| Bruxaria | 10 | Quando o sol se puser, acordam como outra coisa. | |

## Interagir

| Ação descrita pelo jogador | Resultado | Consequência |
|---|---|---|
| Pegar a flauta | 1 ação | d4 de dano de absorção |

## Recursos e itens

| Item ou recurso | Como obter | Efeito mecânico | Pego? |
|---|---|---|---|
| Flauta de osso 5 | Mão da menina | Tubo do órgão | |

> [!danger]- Descrição contextual (somente mestre)
> A roda é o relógio da Cena 2.
`;

    const detected = parseObsidianMarkdown(poiMd, 'Roda.md');
    expect(detected.kind).toBe('poi');
    if (detected.kind === 'poi') {
      expect(detected.poi.name).toBe('Roda das Crianças');
      expect(detected.poi.information).toHaveLength(2);
      expect(detected.poi.interactions).toHaveLength(1);
      expect(detected.poi.resources).toHaveLength(1);
      expect(detected.poi.context).toContain('relógio da Cena 2');
    }
  });
});

describe('obsidian-exporter round-trip', () => {
  it('exporta e re-parseia CharacterSheet preservando estado ferido, atributos, perícias e segredos', () => {
    const sampleSheet: CharacterSheet = {
      id: 'pj-vivienne-de-lioncourt',
      name: 'Vivienne de Lioncourt',
      alias: 'Pierre',
      playerName: 'Ana',
      profile: 'Vigilante',
      vocation: 'Ex-nobre e senhor de armas',
      level: 3,
      tier: 'iniciante',
      status: 'ferido',
      rpgpediaUrl: 'https://rpgpedia.com/ficha/ordem-paranormal-2/o9234',
      pv: { current: 11, max: 17 },
      pd: { current: 9, max: 15 },
      pa: { current: 2, max: 3 },
      dreadDie: 'd8',
      lesionTestsInScene: 0,
      traumaTestsInScene: 0,
      attributes: { fisico: 'd8', mente: 'd8', emocao: 'd6' },
      skills: {
        acrobacia: 'd6',
        animais: 'd4',
        aptidao: 'd6',
        atletismo: 'd8',
        bruxaria: 'd4',
        crime: 'd4',
        disciplina: 'd8',
        enganacao: 'd10',
        furtividade: 'd4',
        inspecionar: 'd4',
        intimidar: 'd4',
        intuicao: 'd4',
        luta: 'd8',
        medicina: 'd4',
        oficio: 'd4',
        percepcao: 'd4',
        persuasao: 'd4',
        pontaria: 'd4',
        sobrevivencia: 'd6',
        vigor: 'd6',
      },
      aptitudes: [
        { name: 'Erudição', die: 'd6' },
        { name: 'Nobreza', die: 'd6' },
      ],
      crafts: [],
      attacks: [
        {
          id: 'atk-1',
          name: 'Espada do castelo (Corpo a corpo)',
          attribute: 'fisico',
          skill: 'luta',
          damageFormula: 'RA + 3',
          range: 'corpo-a-corpo',
          phase: 'corpo-a-corpo',
          element: 'mundano',
          desc: 'Teste d8 + d8 (Físico + Luta) · Dano RA + 3.',
        },
      ],
      abilities: [
        {
          id: 'hab-1',
          name: 'Prontidão (Perfil)',
          source: 'perfil',
          costPd: 2,
          desc: '1x/rodada, gasta 2 PD para rerrolar um dado.',
        },
      ],
      conditions: [],
      lesions: [],
      traumas: [],
      relations: [],
      clocks: [],
      assignedCardIds: ['item-espada-do-castelo'],
      cardChargesUsed: {},
      prepAdvantage: 'Refeição reforçada (+d4 em Vigor)',
      equipmentNotes: 'Espada do castelo (RA + 3), Armadura (3 PA).',
      publicNotes: 'Arrumou a cozinha do Castelo de Valgris.',
      secretNotes: 'Segredo nobre mantido em sigilo.',
    };

    const swordCard: CardData = {
      id: 'item-espada-do-castelo',
      tipo: 'item',
      titulo: 'Espada do Castelo',
      subtitulo: 'Arma · Pierre',
      elemento: 'mundano',
      icone: 'swords',
      custo: '1 ação',
      efeito: 'Dano RA + 3.',
      flavor: 'Lâmina longa equilibrada.',
      tamanho: 'poker',
    };

    const md = exportSheetToMarkdown(sampleSheet, [swordCard]);
    expect(md).toContain('tipo: pj');
    expect(md).toContain('```statblock');
    expect(md).toContain('```card');
    expect(md).toContain('> [!danger]- Segredo e notas do mestre');

    const reparsed = parseCharacterMarkdown(md, 'Vivienne.md');
    expect(reparsed).not.toBeNull();
    expect(reparsed!.name).toBe(sampleSheet.name);
    expect(reparsed!.alias).toBe('Pierre');
    expect(reparsed!.playerName).toBe('Ana');
    expect(reparsed!.pv).toEqual({ current: 11, max: 17 });
    expect(reparsed!.pd).toEqual({ current: 9, max: 15 });
    expect(reparsed!.pa).toEqual({ current: 2, max: 3 });
    expect(reparsed!.dreadDie).toBe('d8');
    expect(reparsed!.attributes).toEqual(sampleSheet.attributes);
    expect(reparsed!.skills).toEqual(sampleSheet.skills);
    expect(reparsed!.aptitudes).toEqual(sampleSheet.aptitudes);
    expect(reparsed!.prepAdvantage).toBe('Refeição reforçada (+d4 em Vigor)');
    expect(reparsed!.publicNotes).toContain('Arrumou a cozinha');
    expect(reparsed!.secretNotes).toContain('Segredo nobre');
    expect(reparsed!.assignedCardIds).toEqual(['item-espada-do-castelo']);
  });

  it('exporta e re-parseia ThreatEntry com layout elemental e sem parênteses no nome do statblock', () => {
    const threat: ThreatEntry = {
      id: 'threat-zumbi-de-sangue',
      name: 'Zumbi de Sangue (Monet)',
      element: 'sangue',
      role: 'lacaio',
      level: 2,
      pv: 15,
      rd: '2 contra dano mundano (ignorada por Morte)',
      presence: '2d4 PD (Disciplina DT 7 reduz à metade)',
      attributes: { fisico: 'd8', mente: 'd4', emocao: 'd6' },
      skillsText: 'Atletismo d8, Luta d8',
      immunities: 'Cego',
      oppression: 'Oprimida por Morte',
      description: 'Um corpo humano esfolado avançando na neve.',
      attacks: [{ name: 'Garras', desc: 'Teste d8 + d8 · Dano RA + 2.' }],
      abilities: [{ name: 'Faro de Calor', desc: 'Ignora neblina.' }],
      strategy: [{ name: 'Tática', desc: 'Ataca quem sangra.' }],
      legend: 'Incêndio de Monet há quarenta anos.',
      anchors: [{ name: 'Sino de Monet', desc: 'Na torre caída.' }],
      caseName: 'A Noite de Yule',
      status: 'em preparação',
      dmNotes: 'Usar 1 ou 2 na borda das ruínas.',
    };

    const md = exportThreatToMarkdown(threat);
    expect(md).toContain('layout: OP2 - Criatura Sangue');
    expect(md).toContain('name: Zumbi de Sangue Monet');
    expect(md).toContain('> UM CORPO HUMANO ESFOLADO AVANÇANDO NA NEVE.');

    const reparsed = parseThreatMarkdown(md);
    expect(reparsed).not.toBeNull();
    expect(reparsed!.element).toBe('sangue');
    expect(reparsed!.pv).toBe(15);
    expect(reparsed!.attributes).toEqual(threat.attributes);
    expect(reparsed!.attacks).toEqual(threat.attacks);
    expect(reparsed!.abilities).toEqual(threat.abilities);
    expect(reparsed!.anchors).toEqual(threat.anchors);
    expect(reparsed!.legend).toBe(threat.legend);
  });

  it('exporta e re-parseia PointOfInterestEntry sem perder pistas nem contexto secreto', () => {
    const poi: PointOfInterestEntry = {
      id: 'poi-salao-de-banquetes',
      name: 'Salão de Banquetes',
      type: 'ponto-de-interesse',
      caseName: 'O Castelo Sem Nome',
      scene: 'Cena 2 - As Ruínas de Valgris',
      order: 'Ponto 2',
      state: 'Intacto',
      description: 'Um salão largo de pedra com mesa posta para dois.',
      related: 'Aposentos dos Senhores',
      skills: 'Percepção · Inspecionar · Bruxaria',
      solutionPiece: 'Anel de Sinete de Arnaud',
      challenges: [{ name: 'Cofre — Destrancar', desc: '3d6 Crime, limite 5.' }],
      information: [
        { name: 'Percepção 6', desc: 'Ninguém chegou a comer.', revealed: false },
        { name: 'Bruxaria 8', desc: 'Sigilos dourados no brasão.', revealed: false },
        {
          name: 'Inspecionar 6',
          desc: 'Cartas de dívida dentro do cofre.',
          revealed: false,
          lockedBy: 'Cofre — Destrancar',
        },
      ],
      interactions: [{ name: 'Abrir o cofre', desc: 'Contém o anel e 4 pratas.' }],
      resources: [{ name: '4 moedas de prata', desc: 'No fundo do cofre.', taken: false }],
      context: 'Entrega a Pista-chave 1 sobre as dívidas de Arnaud.',
      persistentState: 'Futura sala principal do Castelo.',
    };

    const md = exportPoiToMarkdown(poi);
    expect(md).toContain('layout: OP2 - Ponto de Interesse');
    expect(md).toContain('bloqueada_por: "Cofre — Destrancar"');
    const reparsed = parsePointOfInterestMarkdown(md);
    expect(reparsed).not.toBeNull();
    expect(reparsed!.name).toBe(poi.name);
    expect(reparsed!.caseName).toBe(poi.caseName);
    expect(reparsed!.challenges).toEqual(poi.challenges);
    expect(reparsed!.information).toEqual(poi.information);
    expect(reparsed!.interactions).toEqual(poi.interactions);
    expect(reparsed!.resources).toEqual(poi.resources);
    expect(reparsed!.context).toBe(poi.context);
    expect(reparsed!.persistentState).toBe(poi.persistentState);
  });

  it('exporta e re-parseia CardData (incluindo visibilidade dm_only, cargas e nota completa)', () => {
    const card: CardData = {
      id: 'ritual-toque-cinza',
      tipo: 'ritual',
      titulo: 'Toque de Cinza Fria',
      subtitulo: 'Ritual · 1º Círculo',
      elemento: 'morte',
      icone: 'hourglass',
      custo: '3 PD',
      cargas: 3,
      cargasUsadas: 1,
      circulo: '1º Círculo',
      dt: 'DT 7',
      execucao: '2 ações',
      alcance: 'Toque',
      duracao: 'Instantânea',
      efeito: 'Causa RA + 2 de dano de Morte.',
      flavor: 'Entropia fria sobre carne.',
      tamanho: 'tarot',
      visibility: 'dm_only',
      ownerSheetId: 'pj-louis',
    };

    const block = exportCardToMarkdown(card);
    const parsed = extractCardsFromMarkdown(block);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      tipo: 'ritual',
      titulo: 'Toque de Cinza Fria',
      elemento: 'morte',
      cargas: 3,
      cargasUsadas: 1,
      circulo: '1º Círculo',
      dt: 'DT 7',
      visibility: 'dm_only',
      ownerSheetId: 'pj-louis',
      tamanho: 'tarot',
    });

    const noteMd = exportCardNoteToMarkdown(card, 'A Noite de Yule');
    expect(noteMd).toContain('tipo: ritual');
    expect(noteMd).toContain('```card');
  });
});

describe('vault-snapshot.json integridade (vault real França Medieval)', () => {
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf-8')) as VaultSnapshot;

  it('respeita o contrato VaultSnapshot e contagens consistentes', () => {
    expect(snapshot.counts.sheets).toBe(snapshot.sheets.length);
    expect(snapshot.counts.cards).toBe(snapshot.cards.length);
    expect(snapshot.counts.castleNodes).toBe(snapshot.castle.nodes.length);
    expect(snapshot.counts.threats).toBe(snapshot.threats.length);
    expect(snapshot.counts.challenges).toBe(snapshot.challenges.length);
  });

  it('extraiu os 4 PJs reais de 01 - O Grupo/ com atributos, ataques e segredos corretos', () => {
    expect(snapshot.sheets).toHaveLength(4);
    const byId = new Map(snapshot.sheets.map((s) => [s.id, s]));

    const celine = byId.get('pj-celine');
    expect(celine).toBeDefined();
    expect(celine!.playerName).toBe('Cris');
    expect(celine!.pv.max).toBe(18);
    expect(celine!.pd.max).toBe(14);
    expect(celine!.attributes).toEqual({ fisico: 'd6', mente: 'd4', emocao: 'd12' });
    expect(celine!.secretNotes).toContain('Espectro');
    expect(celine!.abilities.find((a) => a.name.includes('Amor pela Descoberta'))?.costPd).toBeUndefined();

    // Jacques saiu do grupo (NPC no castelo); Gustavo joga o Menino
    expect(byId.has('pj-jacques')).toBe(false);
    const menino = byId.get('pj-menino');
    expect(menino).toBeDefined();
    expect(menino!.profile).toBe('Executor');
    expect(menino!.playerName).toBe('Gustavo');
    expect(menino!.attributes).toEqual({ fisico: 'd10', mente: 'd4', emocao: 'd8' });
    expect(menino!.assignedCardIds).toContain('item-manto-da-coruja');

    const louis = byId.get('pj-louis');
    expect(louis).toBeDefined();
    expect(louis!.skills.medicina).toBe('d10');
    expect(louis!.skills.bruxaria).toBe('d8');
    expect(louis!.crafts).toEqual([{ name: 'Alquimia', die: 'd6' }]);
    const faca = louis!.attacks.find((a) => a.name.includes('Faca'));
    expect(faca?.skill).toBe('luta');
    expect(faca?.damageFormula).toBe('RA + 1');

    const pierre = byId.get('pj-vivienne-de-lioncourt');
    expect(pierre).toBeDefined();
    expect(pierre!.alias).toBe('Pierre');
    expect(pierre!.pa.max).toBe(3);
    expect(pierre!.skills.enganacao).toBe('d10');
  });

  it('extraiu criaturas (modernas e legadas) e pontos de interesse com contexto', () => {
    expect(snapshot.threats.length).toBeGreaterThanOrEqual(7);
    const threatIds = new Set(snapshot.threats.map((t) => t.id));
    expect(threatIds.has('threat-zumbi-de-sangue')).toBe(true);
    expect(threatIds.has('threat-existidos-de-valgris')).toBe(true);
    expect(threatIds.has('threat-javali-de-yule')).toBe(true);
    expect(threatIds.has('threat-bandido-da-mina')).toBe(true);
    expect(threatIds.has('threat-o-flautista')).toBe(true);

    expect(snapshot.challenges.length).toBeGreaterThanOrEqual(16);
    for (const poi of snapshot.challenges) {
      expect(poi.name.length).toBeGreaterThan(0);
      expect(poi.information.length).toBeGreaterThan(0);
      expect(poi.context.length).toBeGreaterThan(0);
    }
  });

  it('extraiu cartas sem IDs duplicados, cobrindo todos os 5 tipos e separação public/dm_only', () => {
    const ids = snapshot.cards.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);

    const tipos = new Set(snapshot.cards.map((c) => c.tipo));
    expect(tipos).toEqual(new Set(['item', 'condicao', 'ritual', 'ala', 'boato']));
    expect(snapshot.cards.some((c) => c.visibility === 'public')).toBe(true);
    expect(snapshot.cards.some((c) => c.visibility === 'dm_only')).toBe(true);
  });

  it('extraiu o Castelo de Valgris com recursos canônicos, 22 arcanos e árvore válida', () => {
    const { castle, resources } = snapshot;
    expect(castle.name).toBe('Castelo de Valgris');
    expect(castle.silver).toBe(10);
    expect(castle.attention).toBe(0);
    expect(castle.supplyDie).toBe('d6');
    expect(castle.membraneState).toBe('estavel');
    expect(resources.silver).toBe(10);
    expect(resources.balms).toBe(1);

    expect(castle.tarotArcana).toHaveLength(22);

    const nodeById = new Map(castle.nodes.map((n) => [n.id, n]));
    expect(nodeById.get('castelo-coracao')?.status).toBe('active');
    expect(nodeById.get('ala-cozinha-e-despensa')?.status).toBe('active');
    expect(nodeById.get('ala-biblioteca-infinita')?.status).toBe('active');
    expect(nodeById.get('ala-forja')?.status).toBe('unknown');
    expect(nodeById.get('ala-capela-abencoada')?.status).toBe('unknown');
    expect(nodeById.get('ala-muralha-e-portao')?.status).toBe('available');
    // Horta e Galinheiro viraram duas alas; a Horta pede o Poço
    expect(nodeById.has('ala-horta-e-galinheiro')).toBe(false);
    expect(nodeById.get('ala-galinheiro')?.status).toBe('available');
    const horta = nodeById.get('ala-horta');
    expect(horta?.requirements?.[0]).toMatchObject({ kind: 'ala', nodeId: 'ala-poco' });
    expect(horta?.upkeep).toBeTruthy();
    for (const node of castle.nodes) {
      for (const req of node.requirements ?? []) {
        if (req.nodeId) expect(nodeById.has(req.nodeId)).toBe(true);
      }
    }

    // Every parentId must reference an existing node
    for (const node of castle.nodes) {
      for (const pid of node.parentIds) {
        expect(nodeById.has(pid)).toBe(true);
      }
    }

    const exportedCastleMd = exportCastleStateToMarkdown(castle);
    expect(exportedCastleMd).toContain('# Castelo de Valgris');
    expect(exportedCastleMd).toContain('> [!danger]- Melhorias desconhecidas');
  });
});
