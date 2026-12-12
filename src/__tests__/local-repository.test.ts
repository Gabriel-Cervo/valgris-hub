import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_LOCAL_WHISPERS,
  readLocalCampaign,
  readLocalWhispers,
  writeLocalCampaign,
  writeLocalWhispers,
} from '../lib/local-repository';
import { createInitialCampaignState } from '../lib/seed-campaign';
import type { PlayerWhisper } from '../types';

describe('local-repository', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    });
  });

  it('grava e lê a campanha por slug', () => {
    const state = createInitialCampaignState('mesa-a');
    expect(readLocalCampaign('mesa-a')).toBeNull();
    writeLocalCampaign('mesa-a', state);
    expect(readLocalCampaign('mesa-a')?.sheets.length).toBe(state.sheets.length);
    expect(readLocalCampaign('mesa-b')).toBeNull();
  });

  it('limita e isola os sussurros por slug', () => {
    const many = Array.from({ length: MAX_LOCAL_WHISPERS + 10 }, (_, i) => ({ id: `w${i}` }) as PlayerWhisper);
    writeLocalWhispers('mesa-a', many);
    expect(readLocalWhispers('mesa-a')).toHaveLength(MAX_LOCAL_WHISPERS);
    expect(readLocalWhispers('mesa-b')).toEqual([]);
  });
});
