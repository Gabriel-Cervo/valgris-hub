import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AuthSession,
  CampaignState,
  PlayerSheetPatch,
  RollResult,
  UserRole,
} from '../types';
import {
  createInitialAuthSession,
  getOrCreateLocalGmSecret,
  saveAuthSession,
  validateLocalPlayerPin,
} from './auth';
import {
  applyPlayerSheetPatch,
  sanitizeCampaignForPlayer,
  sanitizePublicRollEntry,
} from './sanitize';
import { createInitialCampaignState, getLoadedVaultSnapshot } from '@campaign-seed';
import { IS_PUBLIC_BUILD } from './build-flags';
import {
  PIN_ERROR_MESSAGES,
  appendRollLogRemote,
  createCampaignRemote,
  getGmCampaignRemote,
  getPublicCampaignRemote,
  getRevision,
  isSupabaseConfigured,
  subscribePublicCampaignRemote,
  updatePlayerSheetRemote,
  upsertGmCampaignRemote,
  verifyPlayerPinRemote,
  type RealtimeStatus,
} from './supabase';
import { GmSyncQueue, mergePlayerPatches, type SaveStatus } from './gm-sync';

/** Estado de sincronização mostrado na barra superior. */
export type SyncIndicator =
  | { kind: 'local' }
  | { kind: 'online'; save: SaveStatus; connection: RealtimeStatus; offline: boolean };

const PLAYER_PATCH_DELAY_MS = 400;

export function sanitizeCampaign(raw: CampaignState): CampaignState {
  return sanitizeCampaignForPlayer(raw);
}

const LOCAL_STATE_PREFIX = 'valgris-hub:campaign:v1:';
const LOCAL_CHANNEL_NAME = 'valgris-hub-local-sync-v1';

function readLocalCampaign(slug: string): CampaignState | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_STATE_PREFIX}${slug}`);
    if (!raw) return null;
    return JSON.parse(raw) as CampaignState;
  } catch {
    return null;
  }
}

function writeLocalCampaign(slug: string, data: CampaignState): void {
  try {
    localStorage.setItem(`${LOCAL_STATE_PREFIX}${slug}`, JSON.stringify(data));
  } catch {
    // Quota cheia ou modo privado
  }
  if (typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel(LOCAL_CHANNEL_NAME);
    ch.postMessage({ type: 'campaign-updated', slug, data });
    ch.close();
  }
}

export interface CampaignContextValue {
  /** Estado visível atual (já sanitizado para Jogador ou DM em modo prévia) */
  state: CampaignState;
  /** Estado bruto completo (apenas preenchido quando DM; igual a `state` para Jogador) */
  rawState: CampaignState;
  session: AuthSession;
  isDm: boolean;
  effectiveRole: UserRole;
  loading: boolean;
  saving: boolean;
  /** Sincronização: Modo Local, ou gravação + conexão Realtime no Supabase */
  sync: SyncIndicator;
  notice: string | null;
  error: string | null;
  updateCampaign: (updater: (prev: CampaignState) => CampaignState) => Promise<void>;
  updatePlayerSheet: (sheetId: string, patch: PlayerSheetPatch) => Promise<void>;
  appendRoll: (entry: RollResult) => Promise<void>;
  publishToSupabase: (desiredSlug?: string) => Promise<{ slug: string; gmSecret: string }>;
  resetFromVaultSnapshot: () => Promise<void>;
  switchToDm: (gmSecret: string) => Promise<boolean>;
  switchToPlayer: (sheetId: string | null, pin?: string | null) => Promise<boolean>;
  togglePreviewAsPlayer: () => void;
  setPlayerPin: (sheetId: string, pin: string) => Promise<void>;
  dismissNotice: () => void;
}

const CampaignContext = createContext<CampaignContextValue | null>(null);

export const CampaignProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession>(() => createInitialAuthSession());
  const [rawState, setRawState] = useState<CampaignState>(() =>
    createInitialCampaignState(session.slug)
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [connection, setConnection] = useState<RealtimeStatus>('connecting');
  const [offline, setOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );
  const gmQueueRef = useRef<GmSyncQueue | null>(null);
  const playerPatchesRef = useRef<Map<string, PlayerSheetPatch>>(new Map());
  const playerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rawStateRef = useRef<CampaignState>(rawState);
  rawStateRef.current = rawState;

  const sessionRef = useRef<AuthSession>(session);
  sessionRef.current = session;

  // Carregamento inicial (Supabase com fallback automático para Modo Local)
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setLoading(true);
      setError(null);

      const cur = sessionRef.current;

      if (isSupabaseConfigured && cur.mode === 'supabase') {
        try {
          if (cur.role === 'dm' && cur.gmSecret) {
            const gmData = await getGmCampaignRemote(cur.slug, cur.gmSecret);
            if (!cancelled && gmData) {
              setRawState(gmData);
              setLoading(false);
              return;
            }
          }

          const pubData = await getPublicCampaignRemote(cur.slug);
          if (!cancelled && pubData) {
            setRawState(pubData);
            if (cur.role === 'dm') {
              const downgraded: AuthSession = {
                ...cur,
                role: 'player',
                gmSecret: null,
                previewAsPlayer: false,
              };
              setSession(downgraded);
              saveAuthSession(downgraded);
              setNotice('Chave de Mestre inválida na nuvem; sessão aberta como Jogador.');
            }
            setLoading(false);
            return;
          }

          // Campanha ainda não publicada no Supabase -> fallback transparente para Modo Local
          if (!cancelled) {
            const localSecret = getOrCreateLocalGmSecret(cur.slug);
            const localData = readLocalCampaign(cur.slug) ?? createInitialCampaignState(cur.slug);
            writeLocalCampaign(cur.slug, localData);
            const isLocalDm = cur.role === 'dm' || !cur.playerSheetId;
            const nextSession: AuthSession = {
              ...cur,
              mode: 'local',
              role: isLocalDm ? 'dm' : 'player',
              gmSecret: isLocalDm ? localSecret : null,
            };
            setSession(nextSession);
            saveAuthSession(nextSession);
            setRawState(isLocalDm ? localData : sanitizeCampaign(localData));
            setNotice(
              'Campanha ainda não publicada no Supabase — rodando em Modo Local. Use "Acesso & Links" para publicar.'
            );
            setLoading(false);
            return;
          }
        } catch (err) {
          if (!cancelled) {
            setNotice(
              `Falha ao conectar ao Supabase (${err instanceof Error ? err.message : 'erro desconhecido'}). Operando em Modo Local.`
            );
          }
        }
      }

      // Modo Local
      const stored = readLocalCampaign(cur.slug);
      const initial = stored ?? createInitialCampaignState(cur.slug);
      if (!stored) {
        writeLocalCampaign(cur.slug, initial);
      }

      if (!cancelled) {
        const localSecret = getOrCreateLocalGmSecret(cur.slug);
        const validDm =
          cur.role === 'dm' && (!cur.gmSecret || cur.gmSecret === localSecret);
        const nextSession: AuthSession = validDm
          ? { ...cur, role: 'dm', gmSecret: localSecret, mode: 'local' }
          : { ...cur, role: 'player', gmSecret: null, mode: 'local' };

        setSession(nextSession);
        saveAuthSession(nextSession);
        setRawState(validDm ? initial : sanitizeCampaign(initial));
        setLoading(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [session.slug]);

  // Assinatura em tempo real (Supabase Realtime ou BroadcastChannel local)
  useEffect(() => {
    const cur = session;
    if (cur.mode === 'supabase' && isSupabaseConfigured) {
      return subscribePublicCampaignRemote(
        cur.slug,
        (nextPublic) => {
          if (sessionRef.current.role === 'dm') {
            // O mestre usa o aviso só como gatilho: relê o estado completo e reaplica o que está pendente
            void gmQueueRef.current?.remoteChanged(getRevision(nextPublic));
          } else if (
            playerPatchesRef.current.size === 0 &&
            getRevision(nextPublic) >= getRevision(rawStateRef.current)
          ) {
            setRawState(nextPublic);
          }
        },
        setConnection
      );
    }

    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(LOCAL_CHANNEL_NAME);
    ch.onmessage = (event) => {
      const msg = event.data as { type?: string; slug?: string; data?: CampaignState };
      if (msg?.type === 'campaign-updated' && msg.slug === cur.slug && msg.data) {
        setRawState(cur.role === 'dm' ? msg.data : sanitizeCampaign(msg.data));
      }
    };
    return () => ch.close();
    // Lê a sessão atual por `cur`; só reabre o canal quando campanha, papel ou modo mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.slug, session.role, session.mode]);

  // Fila de gravação do mestre no Supabase (agrupa cliques e resolve conflito com os jogadores)
  useEffect(() => {
    if (loading || session.mode !== 'supabase' || session.role !== 'dm' || !session.gmSecret) {
      gmQueueRef.current = null;
      return;
    }
    const { slug, gmSecret } = session;
    const queue = new GmSyncQueue(rawStateRef.current, {
      save: (state, baseRevision) => upsertGmCampaignRemote(slug, gmSecret, state, baseRevision),
      fetchLatest: () => getGmCampaignRemote(slug, gmSecret),
      onState: (state) => {
        rawStateRef.current = state;
        setRawState(state);
      },
      onStatus: (status) => {
        setSaveStatus(status);
        if (status === 'saved') setError(null);
      },
      onError: setError,
    });
    gmQueueRef.current = queue;
    setSaveStatus('saved');
    return () => {
      void queue.flushNow().finally(() => queue.dispose());
      if (gmQueueRef.current === queue) gmQueueRef.current = null;
    };
    // A fila depende só destes campos; recriá-la a cada mudança da sessão perderia edições pendentes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, session.mode, session.role, session.slug, session.gmSecret]);

  const flushPlayerPatches = useCallback(async () => {
    if (playerTimerRef.current) {
      clearTimeout(playerTimerRef.current);
      playerTimerRef.current = null;
    }
    const cur = sessionRef.current;
    const batch = [...playerPatchesRef.current.entries()];
    playerPatchesRef.current.clear();
    if (batch.length === 0) return;

    setSaveStatus('saving');
    try {
      for (const [sheetId, patch] of batch) {
        const nextPublic = await updatePlayerSheetRemote(cur.slug, sheetId, cur.playerPin ?? '', patch);
        if (nextPublic && playerPatchesRef.current.size === 0) {
          // Só adota a resposta do servidor se não houver cliques mais novos esperando
          rawStateRef.current = nextPublic;
          setRawState(nextPublic);
        }
      }
      setSaveStatus(playerPatchesRef.current.size > 0 ? 'pending' : 'saved');
    } catch (err) {
      setSaveStatus('error');
      setError(err instanceof Error ? err.message : 'Erro ao atualizar ficha.');
    }
  }, []);

  // Sem internet e saída da página: mostra o aviso e grava o que estiver pendente antes de sair
  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    const flushAll = () => {
      void gmQueueRef.current?.flushNow();
      void flushPlayerPatches();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushAll();
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    window.addEventListener('pagehide', flushAll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('pagehide', flushAll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [flushPlayerPatches]);

  const updateCampaign = useCallback(async (updater: (prev: CampaignState) => CampaignState) => {
    const cur = sessionRef.current;
    if (cur.role !== 'dm') {
      setError('Apenas o Mestre pode alterar o estado global da campanha.');
      return;
    }

    const queue = gmQueueRef.current;
    if (cur.mode === 'supabase' && queue) {
      queue.enqueue((prev) => ({
        ...updater(prev),
        meta: { ...prev.meta, updatedAt: new Date().toISOString() },
      }));
      return;
    }

    const next: CampaignState = {
      ...updater(rawStateRef.current),
      meta: {
        ...rawStateRef.current.meta,
        updatedAt: new Date().toISOString(),
      },
    };
    rawStateRef.current = next;
    setRawState(next);
    setSaving(true);
    setError(null);

    try {
      writeLocalCampaign(cur.slug, next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar campanha.');
    } finally {
      setSaving(false);
    }
  }, []);

  const updatePlayerSheet = useCallback(async (sheetId: string, patch: PlayerSheetPatch) => {
    const cur = sessionRef.current;

    // Se DM, aplica e salva estado completo normalmente
    if (cur.role === 'dm') {
      await updateCampaign((prev) => ({
        ...prev,
        sheets: prev.sheets.map((s) => (s.id === sheetId ? applyPlayerSheetPatch(s, patch) : s)),
      }));
      return;
    }

    // Se Jogador, só pode editar a própria ficha vinculada
    if (cur.playerSheetId && cur.playerSheetId !== sheetId) {
      setError('Você só pode editar a ficha vinculada ao seu acesso.');
      return;
    }

    if (cur.mode === 'supabase') {
      // Aplica na hora na tela e junta os cliques seguidos num envio só
      setRawState((prev) => {
        const updated: CampaignState = {
          ...prev,
          sheets: prev.sheets.map((sh) => (sh.id === sheetId ? applyPlayerSheetPatch(sh, patch) : sh)),
        };
        rawStateRef.current = updated;
        return updated;
      });
      playerPatchesRef.current.set(
        sheetId,
        mergePlayerPatches(playerPatchesRef.current.get(sheetId), patch)
      );
      setSaveStatus('pending');
      if (playerTimerRef.current) clearTimeout(playerTimerRef.current);
      playerTimerRef.current = setTimeout(() => void flushPlayerPatches(), PLAYER_PATCH_DELAY_MS);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const fullLocal = readLocalCampaign(cur.slug) ?? rawStateRef.current;
      const pins = fullLocal.dm?.playerPins ?? {};
      if (!validateLocalPlayerPin(sheetId, cur.playerPin, pins)) {
        throw new Error('PIN inválido para editar esta ficha.');
      }
      const updatedFull: CampaignState = {
        ...fullLocal,
        meta: { ...fullLocal.meta, updatedAt: new Date().toISOString() },
        sheets: fullLocal.sheets.map((s) =>
          s.id === sheetId ? applyPlayerSheetPatch(s, patch) : s
        ),
      };
      writeLocalCampaign(cur.slug, updatedFull);
      const sanitized = sanitizeCampaign(updatedFull);
      rawStateRef.current = sanitized;
      setRawState(sanitized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar ficha.');
    } finally {
      setSaving(false);
    }
  }, [updateCampaign, flushPlayerPatches]);

  const appendRoll = useCallback(async (entry: RollResult) => {
    const cur = sessionRef.current;

    if (cur.role === 'dm') {
      await updateCampaign((prev) => ({
        ...prev,
        rollHistory: [entry, ...prev.rollHistory].slice(0, 80),
      }));
      return;
    }

    const publicEntry = sanitizePublicRollEntry(entry);
    setRawState((prev) => ({
      ...prev,
      rollHistory: [publicEntry, ...prev.rollHistory].slice(0, 100),
    }));

    try {
      if (cur.mode === 'supabase') {
        await appendRollLogRemote(cur.slug, publicEntry, cur.playerSheetId, cur.playerPin);
      } else {
        const fullLocal = readLocalCampaign(cur.slug);
        if (fullLocal) {
          const updated: CampaignState = {
            ...fullLocal,
            rollHistory: [publicEntry, ...fullLocal.rollHistory].slice(0, 80),
          };
          writeLocalCampaign(cur.slug, updated);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar rolagem.');
    }
  }, [updateCampaign]);

  const publishToSupabase = useCallback(async (desiredSlug?: string) => {
    const cur = sessionRef.current;
    if (IS_PUBLIC_BUILD && cur.mode !== 'supabase') {
      // O build publicado só tem a semente pública: publicar daqui apagaria ameaças, desafios e segredos.
      throw new Error(
        'Publique pela versão local (npm run dev), que tem os dados completos do mestre. Este endereço só tem a parte pública.'
      );
    }
    const slug = (desiredSlug || cur.slug || 'franca-medieval')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || 'franca-medieval';

    const payload: CampaignState = {
      ...rawStateRef.current,
      meta: { ...rawStateRef.current.meta, slug, updatedAt: new Date().toISOString() },
    };

    const { slug: finalSlug, gmSecret } = await createCampaignRemote(slug, payload);
    const nextSession: AuthSession = {
      role: 'dm',
      slug: finalSlug,
      gmSecret,
      playerSheetId: null,
      playerPin: null,
      previewAsPlayer: false,
      mode: 'supabase',
    };
    setSession(nextSession);
    saveAuthSession(nextSession);
    setRawState(payload);
    setNotice(`Campanha "${finalSlug}" publicada no Supabase! Salve seu link de Mestre.`);
    return { slug: finalSlug, gmSecret };
  }, []);

  const resetFromVaultSnapshot = useCallback(async () => {
    const snap = getLoadedVaultSnapshot();
    if (!snap) {
      setNotice(
        IS_PUBLIC_BUILD
          ? 'O endereço publicado não traz o vault. Recarregue pela versão local (npm run dev) e publique de lá.'
          : 'Nenhum snapshot do vault encontrado ainda. Rode `npm run sync:vault`.'
      );
      return;
    }
    await updateCampaign((prev) => ({
      ...prev,
      meta: { ...prev.meta, vaultSyncedAt: snap.generatedAt },
      resources: structuredClone(snap.resources),
      sheets: structuredClone(snap.sheets),
      cards: structuredClone(snap.cards),
      castle: structuredClone(snap.castle),
      dm: prev.dm
        ? {
            ...prev.dm,
            threats: structuredClone(snap.threats),
            challenges: structuredClone(snap.challenges),
          }
        : null,
    }));
    setNotice('Dados recarregados a partir do último snapshot do Obsidian.');
  }, [updateCampaign]);

  const switchToDm = useCallback(async (gmSecretInput: string): Promise<boolean> => {
    const cur = sessionRef.current;
    const cleaned = gmSecretInput.trim();
    if (!cleaned) return false;

    if (cur.mode === 'supabase' && isSupabaseConfigured) {
      const gmData = await getGmCampaignRemote(cur.slug, cleaned);
      if (!gmData) {
        setError('Chave secreta de Mestre inválida.');
        return false;
      }
      const next: AuthSession = {
        ...cur,
        role: 'dm',
        gmSecret: cleaned,
        playerSheetId: null,
        playerPin: null,
        previewAsPlayer: false,
      };
      setSession(next);
      saveAuthSession(next);
      setRawState(gmData);
      setError(null);
      return true;
    }

    const expected = getOrCreateLocalGmSecret(cur.slug);
    if (cleaned !== expected) {
      setError(`Chave local inválida (esperada: "${expected}").`);
      return false;
    }
    const fullLocal = readLocalCampaign(cur.slug) ?? createInitialCampaignState(cur.slug);
    const next: AuthSession = {
      ...cur,
      role: 'dm',
      gmSecret: expected,
      playerSheetId: null,
      playerPin: null,
      previewAsPlayer: false,
      mode: 'local',
    };
    setSession(next);
    saveAuthSession(next);
    setRawState(fullLocal);
    setError(null);
    return true;
  }, []);

  const switchToPlayer = useCallback(
    async (sheetId: string | null, pin: string | null = null): Promise<boolean> => {
      const cur = sessionRef.current;
      if (sheetId) {
        if (cur.mode === 'supabase' && isSupabaseConfigured) {
          const result = await verifyPlayerPinRemote(cur.slug, sheetId, pin ?? '');
          if (result !== 'ok') {
            setError(PIN_ERROR_MESSAGES[result]);
            return false;
          }
        } else {
          const fullLocal = readLocalCampaign(cur.slug) ?? rawStateRef.current;
          const pins = fullLocal.dm?.playerPins ?? {};
          if (!validateLocalPlayerPin(sheetId, pin, pins)) {
            setError('PIN incorreto para este personagem.');
            return false;
          }
        }
      }

      const next: AuthSession = {
        ...cur,
        role: 'player',
        gmSecret: null,
        playerSheetId: sheetId,
        playerPin: pin,
        previewAsPlayer: false,
      };
      setSession(next);
      saveAuthSession(next);
      setRawState((prev) => sanitizeCampaign(prev));
      setError(null);
      return true;
    },
    []
  );

  const togglePreviewAsPlayer = useCallback(() => {
    setSession((prev) => {
      if (prev.role !== 'dm') return prev;
      const next = { ...prev, previewAsPlayer: !prev.previewAsPlayer };
      saveAuthSession(next);
      return next;
    });
  }, []);

  const setPlayerPin = useCallback(
    async (sheetId: string, pin: string) => {
      await updateCampaign((prev) => ({
        ...prev,
        dm: prev.dm
          ? {
              ...prev.dm,
              playerPins: {
                ...prev.dm.playerPins,
                [sheetId]: pin.trim(),
              },
            }
          : null,
      }));
    },
    [updateCampaign]
  );

  const dismissNotice = useCallback(() => {
    setNotice(null);
    setError(null);
  }, []);

  const isDm = session.role === 'dm';
  const effectiveRole: UserRole = isDm && !session.previewAsPlayer ? 'dm' : 'player';

  const sync = useMemo<SyncIndicator>(
    () =>
      session.mode === 'supabase'
        ? { kind: 'online', save: saveStatus, connection, offline }
        : { kind: 'local' },
    [session.mode, saveStatus, connection, offline]
  );
  const anySaving = saving || saveStatus === 'saving' || saveStatus === 'pending';

  const visibleState = useMemo(() => {
    if (effectiveRole === 'dm') return rawState;
    return sanitizeCampaign(rawState);
  }, [rawState, effectiveRole]);

  const value = useMemo<CampaignContextValue>(
    () => ({
      state: visibleState,
      rawState,
      session,
      isDm,
      effectiveRole,
      loading,
      saving: anySaving,
      sync,
      notice,
      error,
      updateCampaign,
      updatePlayerSheet,
      appendRoll,
      publishToSupabase,
      resetFromVaultSnapshot,
      switchToDm,
      switchToPlayer,
      togglePreviewAsPlayer,
      setPlayerPin,
      dismissNotice,
    }),
    [
      visibleState,
      rawState,
      session,
      isDm,
      effectiveRole,
      loading,
      anySaving,
      sync,
      notice,
      error,
      updateCampaign,
      updatePlayerSheet,
      appendRoll,
      publishToSupabase,
      resetFromVaultSnapshot,
      switchToDm,
      switchToPlayer,
      togglePreviewAsPlayer,
      setPlayerPin,
      dismissNotice,
    ]
  );

  return React.createElement(CampaignContext.Provider, { value }, children);
};

export function useCampaign(): CampaignContextValue {
  const ctx = useContext(CampaignContext);
  if (!ctx) {
    throw new Error('useCampaign deve ser usado dentro de <CampaignProvider>.');
  }
  return ctx;
}
