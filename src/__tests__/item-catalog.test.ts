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
