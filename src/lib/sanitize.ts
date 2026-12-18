import { markPurchasableDone } from './castle-requirements';
import type {
  CampaignState,
  CardData,
  CastleNode,
  CastleState,
  CharacterSheet,
  DieStep,
  HexMapData,
  HexTile,
  PlayerSheetPatch,
  QuickCardInput,
  PlayerWhisper,
  RelationEntry,
  RollResult,
} from '../types';

import { isSessionRsvp } from './next-session';

export const LOCKED_CASTLE_TITLE = 'Necessário desbloquear';
export const LOCKED_CASTLE_ICON = 'lock';
export const UNKNOWN_CASTLE_TITLE = 'Melhoria desconhecida';
export const UNKNOWN_CASTLE_ICON = 'unknown';
export const DEFAULT_RUMOR_TITLE = 'Local Desconhecido';
export const DEFAULT_RUMOR_DESCRIPTION = 'Rumores apontam que há algo nesta região.';
export const MAX_ROLL_HISTORY = 100;

const VALID_DIE_STEPS = new Set<DieStep>(['d4', 'd6', 'd8', 'd10', 'd12', 'd20']);
const VALID_SHEET_STATUSES = new Set<CharacterSheet['status']>([
  'ativo',
  'ferido',
  'moribundo',
  'inativo',
]);

/**
 * Indica se uma carta é exclusiva do DM ou está oculta dos jogadores.
 */
export function isCardHiddenForPlayer(card: CardData): boolean {
  return card.visibility === 'dm_only' || card.hidden === true;
}

/**
 * Remove qualquer carta marcada como `visibility === 'dm_only'` ou `hidden === true`.
 */
export function sanitizeCardsForPlayer(cards: CardData[]): CardData[] {
  return cards
    .filter((card) => !isCardHiddenForPlayer(card))
    .map((card) => ({ ...card }));
}

/**
 * Remove `dmNotes` e `secretNotes` de uma ficha de PJ e filtra referências
 * a cartas ocultas/só-DM em `assignedCardIds` e `cardChargesUsed`.
 */
export function sanitizeSheetForPlayer(
  sheet: CharacterSheet,
  hiddenCardIds?: ReadonlySet<string>
): CharacterSheet {
  const {
    dmNotes: _dmNotes,
    secretNotes: _secretNotes,
    whispers: _whispers,
    ...publicFields
  } = sheet as CharacterSheet & { whispers?: unknown };

  const assignedCardIds = hiddenCardIds?.size
    ? sheet.assignedCardIds.filter((cardId) => !hiddenCardIds.has(cardId))
    : [...sheet.assignedCardIds];

  const cardChargesUsed: Record<string, number> = {};
  for (const [cardId, charges] of Object.entries(sheet.cardChargesUsed ?? {})) {
    if (!hiddenCardIds?.has(cardId)) {
      cardChargesUsed[cardId] = charges;
    }
  }

  return {
    ...publicFields,
    pv: { ...sheet.pv },
    pd: { ...sheet.pd },
    pa: { ...sheet.pa },
    attributes: { ...sheet.attributes },
    skills: { ...sheet.skills },
    aptitudes: sheet.aptitudes.map((a) => ({ ...a })),
    crafts: sheet.crafts.map((c) => ({ ...c })),
    attacks: sheet.attacks.map((a) => ({
      ...a,
      ...(a.extraDice ? { extraDice: [...a.extraDice] } : {}),
    })),
    abilities: sheet.abilities.map((a) => ({ ...a })),
    conditions: sheet.conditions.map((c) => ({ ...c })),
    lesions: sheet.lesions.map((l) => ({ ...l })),
    traumas: sheet.traumas.map((t) => ({ ...t })),
    relations: sheet.relations.map((r) => ({ ...r })),
    clocks: sheet.clocks.map((c) => ({ ...c })),
    assignedCardIds,
    cardChargesUsed,
  };
}

/**
 * Sanitiza um nó da árvore do Castelo de Valgris:
 * - `locked`: oculta título, subtítulo, custos, descrição, benefícios, preparo, residente,
 *   elemento e `secretNotes`, exibindo apenas "Necessário desbloquear".
 * - `unknown`: mesma ocultação, com o rótulo "Melhoria desconhecida" (revelada após falar com NPCs).
 * - `available` / `building` / `active`: mantém dados públicos e remove `secretNotes`.
 * Espelha `public.sanitize_castle_node` em `supabase/schema.sql`.
 */
export function sanitizeCastleNodeForPlayer(node: CastleNode): CastleNode {
  if (node.status === 'locked' || node.status === 'unknown') {
    const isUnknown = node.status === 'unknown';
    const lockedNode: CastleNode = {
      id: node.id,
      title: isUnknown ? UNKNOWN_CASTLE_TITLE : LOCKED_CASTLE_TITLE,
      branch: node.branch,
      icon: isUnknown ? UNKNOWN_CASTLE_ICON : LOCKED_CASTLE_ICON,
      status: node.status,
      parentIds: [...node.parentIds],
      position: {
        x: node.position.x,
        y: node.position.y,
      },
      costText: '',
      description: '',
      benefit: '',
      prepAdvantage: '',
    };

    if (node.level !== undefined) {
      lockedNode.level = node.level;
    }

    return lockedNode;
  }

  const { secretNotes: _secretNotes, ...publicNode } = node;
  return {
    ...publicNode,
    parentIds: [...node.parentIds],
    position: {
      x: node.position.x,
      y: node.position.y,
    },
  };
}

/**
 * Sanitiza todo o estado do Castelo de Valgris para jogadores.
 */
export function sanitizeCastleForPlayer(castle: CastleState): CastleState {
  const { goalNodeId, ...castleRest } = castle;
  const sanitizedNodes = castle.nodes.map(sanitizeCastleNodeForPlayer);
  const goalNode = goalNodeId
    ? castle.nodes.find((n) => n.id === goalNodeId)
    : null;
  const visibleGoalId =
    goalNode && goalNode.status !== 'locked' && goalNode.status !== 'unknown'
      ? goalNode.id
      : null;
  return {
    ...castleRest,
    ...(visibleGoalId ? { goalNodeId: visibleGoalId } : {}),
    nodes: sanitizedNodes,
    residents: castle.residents.map((r) => ({ ...r })),
    tarotArcana: castle.tarotArcana.map((a) => ({ ...a })),
    tarotLog: castle.tarotLog.map((t) => ({ ...t })),
    clocks: castle.clocks.map((c) => ({ ...c })),
  };
}

/**
 * Remove qualquer informação secreta de hexágonos conforme os 4 estados de Fog of War
 * (`hidden`, `rumored`, `terrain`, `populated`), preservando 100% da regra do `hexcrawl-3d`
 * e sempre removendo `secretNotes`.
 */
export function sanitizeHexForPlayer(hex: HexTile): HexTile {
  if (hex.visibility === 'hidden') {
    return {
      q: hex.q,
      r: hex.r,
      elevationMeters: 0,
      heightLevel: 1,
      baseTile: 'grass',
      baseRotation: 0,
      terrainFeature: null,
      terrainRotation: 0,
      poiModel: null,
      poiRotation: 0,
      visibility: 'hidden',
      title: '',
      description: '',
    };
  }

  if (hex.visibility === 'rumored') {
    return {
      q: hex.q,
      r: hex.r,
      elevationMeters: hex.elevationMeters,
      heightLevel: hex.heightLevel,
      baseTile: hex.baseTile,
      baseRotation: hex.baseRotation,
      terrainFeature: hex.terrainFeature,
      terrainRotation: hex.terrainRotation,
      poiModel: null,
      poiRotation: 0,
      visibility: 'rumored',
      title: hex.rumorTitle || DEFAULT_RUMOR_TITLE,
      description: hex.rumorDescription || DEFAULT_RUMOR_DESCRIPTION,
      rumorTitle: hex.rumorTitle ?? '',
      rumorDescription: hex.rumorDescription ?? '',
    };
  }

  if (hex.visibility === 'terrain') {
    return {
      q: hex.q,
      r: hex.r,
      elevationMeters: hex.elevationMeters,
      heightLevel: hex.heightLevel,
      baseTile: hex.baseTile,
      baseRotation: hex.baseRotation,
      terrainFeature: hex.terrainFeature,
      terrainRotation: hex.terrainRotation,
      poiModel: null,
      poiRotation: 0,
      visibility: 'terrain',
      title: '',
      description: '',
    };
  }

  // 'populated': tudo público visível, exceto `secretNotes`
  const { secretNotes: _secretNotes, ...publicHex } = hex;
  return { ...publicHex };
}

/**
 * Sanitiza o mapa Hexcrawl 3D completo para jogadores.
 */
export function sanitizeHexMapForPlayer(map: HexMapData): HexMapData {
  const hiddenKeys = new Set(
    map.hexes.filter((h) => h.visibility === 'hidden').map((h) => `${h.q},${h.r}`)
  );
  const visibleTrail = map.trail
    ?.filter((pt) => !hiddenKeys.has(`${pt.q},${pt.r}`))
    .map((pt) => ({ q: pt.q, r: pt.r }));
  return {
    ...map,
    partyHex: { ...map.partyHex },
    ...(visibleTrail && visibleTrail.length > 0 ? { trail: visibleTrail } : {}),
    ...(map.regionMeta ? { regionMeta: { ...map.regionMeta } } : {}),
    hexes: map.hexes.map(sanitizeHexForPlayer),
  };
}

/**
 * Alias de compatibilidade com `hexcrawl-3d`.
 */
export const sanitizeMapForPlayers = sanitizeHexMapForPlayer;

/**
 * Remove rolagens secretas do DM (`secret === true`) do histórico público.
 */
export function sanitizeRollHistoryForPlayer(rolls: RollResult[]): RollResult[] {
  return rolls
    .filter((roll) => roll.secret !== true)
    .map((roll) => ({
      ...roll,
      dice: roll.dice.map((d) => ({ ...d })),
    }));
}

/**
 * Garante que uma rolagem enviada por jogador nunca carregue `secret: true`.
 */
export function sanitizePublicRollEntry(entry: RollResult): RollResult {
  return {
    ...entry,
    dice: entry.dice.map((d) => ({ ...d })),
    secret: false,
  };
}

/**
 * Remove `blindRollResult` de um sussurro antes de expor ao jogador destinatário.
 * Garante que nenhum jogador jamais veja o resultado numérico de uma rolagem cega.
 */
export function sanitizeWhisperForPlayer(whisper: PlayerWhisper): PlayerWhisper {
  const { blindRollResult: _blindRollResult, ...publicWhisper } = whisper;
  return { ...publicWhisper };
}

/**
 * Isola estritamente os sussurros pendentes destinados a um único jogador (`sheetId`),
 * removendo sussurros de outros personagens, sussurros já dispensados e qualquer `blindRollResult`.
 */
export function filterWhispersForPlayer(
  whispers: readonly PlayerWhisper[],
  sheetId: string | null | undefined
): PlayerWhisper[] {
  if (!sheetId) return [];
  return whispers
    .filter((w) => w.targetSheetId === sheetId && w.dismissed !== true)
    .map(sanitizeWhisperForPlayer);
}

/**
 * Sanitiza todo o estado da campanha (`CampaignState`) para exposição aos jogadores.
 * Espelha 100% da função SQL `public.sanitize_campaign_data(raw_data jsonb)` em `supabase/schema.sql`.
 */
export function sanitizeCampaignForPlayer(raw: CampaignState): CampaignState {
  const hiddenCardIds = new Set<string>();
  for (const card of raw.cards) {
    if (isCardHiddenForPlayer(card)) {
      hiddenCardIds.add(card.id);
    }
  }

  return {
    version: raw.version,
    meta: { ...raw.meta },
    resources: { ...raw.resources },
    sheets: raw.sheets.map((sheet) => sanitizeSheetForPlayer(sheet, hiddenCardIds)),
    cards: sanitizeCardsForPlayer(raw.cards),
    castle: sanitizeCastleForPlayer(raw.castle),
    hexcrawl: sanitizeHexMapForPlayer(raw.hexcrawl),
    // Inclui o suprimento da viagem, encontros pendentes e o diário do Mestre.
    dm: null,
    rollHistory: sanitizeRollHistoryForPlayer(raw.rollHistory),
  };
}

/**
 * Filtra um patch vindo de um jogador mantendo estritamente a allow-list de `PlayerSheetPatch`.
 * Espelha a allow-list da RPC `update_player_sheet_state` no PostgreSQL.
 */
/** Tamanho máximo de uma imagem embutida (~300 kB em base64), igual ao limite da RPC. */
export const MAX_IMAGE_URL_LENGTH = 400_000;

/** Aceita só imagem embutida (`data:image/…`) ou link `https://`, dentro do limite de tamanho. */
export function isAllowedImageUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_IMAGE_URL_LENGTH &&
    (/^data:image\/(png|jpeg|webp|gif);base64,/.test(value) || /^https:\/\//.test(value))
  );
}

/**
 * Aplica a prata do cofre do castelo (`partySilver` de um patch de jogador) ao estado da campanha,
 * mantendo `castle.silver` e `resources.silver` iguais, como faz a RPC `update_player_sheet_state`.
 */
export const MAX_ADD_CARDS = 10;
export const MAX_NEW_CARDS = 5;
export const MAX_PLAYER_CUSTOM_CARDS = 40;
const QUICK_CARD_ID_RE = /^[a-z0-9-]{6,60}$/;

export function sanitizeQuickCards(raw: unknown[]): QuickCardInput[] {
  const out: QuickCardInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const id = typeof r.id === 'string' ? r.id : '';
    const titulo = typeof r.titulo === 'string' ? r.titulo.trim().slice(0, 60) : '';
    const efeito = typeof r.efeito === 'string' ? r.efeito.trim().slice(0, 600) : '';
    if (!QUICK_CARD_ID_RE.test(id) || !titulo) continue;
    const card: QuickCardInput = { id, titulo, efeito };
    if (r.cargas === 'unico') card.cargas = 'unico';
    else if (typeof r.cargas === 'number' && Number.isFinite(r.cargas) && r.cargas >= 1 && r.cargas <= 10) {
      card.cargas = Math.floor(r.cargas);
    }
    out.push(card);
    if (out.length >= MAX_NEW_CARDS) break;
  }
  return out;
}

/**
 * Cartas de item do jogador: cria as cartas rápidas e vincula à ficha as cartas existentes que o Mestre
 * liberou (item, pública, não oculta e sem dono). Espelha a RPC `update_player_sheet_state`.
 */
export function applyPlayerCardPatch(
  state: CampaignState,
  sheetId: string,
  patch: PlayerSheetPatch
): CampaignState {
  const clean = sanitizePlayerSheetPatch(patch);
  if (!clean.addCardIds?.length && !clean.newCards?.length) return state;
  const sheet = state.sheets.find((s) => s.id === sheetId);
  if (!sheet) return state;

  let cards = state.cards;
  const toLink: string[] = [];
  let owned = cards.filter((c) => c.ownerSheetId === sheetId && c.custom).length;

  for (const q of clean.newCards ?? []) {
    if (cards.some((c) => c.id === q.id) || owned >= MAX_PLAYER_CUSTOM_CARDS) continue;
    owned += 1;
    cards = [
      ...cards,
      {
        id: q.id,
        tipo: 'item',
        titulo: q.titulo,
        elemento: 'mundano',
        icone: 'sparkles',
        ...(q.cargas !== undefined ? { cargas: q.cargas } : {}),
        efeito: q.efeito,
        tamanho: 'poker',
        visibility: 'public',
        hidden: false,
        ownerSheetId: sheetId,
        custom: true,
        origem: 'jogador',
      },
    ];
    toLink.push(q.id);
  }

  for (const id of clean.addCardIds ?? []) {
    const card = state.cards.find((c) => c.id === id);
    if (
      card &&
      card.tipo === 'item' &&
      card.visibility !== 'dm_only' &&
      !card.hidden &&
      !card.ownerSheetId
    ) {
      toLink.push(id);
    }
  }
  if (!toLink.length) return state;

  const assigned = Array.from(new Set([...sheet.assignedCardIds, ...toLink]));
  return {
    ...state,
    cards,
    sheets: state.sheets.map((s) => (s.id === sheetId ? { ...s, assignedCardIds: assigned } : s)),
  };
}

/** Efeitos de um patch de jogador que vivem fora da ficha: cofre, restauração e cartas. */
export function applyPlayerStatePatch(
  state: CampaignState,
  sheetId: string,
  patch: PlayerSheetPatch
): CampaignState {
  return applyPlayerCardPatch(applyPartySilver(state, patch), sheetId, patch);
}

export function applyPartySilver(state: CampaignState, patch: PlayerSheetPatch): CampaignState {
  const clean = sanitizePlayerSheetPatch(patch);
  let next = state;
  if (clean.partySilver !== undefined) {
    next = {
      ...next,
      resources: { ...next.resources, silver: clean.partySilver },
      castle: { ...next.castle, silver: clean.partySilver },
    };
  }
  if (clean.restoreNodeId !== undefined) {
    next = restoreCastleNode(next, clean.restoreNodeId);
  }
  return next;
}

/**
 * Restaura um nó `available` do Castelo: ativa o nó e desconta `costSilver` do cofre
 * (`castle.silver` e `resources.silver`). Sem custo numérico, sem prata suficiente ou fora
 * de `available`, devolve o estado como está. Espelha a RPC `update_player_sheet_state`.
 * O Mestre (`allowBuilding`) também fecha pela prata uma ala Em obra, pagando o que falta.
 */
export function restoreCastleNode(
  state: CampaignState,
  nodeId: string,
  { allowBuilding = false }: { allowBuilding?: boolean } = {}
): CampaignState {
  const node = state.castle.nodes.find((n) => n.id === nodeId);
  const cost = node?.costSilver;
  if (!node) return state;
  if (node.status !== 'available' && !(allowBuilding && node.status === 'building')) return state;
  if (typeof cost !== 'number' || !Number.isFinite(cost) || cost <= 0) return state;
  const price = Math.floor(cost);
  if (state.castle.silver < price) return state;
  const left = state.castle.silver - price;
  return {
    ...state,
    resources: { ...state.resources, silver: left },
    castle: {
      ...state.castle,
      silver: left,
      nodes: state.castle.nodes.map((n) =>
        n.id === nodeId ? { ...markPurchasableDone(n), status: 'active' as const } : n
      ),
    },
  };
}

/** Limites iguais aos da RPC `apply_player_sheet_patch`. */
export const MAX_RELATIONS = 30;
export const MAX_RELATION_TEXT = 600;
export const MAX_PARTY_SILVER = 99_999;

/** Mantém só relações com `id` e `target` em texto, cortando campos longos. */
export function sanitizeRelations(raw: unknown[]): RelationEntry[] {
  const out: RelationEntry[] = [];
  for (const item of raw) {
    if (out.length >= MAX_RELATIONS) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string' || !r.id || typeof r.target !== 'string' || !r.target.trim()) continue;
    const entry: RelationEntry = {
      id: r.id.slice(0, 80),
      target: r.target.slice(0, MAX_RELATION_TEXT),
      bond: typeof r.bond === 'string' ? r.bond.slice(0, MAX_RELATION_TEXT) : '',
    };
    if (typeof r.bonus === 'string' && r.bonus) entry.bonus = r.bonus.slice(0, MAX_RELATION_TEXT);
    out.push(entry);
  }
  return out;
}

export function sanitizePlayerSheetPatch(rawPatch: unknown): PlayerSheetPatch {
  if (!rawPatch || typeof rawPatch !== 'object' || Array.isArray(rawPatch)) {
    return {};
  }

  const source = rawPatch as Record<string, unknown>;
  const clean: PlayerSheetPatch = {};

  if (source.pv && typeof source.pv === 'object' && !Array.isArray(source.pv)) {
    const pv = source.pv as Record<string, unknown>;
    if (typeof pv.current === 'number' && Number.isFinite(pv.current)) {
      clean.pv = {
        current: pv.current,
        ...(typeof pv.max === 'number' && Number.isFinite(pv.max) ? { max: pv.max } : {}),
        ...(typeof pv.nonLethal === 'number' && Number.isFinite(pv.nonLethal)
          ? { nonLethal: pv.nonLethal }
          : {}),
      };
    }
  }

  if (source.pd && typeof source.pd === 'object' && !Array.isArray(source.pd)) {
    const pd = source.pd as Record<string, unknown>;
    if (typeof pd.current === 'number' && Number.isFinite(pd.current)) {
      clean.pd = {
        current: pd.current,
        ...(typeof pd.max === 'number' && Number.isFinite(pd.max) ? { max: pd.max } : {}),
      };
    }
  }

  if (source.pa && typeof source.pa === 'object' && !Array.isArray(source.pa)) {
    const pa = source.pa as Record<string, unknown>;
    if (typeof pa.current === 'number' && Number.isFinite(pa.current)) {
      clean.pa = {
        current: pa.current,
        ...(typeof pa.max === 'number' && Number.isFinite(pa.max) ? { max: pa.max } : {}),
      };
    }
  }

  if (source.dreadDie === null) {
    clean.dreadDie = null;
  } else if (typeof source.dreadDie === 'string' && VALID_DIE_STEPS.has(source.dreadDie as DieStep)) {
    clean.dreadDie = source.dreadDie as DieStep;
  }

  if (typeof source.lesionTestsInScene === 'number' && Number.isFinite(source.lesionTestsInScene)) {
    clean.lesionTestsInScene = source.lesionTestsInScene;
  }

  if (typeof source.traumaTestsInScene === 'number' && Number.isFinite(source.traumaTestsInScene)) {
    clean.traumaTestsInScene = source.traumaTestsInScene;
  }

  if (isSessionRsvp(source.nextSessionRsvp)) {
    clean.nextSessionRsvp = { at: source.nextSessionRsvp.at, going: source.nextSessionRsvp.going };
  }

  if (Array.isArray(source.conditions)) {
    clean.conditions = source.conditions.map((c) => ({ ...c }));
  }

  if (Array.isArray(source.lesions)) {
    clean.lesions = source.lesions.map((l) => ({ ...l }));
  }

  if (Array.isArray(source.traumas)) {
    clean.traumas = source.traumas.map((t) => ({ ...t }));
  }

  if (Array.isArray(source.clocks)) {
    clean.clocks = source.clocks.map((c) => ({ ...c }));
  }

  if (Array.isArray(source.relations)) {
    clean.relations = sanitizeRelations(source.relations);
  }

  if (Array.isArray(source.addCardIds)) {
    const ids = source.addCardIds
      .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80)
      .slice(0, MAX_ADD_CARDS);
    if (ids.length) clean.addCardIds = Array.from(new Set(ids));
  }

  if (Array.isArray(source.newCards)) {
    const cards = sanitizeQuickCards(source.newCards);
    if (cards.length) clean.newCards = cards;
  }

  if (
    typeof source.restoreNodeId === 'string' &&
    source.restoreNodeId.length > 0 &&
    source.restoreNodeId.length <= 80
  ) {
    clean.restoreNodeId = source.restoreNodeId;
  }

  if (
    typeof source.partySilver === 'number' &&
    Number.isFinite(source.partySilver) &&
    source.partySilver >= 0 &&
    source.partySilver <= MAX_PARTY_SILVER
  ) {
    clean.partySilver = Math.floor(source.partySilver);
  }

  if (
    source.cardChargesUsed &&
    typeof source.cardChargesUsed === 'object' &&
    !Array.isArray(source.cardChargesUsed)
  ) {
    const charges: Record<string, number> = {};
    for (const [cardId, value] of Object.entries(source.cardChargesUsed as Record<string, unknown>)) {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        charges[cardId] = value;
      }
    }
    clean.cardChargesUsed = charges;
  }

  if (typeof source.prepAdvantage === 'string') {
    clean.prepAdvantage = source.prepAdvantage;
  }

  if (source.avatarUrl === null || source.avatarUrl === '') {
    clean.avatarUrl = null;
  } else if (isAllowedImageUrl(source.avatarUrl)) {
    clean.avatarUrl = source.avatarUrl;
  }

  if (typeof source.equipmentNotes === 'string') {
    clean.equipmentNotes = source.equipmentNotes;
  }

  if (
    typeof source.silver === 'number' &&
    Number.isFinite(source.silver) &&
    source.silver >= 0 &&
    source.silver <= MAX_PARTY_SILVER
  ) {
    clean.silver = Math.floor(source.silver);
  }

  if (typeof source.publicNotes === 'string') {
    clean.publicNotes = source.publicNotes;
  }

  if (
    typeof source.status === 'string' &&
    VALID_SHEET_STATUSES.has(source.status as CharacterSheet['status'])
  ) {
    clean.status = source.status as CharacterSheet['status'];
  }

  return clean;
}

/**
 * Aplica um `PlayerSheetPatch` de forma segura (allow-list estrita) sobre uma ficha,
 * preservando campos controlados exclusivamente pelo DM (`dmNotes`, `secretNotes`,
 * `attributes`, `skills`, `assignedCardIds`, cartas ocultas etc.).
 */
export function applyPlayerSheetPatch(
  sheet: CharacterSheet,
  rawPatch: PlayerSheetPatch | Record<string, unknown>,
  hiddenCardIds?: ReadonlySet<string>
): CharacterSheet {
  const patch = sanitizePlayerSheetPatch(rawPatch);

  let nextCardChargesUsed = { ...sheet.cardChargesUsed };
  if (patch.cardChargesUsed) {
    const preservedHidden: Record<string, number> = {};
    if (hiddenCardIds?.size) {
      for (const [cardId, charges] of Object.entries(sheet.cardChargesUsed)) {
        if (hiddenCardIds.has(cardId)) {
          preservedHidden[cardId] = charges;
        }
      }
    }

    const updatedPublic: Record<string, number> = {};
    for (const [cardId, charges] of Object.entries(patch.cardChargesUsed)) {
      if (!hiddenCardIds?.has(cardId)) {
        updatedPublic[cardId] = charges;
      }
    }

    nextCardChargesUsed = {
      ...preservedHidden,
      ...updatedPublic,
    };
  }

  return {
    ...sheet,
    pv: patch.pv
      ? {
          ...sheet.pv,
          current: patch.pv.current,
          ...(patch.pv.max !== undefined ? { max: patch.pv.max } : {}),
          ...(patch.pv.nonLethal !== undefined ? { nonLethal: patch.pv.nonLethal } : {}),
        }
      : { ...sheet.pv },
    pd: patch.pd
      ? {
          ...sheet.pd,
          current: patch.pd.current,
          ...(patch.pd.max !== undefined ? { max: patch.pd.max } : {}),
        }
      : { ...sheet.pd },
    pa: patch.pa
      ? {
          ...sheet.pa,
          current: patch.pa.current,
          ...(patch.pa.max !== undefined ? { max: patch.pa.max } : {}),
        }
      : { ...sheet.pa },
    dreadDie: patch.dreadDie !== undefined ? patch.dreadDie : sheet.dreadDie,
    lesionTestsInScene:
      patch.lesionTestsInScene !== undefined ? patch.lesionTestsInScene : sheet.lesionTestsInScene,
    traumaTestsInScene:
      patch.traumaTestsInScene !== undefined ? patch.traumaTestsInScene : sheet.traumaTestsInScene,
    conditions: patch.conditions ? patch.conditions.map((c) => ({ ...c })) : sheet.conditions,
    lesions: patch.lesions ? patch.lesions.map((l) => ({ ...l })) : sheet.lesions,
    traumas: patch.traumas ? patch.traumas.map((t) => ({ ...t })) : sheet.traumas,
    clocks: patch.clocks ? patch.clocks.map((c) => ({ ...c })) : sheet.clocks,
    relations: patch.relations ? patch.relations.map((r) => ({ ...r })) : sheet.relations,
    cardChargesUsed: nextCardChargesUsed,
    prepAdvantage: patch.prepAdvantage !== undefined ? patch.prepAdvantage : sheet.prepAdvantage,
    avatarUrl:
      patch.avatarUrl === undefined ? sheet.avatarUrl : patch.avatarUrl === null ? undefined : patch.avatarUrl,
    equipmentNotes:
      patch.equipmentNotes !== undefined ? patch.equipmentNotes : sheet.equipmentNotes,
    silver: patch.silver !== undefined ? patch.silver : sheet.silver,
    publicNotes: patch.publicNotes !== undefined ? patch.publicNotes : sheet.publicNotes,
    status: patch.status !== undefined ? patch.status : sheet.status,
    ...(patch.nextSessionRsvp ? { nextSessionRsvp: patch.nextSessionRsvp } : {}),
  };
}
