import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '../lib/seed-campaign';
import { mergeVaultIntoCampaign, vaultFingerprint } from '../lib/vault-merge';
import type { VaultSnapshot } from '../types/campaign';
import type { ThreatEntry } from '../types/dm';

function snap(over: Partial<VaultSnapshot> = {}): VaultSnapshot {
  return {
    generatedAt: '2026-12-12T00:00:00.000Z',
    vaultPath: '/x',
    sheets: [],
    cards: [],
    castle: createInitialCampaignState().castle,
    threats: [],
    challenges: [],
    resources: createInitialCampaignState().resources,
    counts: { sheets: 0, cards: 0, castleNodes: 0, threats: 0, challenges: 0 },
    ...over,
  };
}

describe('mergeVaultIntoCampaign', () => {
  it('não mexe em fichas, cartas e castelo', () => {
    const prev = createInitialCampaignState();
    const next = mergeVaultIntoCampaign(prev, snap());
    expect(next.sheets).toBe(prev.sheets);
    expect(next.cards).toBe(prev.cards);
    expect(next.castle).toBe(prev.castle);
  });

  it('mantém a imagem da ameaça enviada pelo Mestre e o "revelado" dos segredos', () => {
    const prev = createInitialCampaignState();
    prev.dm!.threats = [{ id: 't1', name: 'A', imageUrl: 'data:x' } as ThreatEntry];
    prev.dm!.secrets = [{ id: 's1', text: 'velho', revealed: true, revealedTo: ['Ana'] }];
    const next = mergeVaultIntoCampaign(
      prev,
      snap({
        threats: [{ id: 't1', name: 'A2' } as ThreatEntry],
        secrets: [{ id: 's1', text: 'novo', revealed: false, revealedTo: [] }],
      })
    );
    expect(next.dm!.threats[0]).toMatchObject({ name: 'A2', imageUrl: 'data:x' });
    expect(next.dm!.secrets![0]).toMatchObject({ text: 'novo', revealed: true, revealedTo: ['Ana'] });
  });

  it('troca só as tabelas do vault e preserva as do Mestre', () => {
    const prev = createInitialCampaignState();
    const t = (id: string, origin: 'vault' | 'custom') => ({ id, name: id, dice: '1d6' as const, entries: [], origin });
    prev.dm!.tables = [t('a', 'vault'), t('b', 'custom')];
    const next = mergeVaultIntoCampaign(prev, snap({ tables: [t('c', 'vault')] }));
    expect(next.dm!.tables!.map((x) => x.id)).toEqual(['b', 'c']);
  });

  it('o fingerprint ignora a data da sincronização', () => {
    const prev = createInitialCampaignState();
    const a = mergeVaultIntoCampaign(prev, snap());
    const b = mergeVaultIntoCampaign(a, snap({ generatedAt: '2027-01-01T00:00:00.000Z' }));
    expect(vaultFingerprint(b)).toBe(vaultFingerprint(a));
  });

  it('sem dados do Mestre devolve o estado como veio', () => {
    const prev = { ...createInitialCampaignState(), dm: null };
    expect(mergeVaultIntoCampaign(prev, snap())).toBe(prev);
  });
});
