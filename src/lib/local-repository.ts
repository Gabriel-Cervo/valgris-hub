/**
 * Persistência do Modo Local: campanha e sussurros no localStorage, com aviso
 * entre abas por BroadcastChannel. Mantém o store livre de detalhes de storage.
 */
import type { CampaignState, PlayerWhisper } from '../types';
import { readJson, writeJson } from './storage';

export const LOCAL_STATE_PREFIX = 'valgris-hub:campaign:v1:';
export const LOCAL_WHISPERS_PREFIX = 'valgris-hub:whispers:v1:';
export const LOCAL_CHANNEL_NAME = 'valgris-hub-local-sync-v1';
export const MAX_LOCAL_WHISPERS = 60;

export type LocalSyncMessage =
  | { type: 'campaign-updated'; slug: string; data: CampaignState }
  | { type: 'whispers-updated'; slug: string };

function broadcast(message: LocalSyncMessage): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const ch = new BroadcastChannel(LOCAL_CHANNEL_NAME);
  ch.postMessage(message);
  ch.close();
}

export function readLocalWhispers(slug: string): PlayerWhisper[] {
  const parsed = readJson<unknown>(`${LOCAL_WHISPERS_PREFIX}${slug}`, []);
  return Array.isArray(parsed) ? (parsed as PlayerWhisper[]) : [];
}

export function writeLocalWhispers(slug: string, list: PlayerWhisper[]): void {
  writeJson(`${LOCAL_WHISPERS_PREFIX}${slug}`, list.slice(0, MAX_LOCAL_WHISPERS));
  broadcast({ type: 'whispers-updated', slug });
}

export function readLocalCampaign(slug: string): CampaignState | null {
  return readJson<CampaignState | null>(`${LOCAL_STATE_PREFIX}${slug}`, null);
}

export function writeLocalCampaign(slug: string, data: CampaignState): void {
  writeJson(`${LOCAL_STATE_PREFIX}${slug}`, data);
  broadcast({ type: 'campaign-updated', slug, data });
}

/** Escuta mudanças vindas de outras abas. Devolve a função que desfaz a inscrição. */
export function subscribeLocalSync(
  slug: string,
  handlers: { onCampaign: (data: CampaignState) => void; onWhispers: () => void }
): () => void {
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === `${LOCAL_WHISPERS_PREFIX}${slug}`) handlers.onWhispers();
  };
  window.addEventListener('storage', onStorage);

  if (typeof BroadcastChannel === 'undefined') {
    return () => window.removeEventListener('storage', onStorage);
  }
  const ch = new BroadcastChannel(LOCAL_CHANNEL_NAME);
  ch.onmessage = (event) => {
    const msg = event.data as Partial<LocalSyncMessage> | null;
    if (msg?.slug !== slug) return;
    if (msg.type === 'campaign-updated' && msg.data) handlers.onCampaign(msg.data);
    else if (msg.type === 'whispers-updated') handlers.onWhispers();
  };
  return () => {
    window.removeEventListener('storage', onStorage);
    ch.close();
  };
}
