/**
 * Porta de persistência da campanha. O `CampaignProvider` fala só com `CampaignRepository`;
 * `localRepository` (localStorage + BroadcastChannel) e `supabaseRepository` (RPCs *Remote)
 * escondem de onde vêm e para onde vão os dados. `resolveRepository` é o único ponto que decide
 * qual das duas usar, a partir de `session.mode` e de `isSupabaseConfigured`.
 *
 * Segredos do Mestre: nenhuma implementação sanitiza por conta própria o que devolve ao provider,
 * exceto onde o Modo Local precisa montar a visão pública a partir do estado completo
 * (`readPublicCampaign`, `patchPlayerSheet`). O provider continua aplicando `sanitize.ts`.
 */
import type {
  AuthSession,
  CampaignState,
  PlayerSheetPatch,
  PlayerWhisper,
  RollResult,
  SyncMode,
  WhisperReply,
} from '../types';
import { createInitialCampaignState } from '@campaign-seed';
import { validateLocalPlayerPin, getOrCreateLocalGmSecret } from './auth';
import {
  MAX_LOCAL_WHISPERS,
  readLocalCampaign,
  readLocalWhispers,
  subscribeLocalSync,
  writeLocalCampaign,
  writeLocalWhispers,
} from './local-repository';
import { applyPlayerSheetPatch, applyPlayerStatePatch, sanitizeCampaignForPlayer } from './sanitize';
import {
  PIN_ERROR_MESSAGES,
  appendRollLogRemote,
  createCampaignRemote,
  getDmWhispersRemote,
  getGmCampaignRemote,
  getPlayerWhispersRemote,
  getPublicCampaignRemote,
  isSupabaseConfigured,
  resolvePlayerWhisperRemote,
  sendPlayerWhisperRemote,
  subscribePublicCampaignRemote,
  updatePlayerSheetRemote,
  upsertGmCampaignRemote,
  verifyPlayerPinRemote,
  type RealtimeStatus,
  type SendWhisperInput,
} from './supabase';

export type { RealtimeStatus, SendWhisperInput };

export type PinCheck = { ok: true } | { ok: false; message: string };
export type GmUnlock = { ok: true; state: CampaignState } | { ok: false; message: string };

/** `public`: payload sanitizado do Supabase (só gatilho para o Mestre). `full`: estado completo local. */
export type CampaignUpdateOrigin = 'public' | 'full';

export interface RepositorySubscriptionHandlers {
  onCampaign: (data: CampaignState, origin: CampaignUpdateOrigin) => void;
  /** Algo mudou nos sussurros: o provider relê a lista. */
  onWhispers: () => void;
  onStatus?: (status: RealtimeStatus) => void;
}

export interface SentWhisper {
  created: PlayerWhisper | null;
  /** Lista completa depois do envio, quando a fonte a conhece (Modo Local). */
  list?: PlayerWhisper[];
}

export interface CampaignRepository {
  readonly kind: SyncMode;

  /** Estado completo do Mestre (`null` se a chave não confere ou a campanha não existe). */
  readGmCampaign(slug: string, gmSecret: string): Promise<CampaignState | null>;
  /** Estado já sanitizado para jogadores (`null` se a campanha não existe). */
  readPublicCampaign(slug: string): Promise<CampaignState | null>;
  /** Grava o estado completo do Mestre sobre `baseRevision`; devolve a nova versão. */
  saveGmCampaign(slug: string, gmSecret: string, state: CampaignState, baseRevision: number): Promise<number>;
  /** Valida a chave do Mestre e devolve o estado completo. */
  unlockGm(slug: string, gmSecret: string): Promise<GmUnlock>;
  /** Cria (publica) a campanha na nuvem. Só o Supabase publica. */
  publishCampaign(slug: string, data: CampaignState): Promise<{ slug: string; gmSecret: string }>;

  verifyPlayerPin(slug: string, sheetId: string, pin: string | null, fallback: CampaignState): Promise<PinCheck>;
  /** Aplica o patch de um jogador e devolve a campanha pública resultante (ou `null` se não houver). */
  patchPlayerSheet(
    slug: string,
    sheetId: string,
    pin: string | null,
    patch: PlayerSheetPatch,
    fallback: CampaignState
  ): Promise<CampaignState | null>;
  /** Registra uma rolagem do jogador (entrada já pública). */
  appendPlayerRoll(session: AuthSession, entry: RollResult): Promise<void>;

  /** Sussurros do papel atual, sem filtro por jogador (o provider filtra). Lança em falha transitória. */
  listWhispers(session: AuthSession, fallback: CampaignState): Promise<PlayerWhisper[]>;
  sendWhisper(session: AuthSession, input: SendWhisperInput): Promise<SentWhisper>;
  /** `reply === null` apenas dispensa o sussurro. */
  resolveWhisper(
    session: AuthSession,
    whisperId: string,
    reply: WhisperReply | null,
    fallback: CampaignState
  ): Promise<void>;

  subscribe(slug: string, handlers: RepositorySubscriptionHandlers): () => void;
}

function generateWhisperId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `whisper-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function localPins(slug: string, fallback: CampaignState): Record<string, string> {
  return (readLocalCampaign(slug) ?? fallback).dm?.playerPins ?? {};
}

export interface LocalRepository extends CampaignRepository {
  /** Lê a campanha local; se não houver (ou se `forceWrite`), grava a inicial. */
  ensureCampaign(slug: string, forceWrite?: boolean): CampaignState;
}

export const localRepository: LocalRepository = {
  kind: 'local',

  async readGmCampaign(slug) {
    return readLocalCampaign(slug);
  },

  async readPublicCampaign(slug) {
    const local = readLocalCampaign(slug);
    return local ? sanitizeCampaignForPlayer(local) : null;
  },

  async saveGmCampaign(slug, _gmSecret, state, baseRevision) {
    writeLocalCampaign(slug, state);
    return baseRevision;
  },

  async unlockGm(slug, gmSecret) {
    const expected = getOrCreateLocalGmSecret(slug);
    if (gmSecret !== expected) {
      return { ok: false, message: `Chave local inválida (esperada: "${expected}").` };
    }
    return { ok: true, state: readLocalCampaign(slug) ?? createInitialCampaignState(slug) };
  },

  async publishCampaign() {
    throw new Error('Publicar exige o Supabase configurado.');
  },

  async verifyPlayerPin(slug, sheetId, pin, fallback) {
    return validateLocalPlayerPin(sheetId, pin, localPins(slug, fallback))
      ? { ok: true }
      : { ok: false, message: 'PIN incorreto para este personagem.' };
  },

  async patchPlayerSheet(slug, sheetId, pin, patch, fallback) {
    const fullLocal = readLocalCampaign(slug) ?? fallback;
    if (!validateLocalPlayerPin(sheetId, pin, fullLocal.dm?.playerPins ?? {})) {
      throw new Error('PIN inválido para editar esta ficha.');
    }
    const updatedFull: CampaignState = applyPlayerStatePatch(
      {
        ...fullLocal,
        meta: { ...fullLocal.meta, updatedAt: new Date().toISOString() },
        sheets: fullLocal.sheets.map((s) => (s.id === sheetId ? applyPlayerSheetPatch(s, patch) : s)),
      },
      sheetId,
      patch
    );
    writeLocalCampaign(slug, updatedFull);
    return sanitizeCampaignForPlayer(updatedFull);
  },

  async appendPlayerRoll(session, entry) {
    const fullLocal = readLocalCampaign(session.slug);
    if (!fullLocal) return;
    writeLocalCampaign(session.slug, {
      ...fullLocal,
      rollHistory: [entry, ...fullLocal.rollHistory].slice(0, 80),
    });
  },

  async listWhispers(session, fallback) {
    if (session.role === 'player' && session.playerSheetId) {
      if (!validateLocalPlayerPin(session.playerSheetId, session.playerPin, localPins(session.slug, fallback))) {
        return [];
      }
    }
    return readLocalWhispers(session.slug);
  },

  async sendWhisper(session, input) {
    const created: PlayerWhisper = {
      id: generateWhisperId(),
      targetSheetId: input.targetSheetId,
      kind: input.kind,
      text: input.text,
      ...(input.skillHint ? { skillHint: input.skillHint } : {}),
      ...(input.attrHint ? { attrHint: input.attrHint } : {}),
      createdAt: new Date().toISOString(),
      dismissed: false,
    };
    const existing = readLocalWhispers(session.slug);
    const list = [created, ...existing.filter((w) => w.id !== created.id)].slice(0, MAX_LOCAL_WHISPERS);
    writeLocalWhispers(session.slug, list);
    return { created, list };
  },

  async resolveWhisper(session, whisperId, reply, fallback) {
    const sheetId = session.playerSheetId;
    if (!sheetId) return;
    if (!validateLocalPlayerPin(sheetId, session.playerPin, localPins(session.slug, fallback))) {
      throw new Error(
        reply ? 'PIN inválido para enviar a resposta.' : 'PIN inválido para confirmar este sussurro.'
      );
    }
    const next = readLocalWhispers(session.slug).map((w) => {
      if (w.id !== whisperId || w.targetSheetId !== sheetId) return w;
      if (!reply) return { ...w, dismissed: true };
      // Mesmo campo da coluna do servidor: respostas de fim de sessão também moram aqui
      return w.kind === 'blind_roll'
        ? { ...w, dismissed: true, blindRollResult: reply as PlayerWhisper['blindRollResult'] }
        : w;
    });
    writeLocalWhispers(session.slug, next);
  },

  subscribe(slug, handlers) {
    return subscribeLocalSync(slug, {
      onCampaign: (data) => handlers.onCampaign(data, 'full'),
      onWhispers: handlers.onWhispers,
    });
  },

  ensureCampaign(slug, forceWrite = false) {
    const stored = readLocalCampaign(slug);
    const data = stored ?? createInitialCampaignState(slug);
    if (!stored || forceWrite) writeLocalCampaign(slug, data);
    return data;
  },
};

export const supabaseRepository: CampaignRepository = {
  kind: 'supabase',

  readGmCampaign: (slug, gmSecret) => getGmCampaignRemote(slug, gmSecret),
  readPublicCampaign: (slug) => getPublicCampaignRemote(slug),
  saveGmCampaign: (slug, gmSecret, state, baseRevision) =>
    upsertGmCampaignRemote(slug, gmSecret, state, baseRevision),

  async unlockGm(slug, gmSecret) {
    const state = await getGmCampaignRemote(slug, gmSecret);
    return state ? { ok: true, state } : { ok: false, message: 'Chave secreta de Mestre inválida.' };
  },

  publishCampaign: (slug, data) => createCampaignRemote(slug, data),

  async verifyPlayerPin(slug, sheetId, pin) {
    const result = await verifyPlayerPinRemote(slug, sheetId, pin ?? '');
    return result === 'ok' ? { ok: true } : { ok: false, message: PIN_ERROR_MESSAGES[result] };
  },

  patchPlayerSheet: (slug, sheetId, pin, patch) => updatePlayerSheetRemote(slug, sheetId, pin ?? '', patch),

  appendPlayerRoll: (session, entry) =>
    appendRollLogRemote(session.slug, entry, session.playerSheetId, session.playerPin),

  async listWhispers(session, fallback) {
    if (session.role === 'dm') {
      // Sem chave não há como perguntar ao servidor: cai na leitura local, como sempre foi
      if (!session.gmSecret) return localRepository.listWhispers(session, fallback);
      return getDmWhispersRemote(session.slug, session.gmSecret);
    }
    if (!session.playerSheetId) return [];
    return getPlayerWhispersRemote(session.slug, session.playerSheetId, session.playerPin);
  },

  async sendWhisper(session, input) {
    if (!session.gmSecret) return localRepository.sendWhisper(session, input);
    return { created: await sendPlayerWhisperRemote(session.slug, session.gmSecret, input) };
  },

  async resolveWhisper(session, whisperId, reply) {
    if (!session.playerSheetId) return;
    const saved = await resolvePlayerWhisperRemote(
      session.slug,
      session.playerSheetId,
      session.playerPin,
      whisperId,
      reply
    );
    if (reply && saved === false) throw new Error('O servidor não aceitou a resposta. Confira o PIN da ficha.');
  },

  subscribe(slug, handlers) {
    return subscribePublicCampaignRemote(
      slug,
      (data) => {
        handlers.onCampaign(data, 'public');
        // Acorda a busca de sussurros privados e de resultados de rolagem cega (nunca vêm no payload público)
        handlers.onWhispers();
      },
      handlers.onStatus
    );
  },
};

/** Único ponto que escolhe a implementação: Supabase só se a sessão pede e o ambiente está configurado. */
export function resolveRepository(session: Pick<AuthSession, 'mode'>): CampaignRepository {
  return session.mode === 'supabase' && isSupabaseConfigured ? supabaseRepository : localRepository;
}
