import { reviseItems } from './item-catalog';
import { upgradeCastle } from './castle-layout';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AuthSession,
  BlindRollResult,
  CampaignState,
  PlayerSheetPatch,
  PlayerWhisper,
  RollResult,
  SessionFeedback,
  UserRole,
} from '../types';
import {
  createInitialAuthSession,
  isWelcomePending,
  getOrCreateLocalGmSecret,
  saveAuthSession,
} from './auth';
import {
  applyPlayerStatePatch,
  applyPlayerSheetPatch,
  filterWhispersForPlayer,
  sanitizeCampaignForPlayer,
  sanitizePublicRollEntry,
} from './sanitize';
import { withTableCombat } from './display-view';
import { createInitialCampaignState, getLoadedVaultSnapshot } from '@campaign-seed';
import { buildPublicRecap } from './obsidian/chronicle';
import { IS_PUBLIC_BUILD } from './build-flags';
import { getRevision } from './supabase';
import {
  localRepository,
  resolveRepository,
  supabaseRepository,
  type RealtimeStatus,
  type SendWhisperInput,
} from './campaign-repository';
import { isFeedbackWhisper } from './session-feedback';
import { MAX_LOCAL_WHISPERS } from './local-repository';
import { GmSyncQueue, mergePlayerPatches, type SaveStatus } from './gm-sync';
import {
  clearDmCloudCache,
  loadDmCloudCache,
  loadPendingPlayerPatches,
  loadPublicCloudCache,
  saveDmCloudCache,
  savePendingPlayerPatches,
  savePublicCloudCache,
} from './offline-cache';

/** Estado de sincronização mostrado na barra superior. */
export type SyncIndicator =
  | { kind: 'local' }
  | {
      kind: 'online';
      save: SaveStatus;
      connection: RealtimeStatus;
      offline: boolean;
      pendingCount?: number;
    };

const PLAYER_PATCH_DELAY_MS = 400;

export function sanitizeCampaign(raw: CampaignState): CampaignState {
  return sanitizeCampaignForPlayer(raw);
}

/** Parte que muda com o tempo: re-renderiza quem a lê. */
export interface CampaignStateValue {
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
  /** Sussurros visíveis ao papel atual (todos + resultados pro DM; apenas pendentes sem resultado pro PJ alvo) */
  whispers: PlayerWhisper[];
  /** Pedidos e respostas de Estrelas e Desejos (mesmo canal, fora da lista de sussurros) */
  sessionFeedback: PlayerWhisper[];
}

/** Funções com identidade estável durante toda a vida do provider: ler só isto nunca causa re-render. */
export interface CampaignActions {
  sendWhisper: (input: SendWhisperInput) => Promise<PlayerWhisper | null>;
  dismissWhisper: (whisperId: string) => Promise<void>;
  submitBlindRoll: (whisperId: string, blindRoll: BlindRollResult) => Promise<void>;
  /** Envia estrela e desejo; `false` se não gravou (o pedido continua aberto). */
  submitSessionFeedback: (whisperId: string, answer: SessionFeedback) => Promise<boolean>;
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

export type CampaignContextValue = CampaignStateValue & CampaignActions;

const CampaignStateContext = createContext<CampaignStateValue | null>(null);
const CampaignActionsContext = createContext<CampaignActions | null>(null);

export const CampaignProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession>(() => createInitialAuthSession());
  const [loadedState, setRawState] = useState<CampaignState>(() =>
    createInitialCampaignState(session.slug)
  );
  const rawState = useMemo(() => reviseItems(upgradeCastle(loadedState)), [loadedState]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [connection, setConnection] = useState<RealtimeStatus>('connecting');
  const [offline, setOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );
  const gmQueueRef = useRef<GmSyncQueue | null>(null);
  const playerPatchesRef = useRef<Map<string, PlayerSheetPatch>>(new Map());
  const [pendingPatchCount, setPendingPatchCount] = useState<number>(0);
  const playerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [whispers, setWhispers] = useState<PlayerWhisper[]>([]);

  const rawStateRef = useRef<CampaignState>(rawState);
  rawStateRef.current = rawState;

  const sessionRef = useRef<AuthSession>(session);
  sessionRef.current = session;

  const refreshWhispers = useCallback(async () => {
    const cur = sessionRef.current;
    const isPreviewlessDm = cur.role === 'dm' && !cur.previewAsPlayer;
    const isPlayerWithSheet = cur.role === 'player' && cur.playerSheetId;
    if (!isPreviewlessDm && !isPlayerWithSheet) {
      setWhispers([]);
      return;
    }

    try {
      const list = await resolveRepository(cur).listWhispers(cur, rawStateRef.current);
      const now = sessionRef.current;
      if (isPreviewlessDm) {
        if (now.slug === cur.slug && now.role === 'dm') setWhispers(list);
      } else if (now.slug === cur.slug && now.role === 'player' && now.playerSheetId === cur.playerSheetId) {
        setWhispers(filterWhispersForPlayer(list, cur.playerSheetId));
      }
    } catch {
      // Mantém o último estado conhecido em caso de falha transitória
    }
  }, []);

  // Carregamento inicial (Supabase com fallback automático para Modo Local)
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setLoading(true);
      setError(null);

      const cur = sessionRef.current;

      const repo = resolveRepository(cur);
      if (repo.kind === 'supabase') {
        const storedPending = loadPendingPlayerPatches(cur.slug);
        if (storedPending.size > 0 && cur.role === 'player') {
          playerPatchesRef.current = storedPending;
          setPendingPatchCount(storedPending.size);
        }

        const applyPending = (base: CampaignState): CampaignState => {
          let out = base;
          for (const [sid, patch] of playerPatchesRef.current.entries()) {
            out = applyPlayerStatePatch(
              {
                ...out,
                sheets: out.sheets.map((sh) => (sh.id === sid ? applyPlayerSheetPatch(sh, patch) : sh)),
              },
              sid,
              patch
            );
          }
          return out;
        };

        try {
          if (cur.role === 'dm' && cur.gmSecret) {
            const gmData = await repo.readGmCampaign(cur.slug, cur.gmSecret);
            if (!cancelled && gmData) {
              saveDmCloudCache(cur.slug, gmData);
              savePublicCloudCache(cur.slug, gmData);
              setRawState(gmData);
              setLoading(false);
              return;
            }
          }

          const pubData = await repo.readPublicCampaign(cur.slug);
          if (!cancelled && pubData) {
            savePublicCloudCache(cur.slug, pubData);
            const hydrated = cur.role === 'player' ? applyPending(pubData) : pubData;
            setRawState(hydrated);
            if (cur.role === 'dm') {
              clearDmCloudCache(cur.slug);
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
            if (playerPatchesRef.current.size > 0 && navigator.onLine !== false) {
              window.setTimeout(() => void flushPlayerPatchesRef.current(), 250);
            }
            return;
          }

          // Campanha ainda não publicada no Supabase -> fallback transparente para Modo Local
          if (!cancelled) {
            const localSecret = getOrCreateLocalGmSecret(cur.slug);
            const localData = localRepository.ensureCampaign(cur.slug, true);
            const isLocalDm = cur.role === 'dm' || (!cur.playerSheetId && !isWelcomePending());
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
            const cached =
              cur.role === 'dm' && cur.gmSecret
                ? loadDmCloudCache(cur.slug) ?? loadPublicCloudCache(cur.slug)
                : loadPublicCloudCache(cur.slug);
            if (cached) {
              const hydrated = cur.role === 'player' ? applyPending(cached) : cached;
              setRawState(hydrated);
              setOffline(true);
              setNotice(
                'Sem conexão com a nuvem — exibindo última cópia salva no aparelho. Suas mudanças sincronizam quando a rede voltar.'
              );
              setLoading(false);
              return;
            }
            setNotice(
              `Falha ao conectar ao Supabase (${err instanceof Error ? err.message : 'erro desconhecido'}). Operando em Modo Local.`
            );
          }
        }
      }

      // Modo Local
      const initial = localRepository.ensureCampaign(cur.slug);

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

  // Carrega sussurros assim que a sessão e o modo estiverem prontos
  useEffect(() => {
    if (loading) return;
    void refreshWhispers();
  }, [
    loading,
    session.slug,
    session.mode,
    session.role,
    session.gmSecret,
    session.playerSheetId,
    session.playerPin,
    session.previewAsPlayer,
    refreshWhispers,
  ]);

  // Assinatura em tempo real (Supabase Realtime ou BroadcastChannel local)
  useEffect(() => {
    const cur = session;
    return resolveRepository(cur).subscribe(cur.slug, {
      onCampaign: (data, origin) => {
        if (origin === 'full') {
          setRawState(cur.role === 'dm' ? data : sanitizeCampaign(data));
        } else if (sessionRef.current.role === 'dm') {
          // O mestre usa o aviso só como gatilho: relê o estado completo e reaplica o que está pendente
          void gmQueueRef.current?.remoteChanged(getRevision(data));
        } else if (
          playerPatchesRef.current.size === 0 &&
          getRevision(data) >= getRevision(rawStateRef.current)
        ) {
          savePublicCloudCache(cur.slug, data);
          setRawState(data);
        }
      },
      onWhispers: () => void refreshWhispers(),
      onStatus: setConnection,
    });
    // Lê a sessão atual por `cur`; só reabre o canal quando campanha, papel ou modo mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.slug, session.role, session.mode, refreshWhispers]);

  // Fila de gravação do mestre no Supabase (agrupa cliques e resolve conflito com os jogadores)
  useEffect(() => {
    if (loading || session.mode !== 'supabase' || session.role !== 'dm' || !session.gmSecret) {
      gmQueueRef.current = null;
      return;
    }
    const { slug, gmSecret } = session;
    const queue = new GmSyncQueue(rawStateRef.current, {
      save: (state, baseRevision) => supabaseRepository.saveGmCampaign(slug, gmSecret, state, baseRevision),
      fetchLatest: () => supabaseRepository.readGmCampaign(slug, gmSecret),
      onState: (state) => {
        rawStateRef.current = state;
        saveDmCloudCache(slug, state);
        savePublicCloudCache(slug, state);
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
    if (playerPatchesRef.current.size === 0) {
      setPendingPatchCount(0);
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      savePendingPlayerPatches(cur.slug, playerPatchesRef.current);
      setPendingPatchCount(playerPatchesRef.current.size);
      setSaveStatus('pending');
      return;
    }
    const batch = [...playerPatchesRef.current.entries()];
    playerPatchesRef.current.clear();

    setSaveStatus('saving');
    try {
      for (let i = 0; i < batch.length; i++) {
        const [sheetId, patch] = batch[i];
        try {
          const nextPublic = await supabaseRepository.patchPlayerSheet(
            cur.slug,
            sheetId,
            cur.playerPin,
            patch,
            rawStateRef.current
          );
          const rsvp = patch.nextSessionRsvp;
          const saved = nextPublic?.sheets.find((s) => s.id === sheetId)?.nextSessionRsvp;
          if (rsvp && nextPublic && (saved?.at !== rsvp.at || saved.going !== rsvp.going)) {
            // Banco sem a migração de presença ignora o campo em silêncio: avisa em vez de só desfazer o clique
            setError('O servidor ainda não registra presença (falta aplicar a migração no Supabase).');
          }
          if (nextPublic && playerPatchesRef.current.size === 0) {
            // Só adota a resposta do servidor se não houver cliques mais novos esperando
            rawStateRef.current = nextPublic;
            savePublicCloudCache(cur.slug, nextPublic);
            setRawState(nextPublic);
          }
        } catch (itemErr) {
          // Reenfileira este item e os restantes para não perder cliques quando a rede oscilar
          for (let j = i; j < batch.length; j++) {
            const [remId, remPatch] = batch[j];
            const newer = playerPatchesRef.current.get(remId);
            playerPatchesRef.current.set(
              remId,
              newer ? mergePlayerPatches(remPatch, newer) : remPatch
            );
          }
          savePendingPlayerPatches(cur.slug, playerPatchesRef.current);
          setPendingPatchCount(playerPatchesRef.current.size);
          throw itemErr;
        }
      }
      savePendingPlayerPatches(cur.slug, playerPatchesRef.current);
      setPendingPatchCount(playerPatchesRef.current.size);
      setSaveStatus(playerPatchesRef.current.size > 0 ? 'pending' : 'saved');
    } catch (err) {
      setSaveStatus('error');
      setError(err instanceof Error ? err.message : 'Erro ao atualizar ficha.');
    }
  }, []);

  const flushPlayerPatchesRef = useRef(flushPlayerPatches);
  flushPlayerPatchesRef.current = flushPlayerPatches;

  // Sem internet e saída da página: mostra o aviso e grava o que estiver pendente antes de sair
  useEffect(() => {
    const goOnline = () => {
      setOffline(false);
      void gmQueueRef.current?.flushNow();
      void flushPlayerPatches();
    };
    const goOffline = () => setOffline(true);
    const flushAll = () => {
      void gmQueueRef.current?.flushNow();
      void flushPlayerPatches();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushAll();
      } else if (document.visibilityState === 'visible') {
        void refreshWhispers();
      }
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
  }, [flushPlayerPatches, refreshWhispers]);

  const updateCampaign = useCallback(async (updater: (prev: CampaignState) => CampaignState) => {
    const cur = sessionRef.current;
    if (cur.role !== 'dm') {
      setError('Apenas o Mestre pode alterar o estado global da campanha.');
      return;
    }

    const queue = gmQueueRef.current;
    if (resolveRepository(cur).kind === 'supabase' && queue) {
      queue.enqueue((prev) => {
        const out = withTableCombat(updater(prev));
        return { ...out, meta: { ...out.meta, revision: prev.meta.revision, updatedAt: new Date().toISOString() } };
      });
      return;
    }

    const updated = withTableCombat(updater(rawStateRef.current));
    const next: CampaignState = {
      ...updated,
      meta: {
        ...updated.meta,
        updatedAt: new Date().toISOString(),
      },
    };
    rawStateRef.current = next;
    setRawState(next);
    setSaving(true);
    setError(null);

    try {
      // Sem fila (ainda carregando ou sem chave) a gravação cai no Modo Local
      await localRepository.saveGmCampaign(cur.slug, cur.gmSecret ?? '', next, getRevision(next));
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
      await updateCampaign((prev) =>
        applyPlayerStatePatch(
          {
            ...prev,
            sheets: prev.sheets.map((s) => (s.id === sheetId ? applyPlayerSheetPatch(s, patch) : s)),
          },
          sheetId,
          patch
        )
      );
      return;
    }

    // Se Jogador, só pode editar a própria ficha vinculada
    if (cur.playerSheetId && cur.playerSheetId !== sheetId) {
      setError('Você só pode editar a ficha vinculada ao seu acesso.');
      return;
    }

    const repo = resolveRepository(cur);
    if (repo.kind === 'supabase') {
      // Aplica na hora na tela e junta os cliques seguidos num envio só
      setRawState((prev) => {
        const updated: CampaignState = applyPlayerStatePatch(
          {
            ...prev,
            sheets: prev.sheets.map((sh) => (sh.id === sheetId ? applyPlayerSheetPatch(sh, patch) : sh)),
          },
          sheetId,
          patch
        );
        rawStateRef.current = updated;
        return updated;
      });
      playerPatchesRef.current.set(
        sheetId,
        mergePlayerPatches(playerPatchesRef.current.get(sheetId), patch)
      );
      savePendingPlayerPatches(cur.slug, playerPatchesRef.current);
      setPendingPatchCount(playerPatchesRef.current.size);
      savePublicCloudCache(cur.slug, rawStateRef.current);
      setSaveStatus('pending');
      if (playerTimerRef.current) clearTimeout(playerTimerRef.current);
      playerTimerRef.current = setTimeout(() => void flushPlayerPatches(), PLAYER_PATCH_DELAY_MS);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const sanitized = await repo.patchPlayerSheet(
        cur.slug,
        sheetId,
        cur.playerPin,
        patch,
        rawStateRef.current
      );
      if (sanitized) {
        rawStateRef.current = sanitized;
        setRawState(sanitized);
      }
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
      await resolveRepository(cur).appendPlayerRoll(cur, publicEntry);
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

    const { slug: finalSlug, gmSecret } = await supabaseRepository.publishCampaign(slug, payload);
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
      meta: {
        ...prev.meta,
        vaultSyncedAt: snap.generatedAt,
        vaultRecap: buildPublicRecap(snap.timeline ?? []),
      },
      resources: structuredClone(snap.resources),
      sheets: structuredClone(snap.sheets),
      cards: structuredClone(snap.cards),
      castle: structuredClone(snap.castle),
      dm: prev.dm
        ? {
            ...prev.dm,
            threats: structuredClone(snap.threats),
            challenges: structuredClone(snap.challenges),
            npcs: structuredClone(snap.npcs ?? []),
            timeline: structuredClone(snap.timeline ?? []),
          }
        : null,
    }));
    setNotice('Dados recarregados a partir do último snapshot do Obsidian.');
  }, [updateCampaign]);

  const switchToDm = useCallback(async (gmSecretInput: string): Promise<boolean> => {
    const cur = sessionRef.current;
    const cleaned = gmSecretInput.trim();
    if (!cleaned) return false;

    const repo = resolveRepository(cur);
    const unlocked = await repo.unlockGm(cur.slug, cleaned);
    if (!unlocked.ok) {
      setError(unlocked.message);
      return false;
    }
    const next: AuthSession = {
      ...cur,
      role: 'dm',
      gmSecret: cleaned,
      playerSheetId: null,
      playerPin: null,
      previewAsPlayer: false,
      mode: repo.kind,
    };
    setSession(next);
    saveAuthSession(next);
    setRawState(unlocked.state);
    setError(null);
    return true;
  }, []);

  const switchToPlayer = useCallback(
    async (sheetId: string | null, pin: string | null = null): Promise<boolean> => {
      const cur = sessionRef.current;
      if (sheetId) {
        const check = await resolveRepository(cur).verifyPlayerPin(cur.slug, sheetId, pin, rawStateRef.current);
        if (!check.ok) {
          setError(check.message);
          return false;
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
      clearDmCloudCache(cur.slug);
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

  const sendWhisper = useCallback(async (input: SendWhisperInput): Promise<PlayerWhisper | null> => {
    const cur = sessionRef.current;
    if (cur.role !== 'dm') {
      setError('Apenas o Mestre pode enviar sussurros.');
      return null;
    }

    const cleanText = input.text.trim();
    const cleanTarget = input.targetSheetId.trim();
    if (!cleanTarget || !cleanText) {
      setError('Escolha um personagem e informe o texto do sussurro.');
      return null;
    }

    const cleanInput: SendWhisperInput = {
      targetSheetId: cleanTarget,
      kind: input.kind,
      text: cleanText,
      ...(input.skillHint?.trim() ? { skillHint: input.skillHint.trim() } : {}),
      ...(input.attrHint?.trim() ? { attrHint: input.attrHint.trim() } : {}),
    };

    try {
      const { created, list } = await resolveRepository(cur).sendWhisper(cur, cleanInput);
      if (created && !cur.previewAsPlayer) {
        setWhispers(
          list ?? ((prev) => [created, ...prev.filter((w) => w.id !== created.id)].slice(0, MAX_LOCAL_WHISPERS))
        );
      }
      return created;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar sussurro.');
      return null;
    }
  }, []);

  const dismissWhisper = useCallback(async (whisperId: string): Promise<void> => {
    const cur = sessionRef.current;
    if (cur.role !== 'player' || !cur.playerSheetId) return;

    setWhispers((prev) => prev.filter((w) => w.id !== whisperId));

    try {
      await resolveRepository(cur).resolveWhisper(cur, whisperId, null, rawStateRef.current);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao dispensar sussurro.');
    }
  }, []);

  const submitBlindRoll = useCallback(
    async (whisperId: string, blindRoll: BlindRollResult): Promise<void> => {
      const cur = sessionRef.current;
      if (cur.role !== 'player' || !cur.playerSheetId) return;

      // Anti-spoiler: remove o pedido da fila do jogador sem jamais guardar o resultado no estado dele
      setWhispers((prev) => prev.filter((w) => w.id !== whisperId));

      try {
        await resolveRepository(cur).resolveWhisper(cur, whisperId, blindRoll, rawStateRef.current);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao enviar rolagem secreta.');
      }
    },
    []
  );

  const submitSessionFeedback = useCallback(
    async (whisperId: string, answer: SessionFeedback): Promise<boolean> => {
      const cur = sessionRef.current;
      if (cur.role !== 'player' || !cur.playerSheetId) return false;
      try {
        await resolveRepository(cur).resolveWhisper(cur, whisperId, answer, rawStateRef.current);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao enviar estrela e desejo.');
        return false;
      }
      // Só sai da tela depois de gravado, para o texto não se perder sem internet
      setWhispers((prev) => prev.filter((w) => w.id !== whisperId));
      return true;
    },
    []
  );

  const isDm = session.role === 'dm';
  const effectiveRole: UserRole = isDm && !session.previewAsPlayer ? 'dm' : 'player';

  const sync = useMemo<SyncIndicator>(
    () =>
      session.mode === 'supabase'
        ? {
            kind: 'online',
            save: saveStatus,
            connection,
            offline,
            ...(pendingPatchCount > 0 ? { pendingCount: pendingPatchCount } : {}),
          }
        : { kind: 'local' },
    [session.mode, saveStatus, connection, offline, pendingPatchCount]
  );
  const anySaving = saving || saveStatus === 'saving' || saveStatus === 'pending';

  const visibleState = useMemo(() => {
    if (effectiveRole === 'dm') return rawState;
    return sanitizeCampaign(rawState);
  }, [rawState, effectiveRole]);

  const visibleWhispers = useMemo(() => {
    if (effectiveRole === 'dm') return whispers;
    if (!isDm && session.playerSheetId) {
      return filterWhispersForPlayer(whispers, session.playerSheetId);
    }
    return [];
  }, [whispers, effectiveRole, isDm, session.playerSheetId]);

  const stateValue = useMemo<CampaignStateValue>(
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
      whispers: visibleWhispers.filter((w) => !isFeedbackWhisper(w)),
      sessionFeedback: visibleWhispers.filter(isFeedbackWhisper),
    }),
    [visibleState, rawState, session, isDm, effectiveRole, loading, anySaving, sync, notice, error, visibleWhispers]
  );

  // Todas as ações vêm de useCallback com dependências estáveis: o objeto é criado uma única vez
  const actions = useMemo<CampaignActions>(
    () => ({
      sendWhisper,
      dismissWhisper,
      submitBlindRoll,
      submitSessionFeedback,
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
      sendWhisper,
      dismissWhisper,
      submitBlindRoll,
      submitSessionFeedback,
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

  return React.createElement(
    CampaignActionsContext.Provider,
    { value: actions },
    React.createElement(CampaignStateContext.Provider, { value: stateValue }, children)
  );
};

/** Só o estado (re-renderiza a cada mudança dele). */
export function useCampaignState(): CampaignStateValue {
  const ctx = useContext(CampaignStateContext);
  if (!ctx) {
    throw new Error('useCampaignState deve ser usado dentro de <CampaignProvider>.');
  }
  return ctx;
}

/** Só as ações: identidade estável, nunca causa re-render por mudança de estado. */
export function useCampaignActions(): CampaignActions {
  const ctx = useContext(CampaignActionsContext);
  if (!ctx) {
    throw new Error('useCampaignActions deve ser usado dentro de <CampaignProvider>.');
  }
  return ctx;
}

/** Compatível com o formato antigo: estado + ações juntos. Prefira os dois hooks acima. */
export function useCampaign(): CampaignContextValue {
  const stateValue = useCampaignState();
  const actions = useCampaignActions();
  return useMemo(() => ({ ...stateValue, ...actions }), [stateValue, actions]);
}
