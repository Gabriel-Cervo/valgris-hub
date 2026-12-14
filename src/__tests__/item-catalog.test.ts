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
