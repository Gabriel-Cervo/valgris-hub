import { describe, expect, it } from 'vitest';
import { mergeImportedNotesIntoCampaign, parseObsidianInput } from '../features/dm/dm-utils';
import {
  applyReputation,
  parseNpcMarkdown,
  parseReputationRows,
  parseTimelineMarkdown,
  sortTimeline,
} from '../lib/obsidian-parser';
import { createInitialCampaignState } from '../lib/seed-campaign';

const NPC = `---
tipo: npc
local: "[[Castelo de Valgris]]"
papel: carvoeiro
status: vivo
relações:
  - "[[Mestre Henri]]: viu o fantasma no portão"
  - "[[Louis]] — desconfia dele"
---

# Gautier

> [!quote] Descrição
> Homem atarracado.

**Maneirismo / voz:** Fala curto.

## Papel na campanha

- **O que quer:** Sal e [[Wissembach|notícias]].
- **O que faz sob pressão:** Foge.
- Vende carvão.

## O que sabe e o que esconde

| Assunto | O que diz | O que esconde |
|---|---|---|
| Estrada | Conhece as trilhas. | Um atalho. |

## Falas

- ""
- "Deixa engolido."

> [!danger]- Contexto do mestre
> Viu Henri.

## Estado persistente

- [[2026-11-28 - O Castelo Sem Nome]]: vivo.
`;

const NPC_PATH = '04 - Mundo/Pessoas/Gautier, o Carvoeiro.md';

const GROUP = `---
tipo: grupo
---

## Reputação e vínculos

| Lugar ou pessoa | Relação atual | Observação |
|---|---|---|
| [[Gautier, o Carvoeiro]] | Contato local | Fizeram escambo |
| [[Vivienne de Lioncourt\\|Pierre]] | Aliado | — |
`;

const SESSION = `---
tipo: sessão
caso: A Noite de Yule
sessão: 3
data: 2026-12-13
status: concluída
---

# 2026-12-13 - A Noite de Yule

## 3. Pós-Sessão

### Resumo canônico *(3–5 linhas)*

O grupo celebrou o **solstício**.

### Mudanças no mundo, na Base e nos NPCs

- **[[Castelo de Valgris]] / Base:** horta plantada.
- **NPCs e relações:**

> [!note]- Ganchos possíveis
> - Não aconteceu.
`;

describe('NPCs do vault', () => {
  it('lê os campos do template, com o nome do arquivo como nome', () => {
    const npc = parseNpcMarkdown(NPC, NPC_PATH)!;
    expect(npc).toMatchObject({
      id: 'npc-gautier-o-carvoeiro',
      name: 'Gautier, o Carvoeiro',
      location: 'Castelo de Valgris',
      description: 'Homem atarracado.',
      voice: 'Fala curto.',
      wants: 'Sal e notícias.',
      underPressure: 'Foge.',
      notes: ['Vende carvão.'],
      knows: [{ subject: 'Estrada', says: 'Conhece as trilhas.', hides: 'Um atalho.' }],
      quotes: ['"Deixa engolido."'],
      secret: 'Viu Henri.',
      history: ['2026-11-28 - O Castelo Sem Nome: vivo.'],
    });
    expect(npc.relations).toEqual([
      { target: 'Mestre Henri', note: 'viu o fantasma no portão' },
      { target: 'Louis', note: 'desconfia dele' },
    ]);
  });

  it('usa a tabela de reputação como atitude, e `atitude` da nota vence', () => {
    const rows = parseReputationRows(GROUP);
    expect(rows.map((r) => r.name)).toEqual(['Gautier, o Carvoeiro', 'Vivienne de Lioncourt']);

    const npc = parseNpcMarkdown(NPC, NPC_PATH)!;
    expect(applyReputation([npc], rows)[0]).toMatchObject({
      attitude: 'Contato local',
      attitudeNote: 'Fizeram escambo',
    });
    expect(applyReputation([{ ...npc, attitude: 'Hostil' }], rows)[0].attitude).toBe('Hostil');
  });

  it('ignora notas que não são NPC', () => {
    expect(parseNpcMarkdown(GROUP)).toBeNull();
  });
});

describe('linha do tempo', () => {
  it('lê resumo e mudanças da sessão, sem ganchos nem rótulos vazios', () => {
    expect(parseTimelineMarkdown(SESSION, '03 - Sessões/2026-12-13 - A Noite de Yule.md')).toMatchObject({
      kind: 'sessao',
      title: 'A Noite de Yule',
      date: '2026-12-13',
      session: 3,
      summary: 'O grupo celebrou o **solstício**.',
      changes: ['**Castelo de Valgris / Base:** horta plantada.'],
    });
  });

  it('aceita eventos avulsos e ordena por data, sem data no fim', () => {
    const event = parseTimelineMarkdown(
      '---\ntipo: evento\ndata: 2026-12-11\nquando: Inverno de 1243\n---\n\n# Jacques fica\n\nFicou no castelo.\n',
      'Eventos/Jacques fica.md'
    )!;
    expect(event).toMatchObject({ kind: 'evento', when: 'Inverno de 1243', summary: 'Ficou no castelo.' });
    const session = parseTimelineMarkdown(SESSION, 'a/2026-12-13 - A Noite de Yule.md')!;
    const undated = { ...event, id: 'x', date: undefined };
    expect(sortTimeline([undated, session, event]).map((e) => e.id)).toEqual([event.id, session.id, 'x']);
  });
});

describe('importação pela tela', () => {
  it('soma NPC, sessão e reputação em `dm`, sem duplicar ao reimportar', () => {
    const base = createInitialCampaignState();
    const empty = { ...base, dm: { ...base.dm!, npcs: [], timeline: [] } };
    const notes = [
      parseObsidianInput(GROUP, 'Recursos.md'),
      parseObsidianInput(NPC, 'Gautier, o Carvoeiro.md'),
      parseObsidianInput(SESSION, '2026-12-13 - A Noite de Yule.md'),
    ];
    expect(notes.map((n) => n.kind)).toEqual(['reputation', 'npc', 'timeline']);

    const first = mergeImportedNotesIntoCampaign(empty, notes);
    expect(first.summary).toMatchObject({ npcsAdded: 1, timelineAdded: 1, attitudesUpdated: 1 });
    const again = mergeImportedNotesIntoCampaign(first.nextState, [notes[1]]);
    expect(again.nextState.dm!.npcs).toHaveLength(1);
    expect(again.nextState.dm!.npcs![0].attitude).toBe('Contato local');
  });
});
