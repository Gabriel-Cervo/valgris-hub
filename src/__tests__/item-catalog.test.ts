import { expect, it } from 'vitest';
import { reviseItems } from '../lib/item-catalog';
import type { CardData } from '../types/cards';

const model: CardData = {
  id: 'item-utensilio',
  titulo: 'Utensílio',
  subtitulo: 'Equipamento Operacional',
  tipo: 'item',
  elemento: 'mundano',
  tamanho: 'poker',
  icone: 'book',
  custo: 'Precisa estar **empunhado**',
  efeito: 'Concede **+1 aumento de passo** em 1 perícia escolhida na obtenção (exceto `Luta` e `Pontaria`).',
  flavor: 'lupa, kit de arrombamento, grimório de campo, alaúde',
};

it('retira apenas o modelo original sem vínculo', () => {
  const saved = [
    { ...model, custom: true },
    { ...model, ownerSheetId: 'grupo' },
    { ...model, efeito: 'Texto da mesa' },
  ];
  const data = reviseItems({ cards: [model, ...saved], sheets: [] });
  expect(data.cards).toEqual(saved);
  expect(reviseItems(data)).toBe(data);
  const linked = { cards: [model], sheets: [{ assignedCardIds: [model.id] }] };
  expect(reviseItems(linked)).toBe(linked);
});

it('preserva modelos com cargas gastas na carta ou na ficha', () => {
  const used = { cards: [{ ...model, cargasUsadas: 1 }], sheets: [] };
  expect(reviseItems(used)).toBe(used);
  const sheet = { assignedCardIds: [], cardChargesUsed: { [model.id]: 1 } };
  const data = { cards: [model], sheets: [sheet] };
  expect(reviseItems(data)).toBe(data);
});

it('atualiza a edição anterior do manto uma vez e respeita alterações da mesa', () => {
  const cloak: CardData = {
    ...model,
    id: 'item-manto-da-coruja',
    titulo: 'Manto da Coruja',
    subtitulo: 'Vestimenta · Menino',
    custo: 'Vestido',
    efeito: 'Galhos e penas formam o rosto de uma coruja no capuz.',
    flavor: 'De longe, parece que uma coruja pousou no menino.',
    ownerSheetId: 'pj-menino',
  };
  const edited = { ...cloak, flavor: 'Costurado à mão' };
  const result = reviseItems({ cards: [cloak, edited], sheets: [] });
  expect(result.cards[0]).toMatchObject({ custo: 'Enquanto vestido', ownerSheetId: 'pj-menino' });
  expect(result.cards[1]).toBe(edited);
  expect(reviseItems(result)).toBe(result);
});

it('retira artefatos e a bênção expirada das fichas, inclusive vínculos órfãos', () => {
  const blessing = 'item-bencao-de-odile';
  const artifact = 'item-corneta-de-ecos';
  const runes = 'item-runas-pagas-de-louis';
  const sheet = {
    assignedCardIds: [blessing, artifact, runes],
    cardChargesUsed: { [blessing]: 1, [artifact]: 0, [runes]: 2 },
  };
  const cards = [blessing, artifact, runes].map((id) => ({ ...model, id, ownerSheetId: 'pj' }));
  for (const source of [cards, cards.slice(2)]) {
    const result = reviseItems({ cards: source, sheets: [sheet] });
    expect(result.cards).toEqual([cards[2]]);
    expect(result.sheets).toEqual([{ assignedCardIds: [runes], cardChargesUsed: { [runes]: 2 } }]);
    expect(reviseItems(result)).toBe(result);
  }
});

it('retira novos artefatos do catálogo mesmo com elemento mundano', () => {
  const artifact = { ...model, id: 'item-novo', subtitulo: 'Artefato Paranormal' };
  const custom = { ...artifact, id: 'item-da-mesa', custom: true };
  const result = reviseItems({ cards: [artifact, custom], sheets: [] });
  expect(result.cards).toEqual([custom]);
});

it('substitui a armadura antiga por Real na ficha sem restaurar PA gastos', () => {
  const armor: CardData = {
    ...model,
    id: 'item-armadura-de-pierre',
    titulo: 'Armadura de Pierre',
    subtitulo: 'Armadura · Segredo do Aço',
    custo: 'Vestida · −1 passo em Furtividade',
    cargas: 3,
    efeito: 'Você tem **3 PA**, dois da armadura e um de Segredo do Aço. Marque **1 PA** para reduzir o dano físico em **10**.',
    flavor: 'Sob a capa de viagem, as placas se ajustam à cota.',
    ownerSheetId: 'pj-vivienne-de-lioncourt',
  };
  const sheet = {
    assignedCardIds: [armor.id],
    cardChargesUsed: { [armor.id]: 2 },
    equipmentNotes: 'Armadura de Pierre, capa de viagem.',
  };
  const data = reviseItems({ cards: [armor], sheets: [sheet] });
  expect(data.cards).toHaveLength(1);
  expect(data.cards[0]).toMatchObject({
    titulo: 'Armadura Real',
    subtitulo: 'Armadura',
    cargas: 2,
    ownerSheetId: armor.ownerSheetId,
    efeito: expect.stringContaining('Emoção'),
  });
  expect(data.sheets[0]).toEqual({ ...sheet, equipmentNotes: 'Armadura Real, capa de viagem.' });
  expect(reviseItems(data)).toBe(data);
});

it('atualiza a montaria já atribuída e mantém a distância em hexes', () => {
  const horse: CardData = {
    ...model,
    id: 'item-cavalo-de-pierre',
    titulo: 'Cavalo de Pierre',
    subtitulo: 'Montaria · Pierre',
    custo: 'Viagem e exploração',
    efeito: 'Com um ou dois viajantes, o cavalo cobre **9 a 12 km** em **1 Bloco de Luz** em vez de 2. Em campo aberto, concede vantagem no deslocamento.',
    flavor: 'Na estrada gelada, o cavalo só aceita as rédeas de Pierre.',
    ownerSheetId: 'pj-vivienne-de-lioncourt',
  };
  const sheet = { assignedCardIds: [horse.id], equipmentNotes: horse.titulo };
  const result = reviseItems({ cards: [horse], sheets: [sheet] });
  expect(result.cards[0]).toMatchObject({
    titulo: 'Cavalo de trabalho',
    ownerSheetId: horse.ownerSheetId,
    efeito: expect.stringMatching(/hexes.*\n.*\+1 passo.*Horta.*reformas/),
  });
  expect(result.cards[0].efeito).not.toMatch(/km|bloco de luz/i);
  expect(result.sheets[0]).toEqual({ ...sheet, equipmentNotes: 'Cavalo de trabalho' });
  expect(reviseItems(result)).toBe(result);
});

it('unifica os bálsamos sem duplicar o vínculo nem restaurar o uso', () => {
  const old = 'item-balsamo-de-confrei';
  const current = 'item-balsamo-de-ervas-secas';
  const balm: CardData = { ...model, id: old, ownerSheetId: 'pj-louis', cargas: 'unico' };
  const sheet = {
    id: 'pj-louis',
    assignedCardIds: [old, current],
    cardChargesUsed: { [old]: 1, [current]: 0 },
    abilities: [{
      name: 'Arsenal de Herborista',
      desc: 'Bálsamo de confrei (recupera 2d4 PV; outro alvo precisa ficar parado na rodada)',
    }],
  };
  for (const cards of [[balm], [balm, { ...model, id: current }]]) {
    const result = reviseItems({ cards, sheets: [sheet] });
    expect(result.cards.map((card) => card.id)).toEqual([current]);
    expect(result.sheets[0].assignedCardIds).toEqual([current]);
    expect(result.sheets[0].cardChargesUsed).toEqual({ [current]: 1 });
    expect(result.sheets[0].abilities[0].desc).toContain('Bálsamo de Ervas Secas');
    expect(result.sheets[0].abilities[0].desc).not.toContain('parado');
    expect(reviseItems(result)).toBe(result);
  }
});
