import type { SupabaseClient } from '@supabase/supabase-js';
import type { CampaignState, PlayerSheetPatch, RollResult, SyncMode } from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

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

export async function upsertGmCampaignRemote(
  slug: string,
  gmSecret: string,
  data: CampaignState
): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase) return;
  const { error } = await supabase.rpc('upsert_gm_campaign', {
    p_slug: slug,
    p_gm_secret: gmSecret,
    p_data: data,
  });
  if (error) throw error;
}

export async function verifyPlayerPinRemote(
  slug: string,
  sheetId: string,
  pin: string
): Promise<boolean> {
  const supabase = await getSupabase();
  if (!supabase) return true;
  const { data, error } = await supabase.rpc('verify_player_pin', {
    p_slug: slug,
    p_sheet_id: sheetId,
    p_pin: pin,
  });
  if (error) return false;
  return Boolean(data);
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
  return (data as CampaignState | null) ?? null;
}

export async function appendRollLogRemote(slug: string, entry: RollResult): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase) return;
  const { error } = await supabase.rpc('append_roll_log', {
    p_slug: slug,
    p_entry: entry,
  });
  if (error) throw error;
}

export function subscribePublicCampaignRemote(
  slug: string,
  onUpdate: (data: CampaignState) => void
): () => void {
  if (!isSupabaseConfigured) return () => {};
  let cancelled = false;
  let cleanup: (() => void) | null = null;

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
      .subscribe();
    cleanup = () => {
      void supabase.removeChannel(channel);
    };
  });

  return () => {
    cancelled = true;
    cleanup?.();
  };
}
