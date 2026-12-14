import { clamp } from '../../../lib/math';
import type { CardData, CharacterSheet, PlayerSheetPatch } from '../../../types';

/**
 * Separa as cartas vinculadas ao PJ em itens e rituais. Os itens do grupo ("Recursos e Relações
 * do Grupo") não entram na ficha: listados no alforge, confundiam os jogadores.
 */
export function getSheetLinkedCards(
  sheet: CharacterSheet,
  allCards: CardData[]
): {
  personalCards: CardData[];
  ritualCards: CardData[];
} {
  const assignedSet = new Set(sheet.assignedCardIds);
  const personalCards: CardData[] = [];
  const ritualCards: CardData[] = [];

  for (const card of allCards) {
    const belongsToSheet = assignedSet.has(card.id) || card.ownerSheetId === sheet.id;
    if (belongsToSheet) {
      if (card.tipo === 'ritual') {
        ritualCards.push(card);
      } else {
        personalCards.push(card);
      }
    }
  }

  // O bônus vale só na ficha de quem veste a armadura. A carta do catálogo é compartilhada.
  const armor = findArmorCard(personalCards);
  if (armor && sheet.abilities?.some((ability) => ability.name.trim() === 'Segredo do Aço')) {
    personalCards[personalCards.indexOf(armor)] = {
      ...armor,
      cargas: getCardMaxCharges(armor) + 1,
      custo: [armor.custo, '+1 PA de Segredo do Aço'].filter(Boolean).join(' · '),
    };
  }
  return { personalCards, ritualCards };
}

/**
 * Calcula quantas cargas totais uma carta possui (0 quando não usa cargas).
 */
export function getCardMaxCharges(card: CardData): number {
  if (card.cargas === 'unico') return 1;
  if (typeof card.cargas === 'number' && card.cargas > 0) return Math.floor(card.cargas);
  return 0;
}

/**
 * Retorna o número de cargas gastas de uma carta no contexto do PJ.
 */
export function getCardChargesUsed(sheet: CharacterSheet, card: CardData): number {
  const max = getCardMaxCharges(card);
  if (max === 0) return 0;
  const fromSheet = sheet.cardChargesUsed[card.id];
  const raw = typeof fromSheet === 'number' ? fromSheet : card.cargasUsadas ?? 0;
  return clamp(raw, 0, max);
}

/** Carta de armadura equipada: item cujo título começa com "Armadura" e que tem cargas (1 carga = 1 PA). */
export function findArmorCard(cards: readonly CardData[]): CardData | null {
  return (
    cards.find((c) => c.tipo === 'item' && /^armadura/i.test(c.titulo.trim()) && getCardMaxCharges(c) > 0) ??
    null
  );
}

/** A barra de PA e as cargas da carta de armadura são a mesma coisa: PA atual = cargas restantes. */
export function syncArmorSheet(sheet: CharacterSheet, armor: CardData | null): CharacterSheet {
  if (!armor) return sheet;
  const max = getCardMaxCharges(armor);
  const current = Math.max(0, max - getCardChargesUsed(sheet, armor));
  if (sheet.pa.max === max && sheet.pa.current === current) return sheet;
  return { ...sheet, pa: { ...sheet.pa, max, current } };
}

/** Espelha no patch o outro lado da armadura: mexer na barra de PA grava as cargas, e vice-versa. */
export function syncArmorPatch(
  sheet: CharacterSheet,
  armor: CardData | null,
  patch: PlayerSheetPatch
): PlayerSheetPatch {
  if (!armor) return patch;
  const max = getCardMaxCharges(armor);
  const chargedUsed = patch.cardChargesUsed?.[armor.id];
  if (typeof chargedUsed === 'number') {
    return {
      ...patch,
      pa: { ...(patch.pa ?? sheet.pa), max, current: Math.max(0, max - Math.min(max, chargedUsed)) },
    };
  }
  if (patch.pa) {
    const current = clamp(patch.pa.current, 0, max);
    return {
      ...patch,
      pa: { ...patch.pa, max, current },
      cardChargesUsed: { ...(patch.cardChargesUsed ?? sheet.cardChargesUsed), [armor.id]: max - current },
    };
  }
  return patch;
}

/**
 * Alterna o pip de índice `pipIndex` (0-based) de cargas gastas.
 * Clicar em um pip vazio marca até ele como gasto; clicar no último pip gasto desmarca-o.
 */
export function toggleCardChargePip(currentUsed: number, pipIndex: number, maxCharges: number): number {
  const target = pipIndex + 1;
  const next = currentUsed === target ? pipIndex : target;
  return clamp(next, 0, maxCharges);
}
