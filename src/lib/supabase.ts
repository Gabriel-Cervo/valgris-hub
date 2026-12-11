import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  BlindRollResult,
  CampaignState,
  PlayerSheetPatch,
  PlayerWhisper,
  PlayerWhisperKind,
  RollResult,
  SyncMode,
} from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
/** Opcional: só é necessária para publicar uma segunda campanha (ver `create_campaign` no schema). */
const SUPABASE_CREATION_KEY = import.meta.env.VITE_SUPABASE_CREATION_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// O SDK do Supabase só é baixado quando o ambiente está configurado (o Modo Local não paga esse peso)
let clientPromise: Promise<SupabaseClient | null> | null = null;

function getSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!)
    );
  }
  return clientPromise;
}

export function getDefaultSyncMode(): SyncMode {
  return isSupabaseConfigured ? 'supabase' : 'local';
}

/** O banco mudou desde a última leitura do mestre: recarregar e reaplicar as edições pendentes. */
export class RevisionConflictError extends Error {
  constructor() {
    super('A campanha mudou no servidor desde a última leitura.');
    this.name = 'RevisionConflictError';
  }
}

/** Resultado da checagem de PIN no servidor (com limite de tentativas). */
export type PinCheckResult = 'ok' | 'invalid' | 'locked' | 'not_found';

export const PIN_ERROR_MESSAGES: Record<Exclude<PinCheckResult, 'ok'>, string> = {
  invalid: 'PIN incorreto para este personagem.',
  locked: 'Muitas tentativas erradas. Espere 5 minutos e tente de novo.',
  not_found: 'Personagem não encontrado nesta campanha.',
};

export function getRevision(state: CampaignState | null | undefined): number {
  return state?.meta?.revision ?? 0;
}

export async function createCampaignRemote(
  slug: string,
  data: CampaignState
): Promise<{ slug: string; gmSecret: string }> {
  const supabase = await getSupabase();
  if (!supabase) {
    throw new Error('Supabase não configurado neste ambiente.');
  }
  const { data: rows, error } = await supabase.rpc('create_campaign', {
    p_slug: slug,
    p_data: data,
    p_creation_key: SUPABASE_CREATION_KEY ?? null,
  });
  if (error) throw error;
  const row = Array.isArray(rows) ? rows[0] : rows;
  if (!row?.slug || !row?.gm_secret) {
    throw new Error('Resposta inválida ao criar campanha no Supabase.');
  }
  return {
    slug: row.slug as string,
    gmSecret: row.gm_secret as string,
  };
}

export async function getGmCampaignRemote(
  slug: string,
  gmSecret: string
): Promise<CampaignState | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_gm_campaign', {
    p_slug: slug,
    p_gm_secret: gmSecret,
  });
  if (error || !data) return null;
  return data as CampaignState;
}

export async function getPublicCampaignRemote(slug: string): Promise<CampaignState | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data: row, error } = await supabase
    .from('campaigns_public')
    .select('data')
    .eq('slug', slug)
    .maybeSingle();
  if (error || !row?.data) return null;
  return row.data as CampaignState;
}

/**
 * Grava o estado completo do mestre. `baseRevision` é a versão sobre a qual as edições foram feitas:
 * se o banco já estiver em outra versão (um jogador mudou a ficha), lança `RevisionConflictError`.
 * Devolve a nova versão gravada.
 */
export async function upsertGmCampaignRemote(
  slug: string,
  gmSecret: string,
  data: CampaignState,
  baseRevision: number
): Promise<number> {
  const supabase = await getSupabase();
  if (!supabase) return baseRevision;
  const { data: revision, error } = await supabase.rpc('upsert_gm_campaign', {
    p_slug: slug,
    p_gm_secret: gmSecret,
    p_data: data,
    p_base_revision: baseRevision,
  });
  if (error) {
    if (error.message?.includes('conflito_de_versao')) throw new RevisionConflictError();
    throw error;
  }
  return Number(revision ?? baseRevision + 1);
}

export async function verifyPlayerPinRemote(
  slug: string,
  sheetId: string,
  pin: string
): Promise<PinCheckResult> {
  const supabase = await getSupabase();
  if (!supabase) return 'ok';
  const { data, error } = await supabase.rpc('verify_player_pin', {
    p_slug: slug,
    p_sheet_id: sheetId,
    p_pin: pin,
  });
  if (error) return 'invalid';
  return (data as PinCheckResult) ?? 'invalid';
}

export async function updatePlayerSheetRemote(
  slug: string,
  sheetId: string,
  pin: string,
  patch: PlayerSheetPatch
): Promise<CampaignState | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('update_player_sheet_state', {
    p_slug: slug,
    p_sheet_id: sheetId,
    p_pin: pin,
    p_patch: patch,
  });
  if (error) throw error;
  const result = data as (CampaignState & { error?: undefined }) | { error: string } | null;
  if (result && 'error' in result && typeof result.error === 'string') {
    throw new Error(result.error);
  }
  return (result as CampaignState | null) ?? null;
}

export async function appendRollLogRemote(
  slug: string,
  entry: RollResult,
  sheetId: string | null,
  pin: string | null
): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase) return;
  const { data, error } = await supabase.rpc('append_roll_log', {
    p_slug: slug,
    p_entry: entry,
    p_sheet_id: sheetId,
    p_pin: pin ?? '',
  });
  if (error) throw error;
  if (data === false) throw new Error('Rolagem recusada: PIN inválido ou personagem não vinculado.');
}

export interface SendWhisperInput {
  targetSheetId: string;
  kind: PlayerWhisperKind;
  text: string;
  skillHint?: string;
  attrHint?: string;
}

export async function sendPlayerWhisperRemote(
  slug: string,
  gmSecret: string,
  input: SendWhisperInput
): Promise<PlayerWhisper | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('send_player_whisper', {
    p_slug: slug,
    p_gm_secret: gmSecret,
    p_target_sheet_id: input.targetSheetId,
    p_kind: input.kind,
    p_text: input.text,
    p_skill_hint: input.skillHint ?? null,
    p_attr_hint: input.attrHint ?? null,
  });
  if (error) throw error;
  return (data as PlayerWhisper | null) ?? null;
}

export async function getDmWhispersRemote(
  slug: string,
  gmSecret: string
): Promise<PlayerWhisper[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('get_dm_whispers', {
    p_slug: slug,
    p_gm_secret: gmSecret,
  });
  if (error || !Array.isArray(data)) return [];
  return data as PlayerWhisper[];
}

export async function getPlayerWhispersRemote(
  slug: string,
  sheetId: string,
  pin: string | null
): Promise<PlayerWhisper[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('get_player_whispers', {
    p_slug: slug,
    p_sheet_id: sheetId,
    p_pin: pin ?? null,
  });
  if (error || !Array.isArray(data)) return [];
  return data as PlayerWhisper[];
}

export async function resolvePlayerWhisperRemote(
  slug: string,
  sheetId: string,
  pin: string | null,
  whisperId: string,
  blindRoll: BlindRollResult | null = null
): Promise<boolean> {
  const supabase = await getSupabase();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('resolve_player_whisper', {
    p_slug: slug,
    p_sheet_id: sheetId,
    p_pin: pin ?? '',
    p_whisper_id: whisperId,
    p_blind_roll: blindRoll,
  });
  if (error) throw error;
  return data === true;
}

/** Estado da conexão Realtime, para o indicador da barra superior. */
export type RealtimeStatus = 'connecting' | 'connected' | 'disconnected';

/**
 * Escuta a versão pública (sanitizada) da campanha. Jogadores usam o próprio conteúdo;
 * o mestre usa só como sinal de que algo mudou e então relê o estado completo pela RPC.
 */
export function subscribePublicCampaignRemote(
  slug: string,
  onUpdate: (data: CampaignState) => void,
  onStatus?: (status: RealtimeStatus) => void
): () => void {
  if (!isSupabaseConfigured) return () => {};
  let cancelled = false;
  let cleanup: (() => void) | null = null;
  onStatus?.('connecting');

  void getSupabase().then((supabase) => {
    if (!supabase || cancelled) return;
    const channel = supabase
      .channel(`valgris-campaign-${slug}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'campaigns_public',
          filter: `slug=eq.${slug}`,
        },
        (payload) => {
          const row = payload.new as { data?: CampaignState } | null;
          if (row?.data) {
            onUpdate(row.data);
          }
        }
      )
      .subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') onStatus?.('connected');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatus?.('disconnected');
        }
      });
    cleanup = () => {
      void supabase.removeChannel(channel);
    };
  });

  return () => {
    cancelled = true;
    cleanup?.();
  };
}
