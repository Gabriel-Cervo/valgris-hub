import { describe, expect, it, vi } from 'vitest';
import { GmSyncQueue, mergePlayerPatches } from '../lib/gm-sync';
import { RevisionConflictError } from '../lib/supabase';
import { createInitialCampaignState } from '../lib/seed-campaign';
import type { CampaignState } from '../types';

function withRevision(state: CampaignState, revision: number): CampaignState {
  return { ...state, meta: { ...state.meta, revision } };
}

function pvOf(state: CampaignState, sheetIndex: number): number {
  return state.sheets[sheetIndex].pv.current;
}

function setPv(sheetIndex: number, delta: number) {
  return (prev: CampaignState): CampaignState => ({
    ...prev,
    sheets: prev.sheets.map((sheet, i) =>
      i === sheetIndex ? { ...sheet, pv: { ...sheet.pv, current: sheet.pv.current + delta } } : sheet
    ),
  });
}

/** Agendador manual: a gravação só roda quando o teste manda. */
function manualScheduler() {
  const tasks: Array<() => void> = [];
  return {
    schedule: (fn: () => void) => {
      tasks.push(fn);
      return tasks.length;
    },
    cancel: () => {
      tasks.length = 0;
    },
    runAll: () => {
      const pending = tasks.splice(0);
      pending.forEach((fn) => fn());
    },
  };
}

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('GmSyncQueue — gravação do mestre no Supabase', () => {
  it('junta vários cliques seguidos numa gravação só', async () => {
    const base = withRevision(createInitialCampaignState(), 1);
    const save = vi.fn(async (_state: CampaignState, baseRevision: number) => baseRevision + 1);
    const scheduler = manualScheduler();
    const queue = new GmSyncQueue(base, {
      save,
      fetchLatest: async () => null,
      onState: () => {},
      onStatus: () => {},
      onError: () => {},
      ...scheduler,
    });

    queue.enqueue(setPv(0, -1));
    queue.enqueue(setPv(0, -1));
    queue.enqueue(setPv(0, -1));
    scheduler.runAll();
    await flushPromises();

    expect(save).toHaveBeenCalledTimes(1);
    expect(pvOf(save.mock.calls[0][0], 0)).toBe(pvOf(base, 0) - 3);
    expect(queue.revision).toBe(2);
  });

  it('em conflito, relê o servidor e reaplica o clique sem apagar a mudança do jogador', async () => {
    const base = withRevision(createInitialCampaignState(), 1);
    // Jogador da ficha 1 gastou 2 PV no servidor (versão 2) enquanto o mestre não sabia
    const playerChanged = withRevision(setPv(1, -2)(base), 2);

    let serverRevision = 2;
    const saved: CampaignState[] = [];
    const save = vi.fn(async (state: CampaignState, baseRevision: number) => {
      if (baseRevision !== serverRevision) throw new RevisionConflictError();
      saved.push(state);
      serverRevision += 1;
      return serverRevision;
    });
    const states: CampaignState[] = [];
    const scheduler = manualScheduler();
    const queue = new GmSyncQueue(base, {
      save,
      fetchLatest: async () => playerChanged,
      onState: (state) => states.push(state),
      onStatus: () => {},
      onError: () => {},
      ...scheduler,
    });

    queue.enqueue(setPv(0, -1)); // mestre tira 1 PV da ficha 0
    scheduler.runAll();
    await flushPromises();
    await flushPromises();

    expect(save).toHaveBeenCalledTimes(2);
    const final = saved[0];
    expect(pvOf(final, 0)).toBe(pvOf(base, 0) - 1); // clique do mestre
    expect(pvOf(final, 1)).toBe(pvOf(base, 1) - 2); // mudança do jogador preservada
    expect(queue.revision).toBe(3);
  });

  it('relê o servidor quando o Realtime anuncia uma versão mais nova', async () => {
    const base = withRevision(createInitialCampaignState(), 4);
    const newer = withRevision(setPv(2, -3)(base), 5);
    const fetchLatest = vi.fn(async () => newer);
    const onState = vi.fn();
    const queue = new GmSyncQueue(base, {
      save: async (_s, r) => r + 1,
      fetchLatest,
      onState,
      onStatus: () => {},
      onError: () => {},
      ...manualScheduler(),
    });

    await queue.remoteChanged(4); // a própria versão: ignora
    expect(fetchLatest).not.toHaveBeenCalled();

    await queue.remoteChanged(5);
    expect(fetchLatest).toHaveBeenCalledTimes(1);
    expect(pvOf(onState.mock.calls[0][0], 2)).toBe(pvOf(base, 2) - 3);
  });
});

describe('mergePlayerPatches (listas de cartas)', () => {
  it('acumula addCardIds e newCards em vez de substituir', () => {
    const out = mergePlayerPatches(
      { addCardIds: ['a'], newCards: [{ id: 'n1' }] } as never,
      { addCardIds: ['b'], newCards: [{ id: 'n2' }] } as never
    ) as unknown as { addCardIds: string[]; newCards: unknown[] };
    expect(out.addCardIds).toEqual(['a', 'b']);
    expect(out.newCards).toHaveLength(2);
  });
});

describe('mergePlayerPatches', () => {
  it('o valor mais novo de cada campo vence', () => {
    expect(mergePlayerPatches({ pv: { current: 10 }, pd: { current: 5 } }, { pv: { current: 9 } })).toEqual({
      pv: { current: 9 },
      pd: { current: 5 },
    });
  });
});

describe('indicador de sincronização', async () => {
  const { describeSync } = await import('../components/SyncStatusBadge');
  const online = (over: object) =>
    ({ kind: 'online', save: 'saved', connection: 'connected', offline: false, ...over }) as const;

  it('sem internet e erro vencem o "salvando"', () => {
    expect(describeSync(online({ offline: true, save: 'saving' }), true)?.label).toBe('Sem internet');
    expect(describeSync(online({ save: 'error' }), false)?.label).toBe('Erro ao salvar');
    expect(describeSync(online({ connection: 'disconnected', save: 'pending' }), true)?.label).toBe('Desconectado');
  });

  it('mostra salvando, conectando e salvo', () => {
    expect(describeSync(online({ save: 'pending' }), true)?.label).toBe('Salvando…');
    expect(describeSync(online({ connection: 'connecting' }), false)?.label).toBe('Conectando…');
    expect(describeSync(online({}), false)?.label).toBe('Salvo');
    expect(describeSync({ kind: 'local' }, false)).toBeNull();
  });

  it('links novos levam a chave e o PIN no fragmento, fora da query', async () => {
    const { buildCampaignLinks } = await import('../lib/auth');
    const { createInitialCampaignState } = await import('../lib/seed-campaign');
    const sheets = createInitialCampaignState().sheets;
    const links = buildCampaignLinks('franca-medieval', 'segredo123', sheets, { [sheets[0].id]: '246810' }, 'supabase');
    expect(links.gmUrl).toContain('#gm=segredo123');
    expect(links.gmUrl).not.toContain('?gm=');
    expect(links.playerLinks[0].url).toContain('#pin=246810');
    expect(links.playerLinks[0].url).not.toContain('?pin=');
  });
});
