import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSession, BlindRollResult, PlayerWhisper } from '../types';

const remote = vi.hoisted(() => ({
  getDmWhispers: vi.fn(),
  getPlayerWhispers: vi.fn(),
  sendWhisper: vi.fn(),
  resolveWhisper: vi.fn(),
  verifyPin: vi.fn(),
}));

vi.mock('../lib/supabase', async (orig) => {
  const actual = await orig<typeof import('../lib/supabase')>();
  return {
    ...actual,
    isSupabaseConfigured: true,
    getDmWhispersRemote: remote.getDmWhispers,
    getPlayerWhispersRemote: remote.getPlayerWhispers,
    sendPlayerWhisperRemote: remote.sendWhisper,
    resolvePlayerWhisperRemote: remote.resolveWhisper,
    verifyPlayerPinRemote: remote.verifyPin,
  };
});

import { localRepository, resolveRepository, supabaseRepository } from '../lib/campaign-repository';
import { createInitialCampaignState } from '../lib/seed-campaign';

const SLUG = 'mesa-repo';

function session(over: Partial<AuthSession> = {}): AuthSession {
  return {
    role: 'player',
    slug: SLUG,
    gmSecret: null,
    playerSheetId: 'sheet-a',
    playerPin: null,
    previewAsPlayer: false,
    mode: 'local',
    ...over,
  };
}

function w(over: Partial<PlayerWhisper> = {}): PlayerWhisper {
  return { id: 'w1', targetSheetId: 'sheet-a', kind: 'note', text: 't', createdAt: 'x', dismissed: false, ...over } as PlayerWhisper;
}

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  });
  vi.stubGlobal('BroadcastChannel', undefined);
  for (const fn of Object.values(remote)) fn.mockReset();
});

describe('resolveRepository', () => {
  it('escolhe a implementação só pelo modo da sessão (com o Supabase configurado)', () => {
    expect(resolveRepository(session({ mode: 'supabase' }))).toBe(supabaseRepository);
    expect(resolveRepository(session({ mode: 'local' }))).toBe(localRepository);
  });
});

describe('localRepository', () => {
  it('ensureCampaign grava a inicial uma vez e não sobrescreve a existente', () => {
    const first = localRepository.ensureCampaign(SLUG);
    const edited = { ...first, resources: { ...first.resources, silver: 9 } };
    void localRepository.saveGmCampaign(SLUG, '', edited, 0);
    expect(localRepository.ensureCampaign(SLUG).resources.silver).toBe(9);
  });

  it('readPublicCampaign nunca devolve o bloco do Mestre', async () => {
    localRepository.ensureCampaign(SLUG);
    expect((await localRepository.readGmCampaign(SLUG, ''))?.dm).not.toBeNull();
    expect((await localRepository.readPublicCampaign(SLUG))?.dm).toBeNull();
    expect(await localRepository.readPublicCampaign('outra')).toBeNull();
  });

  it('patchPlayerSheet devolve a visão pública (sem dm) mas guarda o estado completo', async () => {
    const base = createInitialCampaignState(SLUG);
    await localRepository.saveGmCampaign(SLUG, '', base, 0);
    const out = await localRepository.patchPlayerSheet(SLUG, base.sheets[0].id, null, { pv: 1 } as never, base);
    expect(out?.dm).toBeNull();
    expect((await localRepository.readGmCampaign(SLUG, ''))?.dm).not.toBeNull();
  });

  it('listWhispers não entrega nada a jogador com PIN errado', async () => {
    const base = createInitialCampaignState(SLUG);
    const withPin = { ...base, dm: { ...base.dm!, playerPins: { 'sheet-a': '123456' } } };
    await localRepository.saveGmCampaign(SLUG, '', withPin, 0);
    await localRepository.sendWhisper(session({ role: 'dm' }), { targetSheetId: 'sheet-a', kind: 'note', text: 'oi' });
    expect(await localRepository.listWhispers(session({ playerPin: 'x' }), withPin)).toEqual([]);
    expect(await localRepository.listWhispers(session({ playerPin: '123456' }), withPin)).toHaveLength(1);
  });

  it('resolveWhisper com rolagem cega só altera sussurros blind_roll da própria ficha', async () => {
    const base = createInitialCampaignState(SLUG);
    await localRepository.saveGmCampaign(SLUG, '', base, 0);
    const s = session({ role: 'dm' });
    const a = await localRepository.sendWhisper(s, { targetSheetId: 'sheet-a', kind: 'blind_roll', text: 'a' });
    const b = await localRepository.sendWhisper(s, { targetSheetId: 'sheet-b', kind: 'blind_roll', text: 'b' });
    const c = await localRepository.sendWhisper(s, { targetSheetId: 'sheet-a', kind: 'note', text: 'c' });
    const roll = { total: 3 } as unknown as BlindRollResult;
    for (const id of [a.created!.id, b.created!.id, c.created!.id]) {
      await localRepository.resolveWhisper(session(), id, roll, base);
    }
    const all = await localRepository.listWhispers(session({ role: 'dm' }), base);
    const byId = Object.fromEntries(all.map((x) => [x.id, x]));
    expect(byId[a.created!.id].blindRollResult).toEqual(roll);
    expect(byId[b.created!.id].blindRollResult).toBeUndefined();
    expect(byId[c.created!.id].blindRollResult).toBeUndefined();
  });

  it('publishCampaign recusa: só o Supabase publica', async () => {
    await expect(localRepository.publishCampaign(SLUG, createInitialCampaignState(SLUG))).rejects.toThrow();
  });
});

describe('supabaseRepository', () => {
  it('listWhispers usa a RPC do Mestre com a chave e a do jogador com ficha e PIN', async () => {
    remote.getDmWhispers.mockResolvedValue([w()]);
    remote.getPlayerWhispers.mockResolvedValue([w({ id: 'p' })]);
    const base = createInitialCampaignState(SLUG);
    expect(await supabaseRepository.listWhispers(session({ role: 'dm', gmSecret: 'k', mode: 'supabase' }), base)).toHaveLength(1);
    expect(remote.getDmWhispers).toHaveBeenCalledWith(SLUG, 'k');
    await supabaseRepository.listWhispers(session({ playerPin: '1', mode: 'supabase' }), base);
    expect(remote.getPlayerWhispers).toHaveBeenCalledWith(SLUG, 'sheet-a', '1');
  });

  it('verifyPlayerPin traduz o código do servidor para a mensagem em português', async () => {
    remote.verifyPin.mockResolvedValueOnce('not_found').mockResolvedValueOnce('ok');
    const base = createInitialCampaignState(SLUG);
    expect(await supabaseRepository.verifyPlayerPin(SLUG, 's', '1', base)).toEqual({
      ok: false,
      message: 'Personagem não encontrado nesta campanha.',
    });
    expect(await supabaseRepository.verifyPlayerPin(SLUG, 's', null, base)).toEqual({ ok: true });
    expect(remote.verifyPin).toHaveBeenLastCalledWith(SLUG, 's', '');
  });

  it('resolveWhisper repassa a rolagem cega (ou null ao dispensar)', async () => {
    const base = createInitialCampaignState(SLUG);
    const s = session({ playerPin: '9', mode: 'supabase' });
    await supabaseRepository.resolveWhisper(s, 'id1', null, base);
    expect(remote.resolveWhisper).toHaveBeenCalledWith(SLUG, 'sheet-a', '9', 'id1', null);
  });
});
