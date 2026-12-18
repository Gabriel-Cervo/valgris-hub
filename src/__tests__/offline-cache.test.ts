import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialCampaignState } from '../lib/seed-campaign';
import {
  clearDmCloudCache,
  clearPendingPlayerPatches,
  loadDmCloudCache,
  loadPendingPlayerPatches,
  loadPublicCloudCache,
  saveDmCloudCache,
  savePendingPlayerPatches,
  savePublicCloudCache,
} from '../lib/offline-cache';
import { describeSync } from '../components/SyncStatusBadge';
import type { PlayerSheetPatch } from '../types';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
}

describe('offline-cache', () => {
  const slug = 'campanha-teste';

  beforeEach(() => {
    vi.stubGlobal('localStorage', makeMemoryStorage());
    vi.stubGlobal('sessionStorage', makeMemoryStorage());
  });

  it('salva e carrega cache público sempre sanitizado (zero dados do Mestre)', () => {
    const raw = createInitialCampaignState(slug);
    expect(raw.dm).not.toBeNull();

    savePublicCloudCache(slug, raw);
    const loaded = loadPublicCloudCache(slug);

    expect(loaded).not.toBeNull();
    expect(loaded?.dm).toBeNull();
    expect(loaded?.sheets.length).toBe(raw.sheets.length);
  });

  it('mantém cache do Mestre apenas em sessionStorage e limpa ao trocar de papel', () => {
    const raw = createInitialCampaignState(slug);
    saveDmCloudCache(slug, raw);

    expect(loadDmCloudCache(slug)?.dm).not.toBeNull();
    expect(localStorage.getItem(`valgris-hub:cloud-dm:v1:${slug}`)).toBeNull();

    clearDmCloudCache(slug);
    expect(loadDmCloudCache(slug)).toBeNull();
  });

  it('persiste e restaura fila de patches pendentes do jogador', () => {
    const queue = new Map<string, PlayerSheetPatch>([
      ['pj-1', { pv: { current: 5, max: 10 }, silver: 12 }],
    ]);
    savePendingPlayerPatches(slug, queue);

    const restored = loadPendingPlayerPatches(slug);
    expect(restored.size).toBe(1);
    expect(restored.get('pj-1')?.pv?.current).toBe(5);
    expect(restored.get('pj-1')?.silver).toBe(12);

    clearPendingPlayerPatches(slug);
    expect(loadPendingPlayerPatches(slug).size).toBe(0);
  });

  it('exibe contagem de alterações pendentes no SyncStatusBadge quando offline', () => {
    const view = describeSync(
      { kind: 'online', save: 'pending', connection: 'disconnected', offline: true, pendingCount: 2 },
      false
    );
    expect(view?.urgent).toBe(true);
    expect(view?.label).toBe('Sem internet (2)');
  });
});
