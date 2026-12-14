import type { CardData } from '../types/cards';
import { shortHash } from './obsidian/secrets';
import catalog from './item-public.json';

type Revision = {
  versao: string;
  anteriores?: string[];
  texto: Pick<CardData, 'custo' | 'efeito' | 'flavor'> | null;
};

export function reviseItems<
  T extends {
    cards: CardData[];
    sheets: { assignedCardIds: string[]; cardChargesUsed?: Record<string, number> }[];
  },
>(data: T, revisions: Record<string, Revision> = catalog): T {
  let changed = false;
  const cards = data.cards.flatMap((card) => {
    if (card.tipo !== 'item' || card.custom) return card;
    const revision = revisions[card.id];
    if (!revision) return card;
    // Edições da mesa ou do vault têm precedência.
    const { titulo, subtitulo, custo, efeito, flavor, cargas } = card;
    const version = shortHash(JSON.stringify([titulo, subtitulo, custo, efeito, flavor, cargas]));
    if (version !== revision.versao && !revision.anteriores?.includes(version)) return card;
    if (!revision.texto) {
      if (
        card.ownerSheetId ||
        card.cargasUsadas ||
        data.sheets.some(
          (s) => s.assignedCardIds?.includes(card.id) || s.cardChargesUsed?.[card.id]
        )
      )
        return card;
      changed = true;
      return [];
    }
    changed = true;
    return { ...card, ...revision.texto };
  });
  return changed ? { ...data, cards } : data;
}
