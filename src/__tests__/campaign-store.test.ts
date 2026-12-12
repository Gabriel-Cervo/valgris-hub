/**
 * Caracterização do CampaignProvider (rotas de sussurro, rolagem, troca de papel e atualização da
 * campanha). O Supabase é falso (módulo `supabase.ts` trocado) e o localStorage é em memória,
 * então os mesmos testes valem antes e depois da extração do repositório.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSession, BlindRollResult, CampaignState, PlayerWhisper, RollResult } from '../types';
import { act, renderHook } from './helpers/render-hook';

const remote = vi.hoisted(() => ({
  getGm: vi.fn(),
  getPublic: vi.fn(),
  upsertGm: vi.fn(),
  verifyPin: vi.fn(),
  updateSheet: vi.fn(),
  appendRoll: vi.fn(),
  sendWhisper: vi.fn(),
  dmWhispers: vi.fn(),
  playerWhispers: vi.fn(),
  resolveWhisper: vi.fn(),
  create: vi.fn(),
  subscribe: vi.fn(),
}));
const initialSession = vi.hoisted(() => ({ value: null as unknown as AuthSession }));

vi.mock('../lib/supabase', async (orig) => {
  const actual = await orig<typeof import('../lib/supabase')>();
  return {
    ...actual,
    isSupabaseConfigured: true,
    createCampaignRemote: remote.create,
    getGmCampaignRemote: remote.getGm,
    getPublicCampaignRemote: remote.getPublic,
    upsertGmCampaignRemote: remote.upsertGm,
    verifyPlayerPinRemote: remote.verifyPin,
    updatePlayerSheetRemote: remote.updateSheet,
    appendRollLogRemote: remote.appendRoll,
    sendPlayerWhisperRemote: remote.sendWhisper,
    getDmWhispersRemote: remote.dmWhispers,
    getPlayerWhispersRemote: remote.playerWhispers,
    resolvePlayerWhisperRemote: remote.resolveWhisper,
    subscribePublicCampaignRemote: remote.subscribe,
  };
});

vi.mock('../lib/auth', async (orig) => {
  const actual = await orig<typeof import('../lib/auth')>();
  return {
    ...actual,
    createInitialAuthSession: () => ({ ...initialSession.value }),
    saveAuthSession: () => {},
    isWelcomePending: () => false,
  };
});

import { CampaignProvider, useCampaign, useCampaignActions, useCampaignState } from '../lib/store';
import { createInitialCampaignState } from '../lib/seed-campaign';

const SLUG = 'mesa-teste';

function makeSession(over: Partial<AuthSession> = {}): AuthSession {
  return {
    role: 'dm',
    slug: SLUG,
    gmSecret: over.mode === 'supabase' ? 'segredo-mestre' : null,
    playerSheetId: null,
    playerPin: null,
    previewAsPlayer: false,
    mode: 'local',
    ...over,
  };
}

function makeRoll(over: Partial<RollResult> = {}): RollResult {
  return {
    id: 'r1',
    timestamp: '2026-01-01T00:00:00.000Z',
    actorName: 'Teste',
    label: 'Luta',
    dice: [{ sides: 8, value: 5 }] as RollResult['dice'],
    total: 5,
    ra: 5,
    rb: 5,
    isCritSuccess: false,
    isCritFailure: false,
    secret: true,
    ...over,
  };
}

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    api: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
  };
}

let store: ReturnType<typeof memoryStorage>;

function readStoredCampaign(): CampaignState | null {
  const raw = store.data.get(`valgris-hub:campaign:v1:${SLUG}`);
  return raw ? (JSON.parse(raw) as CampaignState) : null;
}
function readStoredWhispers(): PlayerWhisper[] {
  const raw = store.data.get(`valgris-hub:whispers:v1:${SLUG}`);
  return raw ? (JSON.parse(raw) as PlayerWhisper[]) : [];
}
function seedLocal(state: CampaignState, whispers: PlayerWhisper[] = []) {
  store.data.set(`valgris-hub:campaign:v1:${SLUG}`, JSON.stringify(state));
  store.data.set(`valgris-hub:whispers:v1:${SLUG}`, JSON.stringify(whispers));
}

function whisper(over: Partial<PlayerWhisper> = {}): PlayerWhisper {
  return {
    id: 'w1',
    targetSheetId: 'sheet-a',
    kind: 'note',
    text: 'psiu',
    createdAt: '2026-01-01T00:00:00.000Z',
    dismissed: false,
    ...over,
  } as PlayerWhisper;
}

async function mount(session: AuthSession) {
  initialSession.value = session;
  const hook = await renderHook(
    () => useCampaign(),
    ({ children }) => React.createElement(CampaignProvider, null, children)
  );
  await act(async () => {});
  return hook;
}

function stateWithPin(sheetId: string, pin: string): CampaignState {
  const base = createInitialCampaignState(SLUG);
  return { ...base, dm: { ...base.dm!, playerPins: { [sheetId]: pin } } };
}

beforeEach(() => {
  store = memoryStorage();
  const target = new EventTarget();
  vi.stubGlobal('localStorage', store.api);
  vi.stubGlobal('sessionStorage', memoryStorage().api);
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('window', target);
  vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
  vi.stubGlobal('BroadcastChannel', undefined);
  for (const fn of Object.values(remote)) fn.mockReset();
  remote.subscribe.mockReturnValue(() => {});
  remote.dmWhispers.mockResolvedValue([]);
  remote.playerWhispers.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('CampaignProvider · Modo Local', () => {
  it('Mestre carrega e grava a campanha inicial; jogador sem ficha nunca recebe o bloco dm', async () => {
    const dm = await mount(makeSession());
    expect(dm.current.loading).toBe(false);
    expect(dm.current.isDm).toBe(true);
    expect(dm.current.rawState.dm).not.toBeNull();
    expect(readStoredCampaign()?.dm).not.toBeNull();
    await dm.unmount();

    const player = await mount(makeSession({ role: 'player', gmSecret: null }));
    expect(player.current.isDm).toBe(false);
    expect(player.current.rawState.dm).toBeNull();
    expect(player.current.state.dm).toBeNull();
    await player.unmount();
  });

  it('updateCampaign do Mestre grava no storage e carimba updatedAt; jogador é recusado', async () => {
    const dm = await mount(makeSession());
    await act(() =>
      dm.current.updateCampaign((prev) => ({ ...prev, resources: { ...prev.resources, silver: 777 } }))
    );
    expect(dm.current.state.resources.silver).toBe(777);
    expect(readStoredCampaign()?.resources.silver).toBe(777);
    await dm.unmount();

    const player = await mount(makeSession({ role: 'player', gmSecret: null }));
    const before = readStoredCampaign()!.resources.silver;
    await act(() => player.current.updateCampaign((prev) => ({ ...prev, resources: { ...prev.resources, silver: 1 } })));
    expect(player.current.error).toBe('Apenas o Mestre pode alterar o estado global da campanha.');
    expect(readStoredCampaign()!.resources.silver).toBe(before);
    await player.unmount();
  });

  it('sendWhisper limpa o texto, grava no storage e recusa campos vazios ou papel de jogador', async () => {
    const dm = await mount(makeSession());
    let created: PlayerWhisper | null = null;
    await act(async () => {
      created = await dm.current.sendWhisper({
        targetSheetId: ' sheet-a ',
        kind: 'note',
        text: '  oi  ',
        skillHint: '  ',
        attrHint: ' Mente ',
      });
    });
    expect(created).toMatchObject({ targetSheetId: 'sheet-a', text: 'oi', attrHint: 'Mente', dismissed: false });
    expect(created).not.toHaveProperty('skillHint');
    expect(readStoredWhispers().map((w) => w.text)).toEqual(['oi']);
    expect(dm.current.whispers).toHaveLength(1);

    await act(async () => {
      expect(await dm.current.sendWhisper({ targetSheetId: '', kind: 'note', text: 'x' })).toBeNull();
    });
    expect(dm.current.error).toBe('Escolha um personagem e informe o texto do sussurro.');
    await dm.unmount();

    const player = await mount(makeSession({ role: 'player', gmSecret: null, playerSheetId: 'sheet-a' }));
    await act(async () => {
      expect(await player.current.sendWhisper({ targetSheetId: 'sheet-a', kind: 'note', text: 'x' })).toBeNull();
    });
    expect(player.current.error).toBe('Apenas o Mestre pode enviar sussurros.');
    await player.unmount();
  });

  it('em prévia como jogador, sendWhisper grava mas não mexe na lista visível', async () => {
    const dm = await mount(makeSession({ previewAsPlayer: true }));
    await act(async () => {
      await dm.current.sendWhisper({ targetSheetId: 'sheet-a', kind: 'note', text: 'oi' });
    });
    expect(readStoredWhispers()).toHaveLength(1);
    expect(dm.current.whispers).toEqual([]);
    await dm.unmount();
  });

  it('jogador só vê sussurros pendentes dirigidos à própria ficha, sem blindRollResult', async () => {
    seedLocal(createInitialCampaignState(SLUG), [
      whisper({ id: 'w1' }),
      whisper({ id: 'w2', targetSheetId: 'sheet-b' }),
      whisper({ id: 'w3', dismissed: true }),
      whisper({ id: 'w4', kind: 'blind_roll', blindRollResult: { total: 9 } as BlindRollResult }),
    ]);
    const p = await mount(makeSession({ role: 'player', gmSecret: null, playerSheetId: 'sheet-a' }));
    expect(p.current.whispers.map((w) => w.id).sort()).toEqual(['w1', 'w4']);
    expect(p.current.whispers.every((w) => !('blindRollResult' in w))).toBe(true);
    await p.unmount();
  });

  it('dismissWhisper e submitBlindRoll marcam no storage; PIN errado é recusado', async () => {
    seedLocal(stateWithPin('sheet-a', '123456'), [
      whisper({ id: 'w1' }),
      whisper({ id: 'w2', kind: 'blind_roll' }),
      whisper({ id: 'w3', kind: 'note' }),
    ]);
    const bad = await mount(makeSession({ role: 'player', gmSecret: null, playerSheetId: 'sheet-a', playerPin: 'errado' }));
    expect(bad.current.whispers).toEqual([]);
    await act(() => bad.current.dismissWhisper('w1'));
    expect(bad.current.error).toBe('PIN inválido para confirmar este sussurro.');
    expect(readStoredWhispers().find((w) => w.id === 'w1')?.dismissed).toBe(false);
    await bad.unmount();

    const ok = await mount(makeSession({ role: 'player', gmSecret: null, playerSheetId: 'sheet-a', playerPin: '123456' }));
    expect(ok.current.whispers.map((w) => w.id).sort()).toEqual(['w1', 'w2', 'w3']);
    await act(() => ok.current.dismissWhisper('w1'));
    expect(readStoredWhispers().find((w) => w.id === 'w1')?.dismissed).toBe(true);
    expect(ok.current.whispers.map((w) => w.id)).not.toContain('w1');

    const blind = { total: 11 } as unknown as BlindRollResult;
    await act(() => ok.current.submitBlindRoll('w2', blind));
    const w2 = readStoredWhispers().find((w) => w.id === 'w2')!;
    expect(w2.dismissed).toBe(true);
    expect(w2.blindRollResult).toEqual(blind);
    // rolagem cega só vale para sussurros do tipo blind_roll
    await act(() => ok.current.submitBlindRoll('w3', blind));
    expect(readStoredWhispers().find((w) => w.id === 'w3')?.blindRollResult).toBeUndefined();
    await ok.unmount();
  });

  it('appendRoll: Mestre guarda a rolagem completa; jogador registra a versão pública (secret=false)', async () => {
    const dm = await mount(makeSession());
    await act(() => dm.current.appendRoll(makeRoll({ id: 'dm-roll' })));
    expect(readStoredCampaign()?.rollHistory[0]).toMatchObject({ id: 'dm-roll', secret: true });
    await dm.unmount();

    const p = await mount(makeSession({ role: 'player', gmSecret: null, playerSheetId: 'sheet-a' }));
    await act(() => p.current.appendRoll(makeRoll({ id: 'pc-roll' })));
    expect(p.current.state.rollHistory[0]).toMatchObject({ id: 'pc-roll', secret: false });
    const stored = readStoredCampaign()!;
    expect(stored.rollHistory[0]).toMatchObject({ id: 'pc-roll', secret: false });
    expect(stored.rollHistory.some((r) => r.id === 'dm-roll')).toBe(true);
    expect(stored.dm).not.toBeNull();
    await p.unmount();
  });

  it('switchToDm valida a chave local; switchToPlayer valida o PIN e sanitiza o estado', async () => {
    seedLocal(stateWithPin('sheet-a', '123456'));
    store.data.set(`valgris-hub:gm-secret:${SLUG}`, 'chave-certa');
    const p = await mount(makeSession({ role: 'player', gmSecret: null }));

    await act(async () => {
      expect(await p.current.switchToDm('   ')).toBe(false);
      expect(await p.current.switchToDm('chave-errada')).toBe(false);
    });
    expect(p.current.error).toContain('Chave local inválida');
    expect(p.current.isDm).toBe(false);

    await act(async () => {
      expect(await p.current.switchToDm(' chave-certa ')).toBe(true);
    });
    expect(p.current.isDm).toBe(true);
    expect(p.current.rawState.dm?.playerPins).toEqual({ 'sheet-a': '123456' });

    await act(async () => {
      expect(await p.current.switchToPlayer('sheet-a', 'errado')).toBe(false);
    });
    expect(p.current.error).toBe('PIN incorreto para este personagem.');
    expect(p.current.isDm).toBe(true);

    await act(async () => {
      expect(await p.current.switchToPlayer('sheet-a', '123456')).toBe(true);
    });
    expect(p.current.isDm).toBe(false);
    expect(p.current.session.gmSecret).toBeNull();
    expect(p.current.session.playerSheetId).toBe('sheet-a');
    expect(p.current.rawState.dm).toBeNull();
    await p.unmount();
  });

  it('togglePreviewAsPlayer mostra ao Mestre a visão sanitizada sem perder o estado bruto', async () => {
    const dm = await mount(makeSession());
    await act(() => dm.current.togglePreviewAsPlayer());
    expect(dm.current.isDm).toBe(true);
    expect(dm.current.effectiveRole).toBe('player');
    expect(dm.current.state.dm).toBeNull();
    expect(dm.current.rawState.dm).not.toBeNull();
    await dm.unmount();
  });

  it('updatePlayerSheet do jogador: ficha alheia e PIN errado são recusados; sucesso grava o estado completo', async () => {
    const seeded = stateWithPin('sheet-a', '123456');
    seedLocal(seeded);
    const sheetId = seeded.sheets[0].id;
    const withPin = { ...seeded, dm: { ...seeded.dm!, playerPins: { [sheetId]: '123456' } } };
    seedLocal(withPin);

    const wrongSheet = await mount(
      makeSession({ role: 'player', gmSecret: null, playerSheetId: 'outra', playerPin: '123456' })
    );
    await act(() => wrongSheet.current.updatePlayerSheet(sheetId, { pv: 1 } as never));
    expect(wrongSheet.current.error).toBe('Você só pode editar a ficha vinculada ao seu acesso.');
    await wrongSheet.unmount();

    const badPin = await mount(makeSession({ role: 'player', gmSecret: null, playerSheetId: sheetId, playerPin: 'x' }));
    await act(() => badPin.current.updatePlayerSheet(sheetId, { pv: 1 } as never));
    expect(badPin.current.error).toBe('PIN inválido para editar esta ficha.');
    await badPin.unmount();

    const ok = await mount(makeSession({ role: 'player', gmSecret: null, playerSheetId: sheetId, playerPin: '123456' }));
    await act(() => ok.current.updatePlayerSheet(sheetId, { pv: 1 } as never));
    expect(ok.current.error).toBeNull();
    expect(ok.current.rawState.dm).toBeNull();
    expect(readStoredCampaign()?.dm?.playerPins).toEqual({ [sheetId]: '123456' });
    await ok.unmount();
  });
});

describe('CampaignProvider · Supabase (falso)', () => {
  function remoteState(): CampaignState {
    const base = createInitialCampaignState(SLUG);
    return { ...base, meta: { ...base.meta, revision: 3 } };
  }

  it('Mestre lê o estado completo; jogador lê a versão pública; chave inválida rebaixa para jogador', async () => {
    remote.getGm.mockResolvedValue(remoteState());
    const dm = await mount(makeSession({ mode: 'supabase' }));
    expect(remote.getGm).toHaveBeenCalledWith(SLUG, 'segredo-mestre');
    expect(dm.current.rawState.dm).not.toBeNull();
    await dm.unmount();

    remote.getGm.mockResolvedValue(null);
    remote.getPublic.mockResolvedValue({ ...remoteState(), dm: null });
    const demoted = await mount(makeSession({ mode: 'supabase' }));
    expect(demoted.current.isDm).toBe(false);
    expect(demoted.current.session.gmSecret).toBeNull();
    expect(demoted.current.notice).toContain('Chave de Mestre inválida');
    expect(demoted.current.rawState.dm).toBeNull();
    await demoted.unmount();
  });

  it('campanha não publicada cai no Modo Local com aviso', async () => {
    remote.getGm.mockResolvedValue(null);
    remote.getPublic.mockResolvedValue(null);
    const dm = await mount(makeSession({ mode: 'supabase' }));
    expect(dm.current.session.mode).toBe('local');
    expect(dm.current.notice).toContain('Modo Local');
    expect(readStoredCampaign()).not.toBeNull();
    await dm.unmount();
  });

  it('sendWhisper do Mestre chama a RPC com a chave e coloca o sussurro na lista', async () => {
    remote.getGm.mockResolvedValue(remoteState());
    remote.sendWhisper.mockImplementation(async (_s, _k, input) => whisper({ id: 'srv1', text: input.text }));
    const dm = await mount(makeSession({ mode: 'supabase' }));
    await act(async () => {
      await dm.current.sendWhisper({ targetSheetId: 'sheet-a', kind: 'note', text: ' oi ' });
    });
    expect(remote.sendWhisper).toHaveBeenCalledWith(SLUG, 'segredo-mestre', {
      targetSheetId: 'sheet-a',
      kind: 'note',
      text: 'oi',
    });
    expect(dm.current.whispers.map((w) => w.id)).toEqual(['srv1']);
    expect(readStoredWhispers()).toEqual([]);
    await dm.unmount();
  });

  it('jogador: lista sussurros pela RPC (filtrados), dispensa e envia rolagem cega pelo servidor', async () => {
    remote.getPublic.mockResolvedValue({ ...remoteState(), dm: null });
    remote.playerWhispers.mockResolvedValue([
      whisper({ id: 'a' }),
      whisper({ id: 'b', kind: 'blind_roll' }),
      whisper({ id: 'c', targetSheetId: 'sheet-b' }),
    ]);
    const p = await mount(
      makeSession({ mode: 'supabase', role: 'player', gmSecret: null, playerSheetId: 'sheet-a', playerPin: '654321' })
    );
    expect(remote.playerWhispers).toHaveBeenCalledWith(SLUG, 'sheet-a', '654321');
    expect(p.current.whispers.map((w) => w.id).sort()).toEqual(['a', 'b']);

    await act(() => p.current.dismissWhisper('a'));
    expect(remote.resolveWhisper).toHaveBeenCalledWith(SLUG, 'sheet-a', '654321', 'a', null);
    expect(p.current.whispers.map((w) => w.id)).toEqual(['b']);

    const blind = { total: 4 } as unknown as BlindRollResult;
    await act(() => p.current.submitBlindRoll('b', blind));
    expect(remote.resolveWhisper).toHaveBeenLastCalledWith(SLUG, 'sheet-a', '654321', 'b', blind);
    expect(p.current.whispers).toEqual([]);
    await p.unmount();
  });

  it('erro do servidor ao dispensar vira mensagem de erro, sem derrubar o provider', async () => {
    remote.getPublic.mockResolvedValue({ ...remoteState(), dm: null });
    remote.resolveWhisper.mockRejectedValue(new Error('rede caiu'));
    const p = await mount(
      makeSession({ mode: 'supabase', role: 'player', gmSecret: null, playerSheetId: 'sheet-a', playerPin: '654321' })
    );
    await act(() => p.current.dismissWhisper('a'));
    expect(p.current.error).toBe('rede caiu');
    await p.unmount();
  });

  it('appendRoll do jogador manda a versão pública ao servidor, com ficha e PIN', async () => {
    remote.getPublic.mockResolvedValue({ ...remoteState(), dm: null });
    const p = await mount(
      makeSession({ mode: 'supabase', role: 'player', gmSecret: null, playerSheetId: 'sheet-a', playerPin: '654321' })
    );
    await act(() => p.current.appendRoll(makeRoll({ id: 'x' })));
    expect(remote.appendRoll).toHaveBeenCalledTimes(1);
    const [slug, entry, sheetId, pin] = remote.appendRoll.mock.calls[0];
    expect([slug, sheetId, pin]).toEqual([SLUG, 'sheet-a', '654321']);
    expect(entry).toMatchObject({ id: 'x', secret: false });
    expect(p.current.state.rollHistory[0].id).toBe('x');
    await p.unmount();
  });

  it('switchToPlayer traduz o resultado do PIN remoto; "ok" troca o papel e sanitiza', async () => {
    remote.getGm.mockResolvedValue(remoteState());
    const dm = await mount(makeSession({ mode: 'supabase' }));
    remote.verifyPin.mockResolvedValueOnce('locked');
    await act(async () => {
      expect(await dm.current.switchToPlayer('sheet-a', '1')).toBe(false);
    });
    expect(dm.current.error).toBe('Muitas tentativas erradas. Espere 5 minutos e tente de novo.');
    remote.verifyPin.mockResolvedValueOnce('ok');
    await act(async () => {
      expect(await dm.current.switchToPlayer('sheet-a', '123456')).toBe(true);
    });
    expect(remote.verifyPin).toHaveBeenLastCalledWith(SLUG, 'sheet-a', '123456');
    expect(dm.current.isDm).toBe(false);
    expect(dm.current.rawState.dm).toBeNull();
    await dm.unmount();
  });

  it('switchToDm remoto: chave inválida mantém o papel; válida carrega o estado completo', async () => {
    remote.getPublic.mockResolvedValue({ ...remoteState(), dm: null });
    const p = await mount(makeSession({ mode: 'supabase', role: 'player', gmSecret: null }));
    remote.getGm.mockResolvedValueOnce(null);
    await act(async () => {
      expect(await p.current.switchToDm('ruim')).toBe(false);
    });
    expect(p.current.error).toBe('Chave secreta de Mestre inválida.');
    remote.getGm.mockResolvedValue(remoteState());
    await act(async () => {
      expect(await p.current.switchToDm('boa')).toBe(true);
    });
    expect(p.current.session.gmSecret).toBe('boa');
    expect(p.current.rawState.dm).not.toBeNull();
    await p.unmount();
  });

  it('updatePlayerSheet do jogador junta os cliques e envia um patch só ao servidor', async () => {
    vi.useFakeTimers();
    remote.getPublic.mockResolvedValue({ ...remoteState(), dm: null });
    const sheetId = remoteState().sheets[0].id;
    remote.updateSheet.mockResolvedValue(null);
    const p = await mount(
      makeSession({ mode: 'supabase', role: 'player', gmSecret: null, playerSheetId: sheetId, playerPin: '654321' })
    );
    await act(() => p.current.updatePlayerSheet(sheetId, { pv: 5 } as never));
    await act(() => p.current.updatePlayerSheet(sheetId, { pv: 4 } as never));
    expect(remote.updateSheet).not.toHaveBeenCalled();
    expect(p.current.sync).toMatchObject({ kind: 'online', save: 'pending' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(remote.updateSheet).toHaveBeenCalledTimes(1);
    expect(remote.updateSheet.mock.calls[0].slice(0, 3)).toEqual([SLUG, sheetId, '654321']);
    expect(remote.updateSheet.mock.calls[0][3]).toMatchObject({ pv: 4 });
    expect(p.current.sync).toMatchObject({ save: 'saved' });
    await p.unmount();
  });

  it('updateCampaign do Mestre vai pela fila: grava sobre a revisão lida e preserva a revisão no estado', async () => {
    vi.useFakeTimers();
    remote.getGm.mockResolvedValue(remoteState());
    remote.upsertGm.mockResolvedValue(4);
    const dm = await mount(makeSession({ mode: 'supabase' }));
    await act(() => dm.current.updateCampaign((prev) => ({ ...prev, resources: { ...prev.resources, silver: 42 } })));
    expect(dm.current.state.resources.silver).toBe(42);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(remote.upsertGm).toHaveBeenCalledTimes(1);
    const [slug, secret, data, base] = remote.upsertGm.mock.calls[0];
    expect([slug, secret, base]).toEqual([SLUG, 'segredo-mestre', 3]);
    expect(data.resources.silver).toBe(42);
    expect(readStoredCampaign()).toBeNull();
    await dm.unmount();
  });
});

describe('CampaignProvider · contextos separados', () => {
  it('as ações mantêm a mesma identidade quando o estado muda, e useCampaign segue compatível', async () => {
    initialSession.value = makeSession();
    const seen: unknown[] = [];
    const both = await renderHook(
      () => {
        const actions = useCampaignActions();
        const state = useCampaignState();
        seen.push(actions);
        return { actions, state, legacy: useCampaign() };
      },
      ({ children }) => React.createElement(CampaignProvider, null, children)
    );
    await act(async () => {});
    const firstActions = both.current.actions;
    await act(() =>
      both.current.actions.updateCampaign((prev) => ({ ...prev, resources: { ...prev.resources, silver: 5 } }))
    );
    expect(both.current.state.state.resources.silver).toBe(5);
    expect(both.current.actions).toBe(firstActions);
    expect(new Set(seen).size).toBe(1);
    expect(both.current.legacy.updateCampaign).toBe(firstActions.updateCampaign);
    expect(both.current.legacy.state).toBe(both.current.state.state);
    await both.unmount();
  });

  it('fora do provider os hooks avisam com erro claro', async () => {
    await expect(renderHook(() => useCampaignActions(), ({ children }) => React.createElement(React.Fragment, null, children))).rejects.toThrow(
      /CampaignProvider/
    );
  });
});
