import type { CardData } from '../types/cards';
import { shortHash } from './obsidian/secrets';
import catalog from './item-public.json';

type Revision = {
  versao: string;
  anteriores?: string[];
  texto: Pick<CardData, 'custo' | 'efeito' | 'flavor'> | null;
};

// Inclui os modelos antigos mesmo quando a mesa mudou o subtítulo.
const retired = new Set([
  'item-bencao-de-odile',
  'item-astrolabio-de-membrana',
  'item-lente-de-aura',
  'item-bussola-de-elemento',
  'item-sino-turibulo-de-pulsos',
  'item-corneta-de-ecos',
  'item-correntes-runicas-de-elemento',
]);

export function reviseItems<
  T extends {
    cards: CardData[];
    sheets: { assignedCardIds: string[]; cardChargesUsed?: Record<string, number> }[];
  },
>(data: T, revisions: Record<string, Revision> = catalog): T {
  const removed = new Set(retired);
  let changed = false;
  const cards = data.cards.flatMap((card) => {
    if (card.tipo !== 'item' || card.custom) return card;
    if (retired.has(card.id) || card.subtitulo === 'Artefato Paranormal') {
      removed.add(card.id);
      changed = true;
      return [];
    }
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
  const sheets = data.sheets.map((sheet) => {
    const ids = sheet.assignedCardIds ?? [];
    const used = sheet.cardChargesUsed ?? {};
    if (!ids.some((id) => removed.has(id)) && !Object.keys(used).some((id) => removed.has(id)))
      return sheet;
    changed = true;
    const cardChargesUsed = { ...used };
    for (const id of removed) delete cardChargesUsed[id];
    return {
      ...sheet,
      assignedCardIds: ids.filter((id) => !removed.has(id)),
      cardChargesUsed,
    };
  });
  return changed ? { ...data, cards, sheets } : data;
}
