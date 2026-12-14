import type { CardData } from '../types/cards';
import { shortHash } from './obsidian/secrets';
import catalog from './item-public.json';

type Revision = {
  versao: string;
  anteriores?: string[];
  texto: (Pick<CardData, 'custo' | 'efeito' | 'flavor'> &
    Partial<Pick<CardData, 'titulo' | 'subtitulo' | 'cargas'>>) | null;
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
    sheets: {
      assignedCardIds: string[];
      cardChargesUsed?: Record<string, number>;
      equipmentNotes?: string;
    }[];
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
    const equipmentNotes = sheet.equipmentNotes
      ?.replace(
        'Armadura (`2 PA` + `1 PA` de *Segredo do Aço* = `3 PA`, –1 passo em Furtividade)',
        'Armadura Real (`2 PA` + `1 PA` de *Segredo do Aço* = `3 PA`)'
      )
      .replace('Arco (`RA + 1`), parceiro Espectro', 'Arco Curto (`RA + 1`), parceiro Espectro')
      .replaceAll('Armadura de Pierre', 'Armadura Real')
      .replaceAll('Armadura Simples Francesa', 'Armadura Simples')
      .replaceAll('Arco de Céline', 'Arco Curto')
      .replaceAll('Lança de Mercenário', 'Lança')
      .replaceAll('Cavalo de Pierre', 'Cavalo de trabalho')
      .replace('de *Segredo do Aço* = `3 PA`), Cavalo.', 'de *Segredo do Aço* = `3 PA`), Cavalo de trabalho.');
    if (equipmentNotes !== sheet.equipmentNotes) {
      changed = true;
      sheet = { ...sheet, equipmentNotes };
    }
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
