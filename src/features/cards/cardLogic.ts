import { clamp } from '../../lib/math';
import type {
  ArcanaEntry,
  CampaignState,
  CardData,
  CharacterSheet,
  ElementType,
  UserRole,
} from '../../types';
import { SKILL_LABELS } from '../../lib/obsidian-parser';

export const GROUP_OWNER_ID = 'grupo';

export type GalleryFilterTab =
  | 'mine'
  | 'group'
  | 'items'
  | 'conditions'
  | 'rituals'
  | 'rumors_wings';

export type VisibilityFilter = 'all' | 'public' | 'dm_only';

export interface GalleryFilterOptions {
  tab: GalleryFilterTab;
  element: 'all' | ElementType;
  search: string;
  targetSheetId: string | null;
  sheets: CharacterSheet[];
  visibilityFilter?: VisibilityFilter;
}

export interface CharacterTentData {
  id: string;
  nome: string;
  apelido?: string;
  jogador?: string;
  perfil: string;
  vocacao: string;
  nivel: number;
  pv: number;
  pd: number;
  pa: number;
  atributos: {
    fisico: string;
    mente: string;
    emocao: string;
  };
  periciasDestaque: string;
  ataquePrincipal: string;
  habilidadesChave: string[];
}

export interface BaseBoardData {
  nome: string;
  pratasAtuais: number;
  atencaoAtual: number;
  dadoSuprimentoAtual: string;
  alasAtivas: string[];
  arcanos: ArcanaEntry[];
}

/**
 * Checks whether a card belongs to the shared party inventory ("Grupo").
 */
export function isGroupCard(card: CardData): boolean {
  if (card.ownerSheetId === GROUP_OWNER_ID) return true;
  if (!card.ownerSheetId && /recursos e rela[cç][oõ]es do grupo/i.test(card.origem ?? '')) {
    return true;
  }
  return false;
}

/**
 * Checks whether a card is assigned to a specific PJ sheet.
 */
export function isCardOwnedBySheet(
  card: CardData,
  sheet: CharacterSheet | null | undefined
): boolean {
  if (!sheet) return false;
  return card.ownerSheetId === sheet.id || sheet.assignedCardIds.includes(card.id);
}

/**
 * Human-readable display label for a PJ sheet.
 */
export function formatSheetLabel(sheet: CharacterSheet): string {
  return sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name;
}

/**
 * Short display label for a card's owner ("Grupo", PJ name, or "Catálogo Geral").
 */
export function getCardOwnerLabel(card: CardData, sheets: CharacterSheet[]): string {
  if (isGroupCard(card)) return 'Grupo';
  if (card.ownerSheetId) {
    const owner = sheets.find((s) => s.id === card.ownerSheetId);
    if (owner) return owner.alias ? `${owner.alias} (${owner.name.split(' ')[0]})` : owner.name;
  }
  const linked = sheets.find((s) => s.assignedCardIds.includes(card.id));
  if (linked) {
    return linked.alias ? `${linked.alias} (${linked.name.split(' ')[0]})` : linked.name;
  }
  return 'Catálogo Geral';
}

/**
 * Total interactive charges on a card (1 for 'unico', N for numeric, 0 otherwise).
 */
export function getTotalCharges(card: CardData): number {
  if (card.cargas === 'unico') return 1;
  if (typeof card.cargas === 'number' && card.cargas > 0) return Math.min(card.cargas, 10);
  return 0;
}

/**
 * Resolves the current number of used charges for a card by reconciling
 * the owner sheet's `cardChargesUsed` (live player/sheet state) with `card.cargasUsadas`.
 */
export function getCardChargesUsed(
  card: CardData,
  sheets: CharacterSheet[],
  activeSheetId?: string | null
): number {
  const total = getTotalCharges(card);
  if (total <= 0) return 0;

  let raw = card.cargasUsadas ?? 0;

  const ownerSheet = card.ownerSheetId
    ? sheets.find((s) => s.id === card.ownerSheetId)
    : sheets.find((s) => s.assignedCardIds.includes(card.id));

  if (ownerSheet && typeof ownerSheet.cardChargesUsed?.[card.id] === 'number') {
    raw = ownerSheet.cardChargesUsed[card.id];
  } else if (isGroupCard(card)) {
    const activeSheet = activeSheetId
      ? sheets.find((s) => s.id === activeSheetId)
      : undefined;
    if (activeSheet && typeof activeSheet.cardChargesUsed?.[card.id] === 'number') {
      raw = activeSheet.cardChargesUsed[card.id];
    } else {
      for (const s of sheets) {
        if (typeof s.cardChargesUsed?.[card.id] === 'number') {
          raw = s.cardChargesUsed[card.id];
          break;
        }
      }
    }
  }

  return clamp(Math.trunc(raw), 0, total);
}

/**
 * Determines whether the current user can interactively toggle charges on this card.
 */
export function canToggleCardCharges(
  card: CardData,
  effectiveRole: UserRole,
  playerSheetId: string | null,
  sheets: CharacterSheet[]
): boolean {
  if (getTotalCharges(card) <= 0) return false;
  if (effectiveRole === 'dm') return true;
  if (!playerSheetId) return false;
  const boundSheet = sheets.find((s) => s.id === playerSheetId);
  if (!boundSheet) return false;
  return isCardOwnedBySheet(card, boundSheet) || isGroupCard(card);
}

/**
 * Computes the next used charge count when clicking pip index `clickedIndex` (0-based).
 */
export function computeNextChargesUsed(
  currentUsed: number,
  clickedIndex: number,
  total: number
): number {
  if (total <= 0) return 0;
  if (total === 1) {
    return currentUsed > 0 ? 0 : 1;
  }
  const target = clickedIndex + 1;
  // Clicking the last filled pip decrements by 1; clicking any other pip fills up to that pip.
  if (target === currentUsed) {
    return Math.max(0, currentUsed - 1);
  }
  return clamp(target, 0, total);
}

/**
 * Upserts a card into CampaignState and synchronizes `sheets[].assignedCardIds`
 * so changes in ownership immediately reflect in the Fichas tab.
 */
export function applyCardAssignmentToCampaign(
  state: CampaignState,
  savedCard: CardData
): CampaignState {
  const normalizedOwner = savedCard.ownerSheetId || null;
  const cardToStore: CardData = {
    ...savedCard,
    ownerSheetId: normalizedOwner,
  };

  const exists = state.cards.some((c) => c.id === cardToStore.id);
  const nextCards = exists
    ? state.cards.map((c) => (c.id === cardToStore.id ? cardToStore : c))
    : [cardToStore, ...state.cards];

  const isOwnedByPj = Boolean(
    normalizedOwner &&
      normalizedOwner !== GROUP_OWNER_ID &&
      state.sheets.some((s) => s.id === normalizedOwner)
  );

  const nextSheets = state.sheets.map((sheet) => {
    const hasCard = sheet.assignedCardIds.includes(cardToStore.id);
    if (isOwnedByPj && sheet.id === normalizedOwner) {
      return hasCard
        ? sheet
        : { ...sheet, assignedCardIds: [...sheet.assignedCardIds, cardToStore.id] };
    }
    if (hasCard) {
      return {
        ...sheet,
        assignedCardIds: sheet.assignedCardIds.filter((id) => id !== cardToStore.id),
      };
    }
    return sheet;
  });

  return {
    ...state,
    cards: nextCards,
    sheets: nextSheets,
  };
}

/**
 * Removes a card from CampaignState and cleans up references on all PJ sheets.
 */
export function deleteCardFromCampaign(
  state: CampaignState,
  cardId: string
): CampaignState {
  return {
    ...state,
    cards: state.cards.filter((c) => c.id !== cardId),
    sheets: state.sheets.map((sheet) => {
      const nextAssigned = sheet.assignedCardIds.filter((id) => id !== cardId);
      const nextCharges = { ...sheet.cardChargesUsed };
      delete nextCharges[cardId];
      return {
        ...sheet,
        assignedCardIds: nextAssigned,
        cardChargesUsed: nextCharges,
      };
    }),
  };
}

/**
 * Updates charge usage from the DM perspective, synchronizing both `state.cards`
 * and `state.sheets[].cardChargesUsed`.
 */
export function applyDmCardChargeChange(
  state: CampaignState,
  cardId: string,
  nextUsed: number
): CampaignState {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) return state;
  const total = getTotalCharges(card);
  const clamped = clamp(Math.trunc(nextUsed), 0, total);

  const nextCards = state.cards.map((c) =>
    c.id === cardId ? { ...c, cargasUsadas: clamped } : c
  );

  const groupCard = isGroupCard(card);
  const nextSheets = state.sheets.map((sheet) => {
    if (isCardOwnedBySheet(card, sheet)) {
      return {
        ...sheet,
        cardChargesUsed: {
          ...sheet.cardChargesUsed,
          [cardId]: clamped,
        },
      };
    }
    if (groupCard && cardId in (sheet.cardChargesUsed ?? {})) {
      const copy = { ...sheet.cardChargesUsed };
      delete copy[cardId];
      return { ...sheet, cardChargesUsed: copy };
    }
    return sheet;
  });

  return {
    ...state,
    cards: nextCards,
    sheets: nextSheets,
  };
}

/**
 * Filters cards for the Player / Table Gallery view.
 */
export function filterGalleryCards(
  cards: CardData[],
  options: GalleryFilterOptions
): CardData[] {
  const { tab, element, search, targetSheetId, sheets, visibilityFilter = 'all' } = options;
  const targetSheet = targetSheetId
    ? sheets.find((s) => s.id === targetSheetId) ?? null
    : null;
  const query = search.trim().toLowerCase();

  return cards.filter((card) => {
    if (visibilityFilter === 'public' && (card.visibility === 'dm_only' || card.hidden)) {
      return false;
    }
    if (visibilityFilter === 'dm_only' && card.visibility !== 'dm_only' && !card.hidden) {
      return false;
    }

    switch (tab) {
      case 'mine':
        if (!targetSheet || !isCardOwnedBySheet(card, targetSheet)) return false;
        break;
      case 'group':
        if (!isGroupCard(card)) return false;
        break;
      case 'items':
        if (card.tipo !== 'item') return false;
        break;
      case 'conditions':
        if (card.tipo !== 'condicao') return false;
        break;
      case 'rituals':
        if (card.tipo !== 'ritual') return false;
        break;
      case 'rumors_wings':
        if (card.tipo !== 'boato' && card.tipo !== 'ala') return false;
        break;
    }

    if (element !== 'all' && card.elemento !== element) return false;

    if (query) {
      const hay = [
        card.titulo,
        card.subtitulo,
        card.efeito,
        card.beneficio,
        card.preparo,
        card.flavor,
        card.origem,
        card.codigo,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Converts a live CharacterSheet into CharacterTentData for the A4 Tent Cards sheet.
 */
export function buildCharacterTentDataFromSheet(sheet: CharacterSheet): CharacterTentData {
  const nonDefaultSkills = Object.entries(sheet.skills)
    .filter(([, die]) => die !== 'd4')
    .map(([id, die]) => `${SKILL_LABELS[id as keyof typeof SKILL_LABELS] ?? id} ${die}`);

  const primaryAttack = sheet.attacks[0]
    ? `${sheet.attacks[0].name} (${sheet.attacks[0].damageFormula})`
    : sheet.equipmentNotes;

  return {
    id: sheet.id,
    nome: sheet.name,
    apelido: sheet.alias,
    jogador: sheet.playerName,
    perfil: sheet.profile,
    vocacao: sheet.vocation,
    nivel: sheet.level,
    pv: sheet.pv.max,
    pd: sheet.pd.max,
    pa: sheet.pa.max,
    atributos: {
      fisico: sheet.attributes.fisico,
      mente: sheet.attributes.mente,
      emocao: sheet.attributes.emocao,
    },
    periciasDestaque: nonDefaultSkills.slice(0, 6).join(' · '),
    ataquePrincipal: primaryAttack,
    habilidadesChave: sheet.abilities.map((a) => a.name).slice(0, 4),
  };
}

/**
 * Converts live CampaignState castle & resources into BaseBoardData for the A4 Castle Board sheet.
 */
export function buildBaseBoardDataFromState(state: CampaignState): BaseBoardData {
  const activeWingNames = state.castle.nodes
    .filter((n) => n.status === 'active' && n.branch !== 'nucleo')
    .map((n) => n.title);

  return {
    nome: state.castle.name || 'Castelo de Valgris',
    pratasAtuais: state.resources.silver ?? state.castle.silver ?? 0,
    atencaoAtual: state.castle.attention ?? 0,
    dadoSuprimentoAtual: state.castle.supplyDie ?? 'd6',
    alasAtivas: activeWingNames.length > 0 ? activeWingNames : ['Núcleo de Valgris'],
    arcanos: state.castle.tarotArcana ?? [],
  };
}
