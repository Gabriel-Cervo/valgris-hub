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
  // Segredos vêm no fragmento (`#gm=…`, `#pin=…`), que o navegador nunca envia ao servidor.
  // A forma antiga na query (`?gm=…`) ainda é aceita para links já distribuídos.
  const hashParams = new URLSearchParams(loc.hash.replace(/^#/, ''));
  const slug = pathMatch?.[1] || params.get('c') || DEFAULT_CAMPAIGN_SLUG;
  const gmSecret = hashParams.get('gm') || params.get('gm');
  const sheetId = params.get('sheet');
  const pin = hashParams.get('pin') || params.get('pin');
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

/**
 * Tira a chave do mestre e o PIN da barra de endereço logo depois de lidos, para não ficarem
 * no histórico nem aparecerem se a tela for projetada ou o endereço copiado.
 * Mantém `view`, `sheet`, `c` e `aba`.
 */
export function scrubSecretsFromUrl(): void {
  if (typeof window === 'undefined' || typeof history === 'undefined') return;
  const url = new URL(window.location.href);
  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
  const hadSecret =
    url.searchParams.has('gm') || url.searchParams.has('pin') || hashParams.has('gm') || hashParams.has('pin');
  if (!hadSecret) return;
  url.searchParams.delete('gm');
  url.searchParams.delete('pin');
  hashParams.delete('gm');
  hashParams.delete('pin');
  const rest = hashParams.toString();
  url.hash = rest ? `#${rest}` : '';
  history.replaceState(history.state, '', url.toString());
}

/**
 * Senha fixa do Mestre na tela de boas-vindas. É só um portão de mesa entre amigos:
 * fica no código publicado. A proteção real dos segredos continua sendo a chave do
 * Mestre (RLS + RPCs no Supabase).
 */
export const DM_PASSWORD = '2001';

const REMEMBER_CHOICE_KEY = 'valgris-hub:welcome-choice:v1';
const REMEMBERED_GM_PREFIX = 'valgris-hub:gm-remembered:';

export interface RememberedChoice {
  slug: string;
  role: 'dm' | 'player';
  sheetId: string | null;
}

export function loadRememberedChoice(slug: string): RememberedChoice | null {
  try {
    const raw = localStorage.getItem(REMEMBER_CHOICE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RememberedChoice;
    if (parsed.slug !== slug || (parsed.role !== 'dm' && parsed.role !== 'player')) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveRememberedChoice(choice: RememberedChoice): void {
  try {
    localStorage.setItem(REMEMBER_CHOICE_KEY, JSON.stringify(choice));
  } catch {
    // Ignora storage indisponível
  }
}

export function clearRememberedChoice(): void {
  try {
    localStorage.removeItem(REMEMBER_CHOICE_KEY);
  } catch {
    // Ignora
  }
}

/** Guarda neste aparelho a chave do Mestre já validada, para a senha curta bastar depois. */
export function rememberGmSecret(slug: string, secret: string): void {
  try {
    localStorage.setItem(`${REMEMBERED_GM_PREFIX}${slug}`, secret);
  } catch {
    // Ignora
  }
}

export function loadRememberedGmSecret(slug: string): string | null {
  try {
    return localStorage.getItem(`${REMEMBERED_GM_PREFIX}${slug}`);
  } catch {
    return null;
  }
}

let welcomePending = false;

/** Verdadeiro quando o app abriu sem papel definido e deve perguntar "Mestre ou Jogador". */
export function isWelcomePending(): boolean {
  return welcomePending;
}

export function markWelcomeResolved(): void {
  welcomePending = false;
}

export function createInitialAuthSession(): AuthSession {
  const parsed = parseAccessFromUrl();
  const mode = getDefaultSyncMode();
  scrubSecretsFromUrl();

  // URL explícita sempre vence sessão salva
  if (parsed.gmSecret) {
    rememberGmSecret(parsed.slug, parsed.gmSecret);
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
    // Depois de recarregar, o PIN já saiu do endereço: reaproveita o da sessão desta aba
    const saved = loadSavedAuthSession(parsed.slug);
    const savedPin =
      saved?.role === 'player' && saved.playerSheetId === parsed.sheetId ? saved.playerPin : null;
    return {
      role: 'player',
      slug: parsed.slug,
      gmSecret: null,
      playerSheetId: parsed.sheetId,
      playerPin: parsed.pin ?? savedPin,
      previewAsPlayer: false,
      mode,
    };
  }

  const saved = loadSavedAuthSession(parsed.slug);
  if (saved) {
    return { ...saved, mode };
  }

  // Escolha lembrada neste aparelho pela tela de boas-vindas
  const remembered = loadRememberedChoice(parsed.slug);
  if (remembered?.role === 'player' && remembered.sheetId) {
    return {
      role: 'player',
      slug: parsed.slug,
      gmSecret: null,
      playerSheetId: remembered.sheetId,
      playerPin: null,
      previewAsPlayer: false,
      mode,
    };
  }
  if (remembered?.role === 'dm') {
    const secret =
      mode === 'local' ? getOrCreateLocalGmSecret(parsed.slug) : loadRememberedGmSecret(parsed.slug);
    if (secret) {
      return {
        role: 'dm',
        slug: parsed.slug,
        gmSecret: secret,
        playerSheetId: null,
        playerPin: null,
        previewAsPlayer: false,
        mode,
      };
    }
  }

  // Sem papel definido: abre como Jogador sem ficha (nada do mestre carrega) e pergunta
  welcomePending = true;
  return {
    role: 'player',
    slug: parsed.slug,
    gmSecret: null,
    playerSheetId: null,
    playerPin: null,
    previewAsPlayer: false,
    mode,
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

  const gmUrl = gmSecret ? `${basePath}#gm=${encodeURIComponent(gmSecret)}` : basePath;
  const generalPlayerUrl =
    mode === 'local' ? `${basePath}?view=player` : basePath;

  const playerLinks = sheets.map((sheet) => {
    const pin = playerPins[sheet.id]?.trim() || '';
    const params = new URLSearchParams();
    params.set('view', 'player');
    params.set('sheet', sheet.id);
    const fragment = pin ? `#pin=${encodeURIComponent(pin)}` : '';
    return {
      sheetId: sheet.id,
      name: sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name,
      playerName: sheet.playerName,
      hasPin: Boolean(pin),
      url: `${basePath}?${params.toString()}${fragment}`,
    };
  });

  return {
    gmUrl,
    generalPlayerUrl,
    playerLinks,
  };
}

/** PIN curto cai rápido mesmo com limite de tentativas: o painel pede 6 dígitos ou mais. */
export const MIN_PIN_LENGTH = 6;

export function isWeakPin(pin: string): boolean {
  const trimmed = pin.trim();
  return trimmed.length > 0 && trimmed.length < MIN_PIN_LENGTH;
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
