/**
 * Cache local do último estado sincronizado da nuvem e fila persistente de edições do jogador.
 * - Jogador: cache apenas do estado sanitizado (`dm: null`) em `localStorage`.
 * - Mestre: cache em `sessionStorage` (expira ao fechar a aba e é apagado ao trocar para Jogador).
 */
import type { CampaignState, PlayerSheetPatch } from '../types';
import { sanitizeCampaignForPlayer } from './sanitize';
import { readJson, removeKey, writeJson } from './storage';

const PUBLIC_CACHE_PREFIX = 'valgris-hub:cloud-public:v1:';
const DM_CACHE_PREFIX = 'valgris-hub:cloud-dm:v1:';
const PENDING_PATCHES_PREFIX = 'valgris-hub:pending-patches:v1:';

interface CachedSnapshot {
  savedAt: string;
  state: CampaignState;
}

function isCampaignLike(value: unknown): value is CampaignState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<CampaignState>;
  return (
    Boolean(candidate.meta && typeof candidate.meta === 'object') &&
    Array.isArray(candidate.sheets) &&
    Array.isArray(candidate.cards) &&
    Boolean(candidate.castle && Array.isArray(candidate.castle.nodes)) &&
    Boolean(candidate.hexcrawl && Array.isArray(candidate.hexcrawl.hexes))
  );
}

/** Grava cópia sanitizada (sem dados do Mestre) para sobreviver a quedas de rede na mesa. */
export function savePublicCloudCache(slug: string, state: CampaignState): void {
  if (!slug) return;
  const sanitized = sanitizeCampaignForPlayer(state);
  writeJson(`${PUBLIC_CACHE_PREFIX}${slug}`, {
    savedAt: new Date().toISOString(),
    state: sanitized,
  } satisfies CachedSnapshot);
}

export function loadPublicCloudCache(slug: string): CampaignState | null {
  if (!slug) return null;
  const raw = readJson<CachedSnapshot | null>(`${PUBLIC_CACHE_PREFIX}${slug}`, null);
  if (!raw || !isCampaignLike(raw.state)) return null;
  return sanitizeCampaignForPlayer(raw.state);
}

/** Cache do Mestre fica só na sessão da aba e é limpo ao sair do papel de Mestre. */
export function saveDmCloudCache(slug: string, state: CampaignState): void {
  if (!slug) return;
  writeJson(
    `${DM_CACHE_PREFIX}${slug}`,
    { savedAt: new Date().toISOString(), state } satisfies CachedSnapshot,
    'session'
  );
}

export function loadDmCloudCache(slug: string): CampaignState | null {
  if (!slug) return null;
  const raw = readJson<CachedSnapshot | null>(`${DM_CACHE_PREFIX}${slug}`, null, 'session');
  if (!raw || !isCampaignLike(raw.state)) return null;
  return raw.state;
}

export function clearDmCloudCache(slug: string): void {
  if (!slug) return;
  removeKey(`${DM_CACHE_PREFIX}${slug}`, 'session');
}

export function savePendingPlayerPatches(
  slug: string,
  patches: Map<string, PlayerSheetPatch>
): void {
  if (!slug) return;
  if (patches.size === 0) {
    removeKey(`${PENDING_PATCHES_PREFIX}${slug}`);
    return;
  }
  writeJson(`${PENDING_PATCHES_PREFIX}${slug}`, Object.fromEntries(patches.entries()));
}

export function loadPendingPlayerPatches(slug: string): Map<string, PlayerSheetPatch> {
  const map = new Map<string, PlayerSheetPatch>();
  if (!slug) return map;
  const raw = readJson<Record<string, PlayerSheetPatch> | null>(
    `${PENDING_PATCHES_PREFIX}${slug}`,
    null
  );
  if (!raw || typeof raw !== 'object') return map;
  for (const [sheetId, patch] of Object.entries(raw)) {
    if (sheetId && patch && typeof patch === 'object') {
      map.set(sheetId, patch);
    }
  }
  return map;
}

export function clearPendingPlayerPatches(slug: string): void {
  if (!slug) return;
  removeKey(`${PENDING_PATCHES_PREFIX}${slug}`);
}
