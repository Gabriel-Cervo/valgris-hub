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

const confrey = 'item-balsamo-de-confrei';
const herbs = 'item-balsamo-de-ervas-secas';

export function reviseItems<
  T extends {
    cards: CardData[];
    sheets: {
      id?: string;
      abilities?: { name: string; desc: string }[];
      assignedCardIds: string[];
      cardChargesUsed?: Record<string, number>;
      equipmentNotes?: string;
    }[];
  },
>(data: T, revisions: Record<string, Revision> = catalog): T {
  const removed = new Set(retired);
  let changed = false;
  const oldBalm = data.cards.find((c) => c.id === confrey);
  const hasHerbs = data.cards.some((c) => c.id === herbs);
  const cards = data.cards.flatMap((card) => {
    if (card === oldBalm && !card.custom) {
      changed = true;
      if (hasHerbs) return [];
      // Campanhas antigas podem só ter a carta pessoal.
      return {
        ...card,
        id: herbs,
        titulo: 'Bálsamo de Ervas Secas',
        subtitulo: 'Consumível do Grupo',
        icone: 'flask',
        ...catalog[herbs].texto,
      };
    }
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
    const assigned = sheet.assignedCardIds ?? [];
    const spent = sheet.cardChargesUsed ?? {};
    const owned = !!sheet.id && oldBalm?.ownerSheetId === sheet.id;
    if (
      !oldBalm?.custom &&
      (oldBalm || hasHerbs) &&
      (owned || assigned.includes(confrey) || confrey in spent)
    ) {
      const ids = new Set(assigned.map((id) => (id === confrey ? herbs : id)));
      if (owned) ids.add(herbs);
      const usage = { ...spent };
      const previous = spent[confrey] ?? oldBalm?.cargasUsadas;
      if (previous !== undefined) usage[herbs] = Math.max(previous, spent[herbs] ?? 0);
      delete usage[confrey];
      sheet = { ...sheet, assignedCardIds: [...ids], cardChargesUsed: usage };
      changed = true;
    }
    const arsenal = sheet.abilities?.find((a) => a.name === 'Arsenal de Herborista');
    if (arsenal && /bálsamo de confrei/i.test(arsenal.desc)) {
      const desc = arsenal.desc.replace(
        /Bálsamo de confrei(?: \(recupera 2d4 PV; outro alvo precisa ficar parado na rodada\))?/i,
        'Bálsamo de Ervas Secas (recupera 2d4 PV em você ou em um aliado em alcance curto)'
      );
      const abilities = sheet.abilities?.map((a) => (a === arsenal ? { ...a, desc } : a));
      sheet = { ...sheet, abilities };
      changed = true;
    }
    const ids = sheet.assignedCardIds ?? [];
    const used = sheet.cardChargesUsed ?? {};
    const equipmentNotes = sheet.equipmentNotes
      ?.replace(/Bálsamo de Confrei/gi, 'Bálsamo de Ervas Secas')
      .replace(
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
