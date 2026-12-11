import type { CampaignState } from '../types';
import { RevisionConflictError, getRevision } from './supabase';

export type CampaignUpdater = (prev: CampaignState) => CampaignState;

/** O que a barra superior mostra sobre a gravação. */
export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error';

export interface GmSyncOptions {
  /** Grava o estado completo sobre `baseRevision`; devolve a nova versão ou lança `RevisionConflictError`. */
  save: (state: CampaignState, baseRevision: number) => Promise<number>;
  /** Relê o estado completo do servidor (usado em conflito e quando um jogador muda algo). */
  fetchLatest: () => Promise<CampaignState | null>;
  /** Novo estado visível para o mestre (servidor + edições pendentes). */
  onState: (state: CampaignState) => void;
  onStatus: (status: SaveStatus) => void;
  onError: (message: string) => void;
  /** Espera depois do último clique antes de gravar (cliques seguidos viram uma gravação só). */
  delayMs?: number;
  /** Agendador injetável (testes). */
  schedule?: (fn: () => void, ms: number) => unknown;
  cancel?: (handle: unknown) => void;
}

const MAX_CONFLICT_RETRIES = 3;
const RETRY_AFTER_ERROR_MS = 3000;

/**
 * Fila de gravação do mestre no Supabase.
 *
 * - Cada edição é guardada como função (`prev => next`) e aplicada na hora na tela.
 * - As edições se juntam e são gravadas de uma vez `delayMs` depois do último clique.
 * - A gravação diz sobre qual versão foi feita. Se um jogador mudou algo no meio, o servidor recusa:
 *   a fila relê o estado, reaplica as edições pendentes por cima (rebase) e grava de novo.
 *   Assim o PV que o jogador gastou não é apagado pelo clique do mestre.
 */
export class GmSyncQueue {
  private server: CampaignState;
  private pending: CampaignUpdater[] = [];
  private inFlight = false;
  /** Maior versão anunciada pelo Realtime enquanto uma gravação estava no ar. */
  private remoteRevisionDuringFlight = 0;
  private timer: unknown = null;
  private disposed = false;
  private readonly delayMs: number;
  private readonly schedule: (fn: () => void, ms: number) => unknown;
  private readonly cancel: (handle: unknown) => void;

  constructor(initial: CampaignState, private readonly opts: GmSyncOptions) {
    this.server = initial;
    this.delayMs = opts.delayMs ?? 400;
    this.schedule = opts.schedule ?? ((fn, ms) => setTimeout(fn, ms));
    this.cancel = opts.cancel ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  }

  get revision(): number {
    return getRevision(this.server);
  }

  get hasPending(): boolean {
    return this.pending.length > 0 || this.inFlight;
  }

  /** Estado do servidor com as edições pendentes aplicadas por cima. */
  get current(): CampaignState {
    return this.pending.reduce((state, updater) => updater(state), this.server);
  }

  enqueue(updater: CampaignUpdater): CampaignState {
    this.pending.push(updater);
    const next = this.current;
    this.opts.onState(next);
    this.opts.onStatus('pending');
    this.scheduleFlush(this.delayMs);
    return next;
  }

  /** Um jogador (ou outra aba do mestre) mudou a campanha: relê se a versão for mais nova. */
  async remoteChanged(remoteRevision: number): Promise<void> {
    if (this.disposed || remoteRevision <= this.revision) return;
    if (this.inFlight) {
      this.remoteRevisionDuringFlight = Math.max(this.remoteRevisionDuringFlight, remoteRevision);
      return;
    }
    await this.refetch();
  }

  /** Grava já (ao sair da página ou trocar de aba do navegador). */
  async flushNow(): Promise<void> {
    if (this.timer !== null) {
      this.cancel(this.timer);
      this.timer = null;
    }
    await this.flush();
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer !== null) this.cancel(this.timer);
    this.timer = null;
  }

  private scheduleFlush(ms: number): void {
    if (this.disposed) return;
    if (this.timer !== null) this.cancel(this.timer);
    this.timer = this.schedule(() => {
      this.timer = null;
      void this.flush();
    }, ms);
  }

  private async refetch(): Promise<boolean> {
    const latest = await this.opts.fetchLatest();
    if (!latest || this.disposed) return false;
    this.server = latest;
    this.opts.onState(this.current);
    return true;
  }

  private async flush(attempt = 0): Promise<void> {
    if (this.disposed || this.inFlight || this.pending.length === 0) return;

    const batch = this.pending.slice();
    const base = this.revision;
    const next = batch.reduce((state, updater) => updater(state), this.server);

    this.inFlight = true;
    this.opts.onStatus('saving');
    try {
      const revision = await this.opts.save(
        { ...next, meta: { ...next.meta, revision: base } },
        base
      );
      this.server = { ...next, meta: { ...next.meta, revision } };
      this.pending.splice(0, batch.length);
      this.inFlight = false;

      // O aviso que chegou durante a gravação pode ser a própria gravação: só relê se for mais novo
      const announced = this.remoteRevisionDuringFlight;
      this.remoteRevisionDuringFlight = 0;
      if (announced > revision) {
        await this.refetch();
      }
      if (this.pending.length > 0) {
        this.opts.onStatus('pending');
        this.scheduleFlush(this.delayMs);
      } else {
        this.opts.onStatus('saved');
      }
    } catch (err) {
      this.inFlight = false;
      if (err instanceof RevisionConflictError && attempt < MAX_CONFLICT_RETRIES) {
        // Rebase: relê o servidor e reaplica as edições pendentes por cima
        const ok = await this.refetch();
        if (ok) {
          await this.flush(attempt + 1);
          return;
        }
      }
      this.opts.onStatus('error');
      this.opts.onError(
        err instanceof RevisionConflictError
          ? 'Não consegui gravar: a campanha mudou várias vezes seguidas. Tentando de novo…'
          : err instanceof Error
            ? `Erro ao salvar: ${err.message}`
            : 'Erro ao salvar campanha.'
      );
      this.scheduleFlush(RETRY_AFTER_ERROR_MS);
    }
  }
}

/** Junta patches seguidos da mesma ficha: os campos são valores absolutos, então o mais novo vence. */
export function mergePlayerPatches<T extends object>(older: T | undefined, newer: T): T {
  const merged = { ...(older ?? {}), ...newer } as Record<string, unknown>;
  // Listas de ações (adicionar cartas) acumulam em vez de a última substituir a anterior
  for (const key of ['addCardIds', 'newCards']) {
    const a = (older as unknown as Record<string, unknown> | undefined)?.[key];
    const b = (newer as unknown as Record<string, unknown>)[key];
    if (Array.isArray(a) && Array.isArray(b)) merged[key] = [...a, ...b];
  }
  return merged as T;
}
