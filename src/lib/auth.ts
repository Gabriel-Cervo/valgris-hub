import type { AuthSession, CharacterSheet, SyncMode } from '../types';
import { getDefaultSyncMode } from './supabase';

export const DEFAULT_CAMPAIGN_SLUG = 'franca-medieval';

const LOCAL_SECRET_PREFIX = 'valgris-hub:gm-secret:';
const SESSION_STORAGE_KEY = 'valgris-hub:auth-session:v1';

export interface ParsedAccessParams {
  slug: string;
  gmSecret: string | null;
  sheetId: string | null;
  pin: string | null;
  forcedPlayer: boolean;
}

export function parseAccessFromUrl(loc: Location = window.location): ParsedAccessParams {
  const pathMatch = loc.pathname.match(/^\/c\/([a-zA-Z0-9_-]+)/);
  const params = new URLSearchParams(loc.search);
  const slug = pathMatch?.[1] || params.get('c') || DEFAULT_CAMPAIGN_SLUG;
  const gmSecret = params.get('gm');
  const sheetId = params.get('sheet');
  const pin = params.get('pin');
  const forcedPlayer = params.get('view') === 'player' || Boolean(sheetId);

  return {
    slug,
    gmSecret,
    sheetId,
    pin,
    forcedPlayer,
  };
}

function generateLocalSecret(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(10);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `valgris-${Date.now().toString(36)}`;
}

export function getOrCreateLocalGmSecret(slug: string): string {
  const key = `${LOCAL_SECRET_PREFIX}${slug}`;
  try {
    let existing = localStorage.getItem(key);
    if (!existing) {
      existing = slug === DEFAULT_CAMPAIGN_SLUG ? 'valgris-mestre' : generateLocalSecret();
      localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'valgris-mestre';
  }
}

export function saveAuthSession(session: AuthSession): void {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignora storage indisponível
  }
}

export function loadSavedAuthSession(slug: string): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed.slug !== slug) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedAuthSession(): void {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignora
  }
}

export function createInitialAuthSession(): AuthSession {
  const parsed = parseAccessFromUrl();
  const mode = getDefaultSyncMode();

  // URL explícita sempre vence sessão salva
  if (parsed.gmSecret) {
    return {
      role: 'dm',
      slug: parsed.slug,
      gmSecret: parsed.gmSecret,
      playerSheetId: null,
      playerPin: null,
      previewAsPlayer: false,
      mode,
    };
  }

  if (parsed.forcedPlayer) {
    return {
      role: 'player',
      slug: parsed.slug,
      gmSecret: null,
      playerSheetId: parsed.sheetId,
      playerPin: parsed.pin,
      previewAsPlayer: false,
      mode,
    };
  }

  const saved = loadSavedAuthSession(parsed.slug);
  if (saved) {
    return { ...saved, mode };
  }

  // Em Modo Local sem parâmetros, abre direto como DM para agilizar o primeiro uso
  if (mode === 'local') {
    return {
      role: 'dm',
      slug: parsed.slug,
      gmSecret: getOrCreateLocalGmSecret(parsed.slug),
      playerSheetId: null,
      playerPin: null,
      previewAsPlayer: false,
      mode: 'local',
    };
  }

  // Em Supabase sem chave DM na URL, entra com segurança como Jogador
  return {
    role: 'player',
    slug: parsed.slug,
    gmSecret: null,
    playerSheetId: null,
    playerPin: null,
    previewAsPlayer: false,
    mode: 'supabase',
  };
}

export interface CampaignShareLinks {
  gmUrl: string;
  generalPlayerUrl: string;
  playerLinks: {
    sheetId: string;
    name: string;
    playerName?: string;
    hasPin: boolean;
    url: string;
  }[];
}

export function buildCampaignLinks(
  slug: string,
  gmSecret: string | null,
  sheets: CharacterSheet[],
  playerPins: Record<string, string>,
  mode: SyncMode
): CampaignShareLinks {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const basePath = slug === DEFAULT_CAMPAIGN_SLUG ? `${origin}/` : `${origin}/c/${slug}`;

  const gmUrl = gmSecret ? `${basePath}?gm=${encodeURIComponent(gmSecret)}` : basePath;
  const generalPlayerUrl =
    mode === 'local' ? `${basePath}?view=player` : basePath;

  const playerLinks = sheets.map((sheet) => {
    const pin = playerPins[sheet.id]?.trim() || '';
    const params = new URLSearchParams();
    params.set('view', 'player');
    params.set('sheet', sheet.id);
    if (pin) params.set('pin', pin);
    return {
      sheetId: sheet.id,
      name: sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name,
      playerName: sheet.playerName,
      hasPin: Boolean(pin),
      url: `${basePath}?${params.toString()}`,
    };
  });

  return {
    gmUrl,
    generalPlayerUrl,
    playerLinks,
  };
}

export function validateLocalPlayerPin(
  sheetId: string,
  providedPin: string | null,
  playerPins: Record<string, string>
): boolean {
  const configured = (playerPins[sheetId] ?? '').trim();
  if (!configured) return true;
  return (providedPin ?? '').trim() === configured;
}
