/** Modo TV (?view=display): só leitura, só o que a mesa toda pode ver. */
import type { AtmospherePreset, CampaignState, HexMapData } from '../types';
import { COMBAT_PHASES } from './op2-rules';
import { sanitizeCampaignForPlayer } from './sanitize';

export const DISPLAY_PARAM = 'view';
export const DISPLAY_VALUE = 'display';

export function isDisplayUrl(search: string = typeof window === 'undefined' ? '' : window.location.search): boolean {
  return new URLSearchParams(search).get(DISPLAY_PARAM) === DISPLAY_VALUE;
}

export function displayUrl(): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set(DISPLAY_PARAM, DISPLAY_VALUE);
  return url.toString();
}

export const ATMOSPHERE_LABEL: Record<AtmospherePreset, string> = {
  sunny: 'Sol',
  yule: 'Yule',
  twilight: 'Crepúsculo',
};

export interface DisplayModel {
  title: string;
  atmosphere: AtmospherePreset;
  atmosphereLabel: string;
  /** Mapa já sanitizado (hexes ocultos e segredos fora) */
  map: HexMapData;
  party: Array<{ id: string; name: string; pv: number; pvMax: number; pd: number; pdMax: number }>;
  /** Presente só enquanto há um encontro ativo e esta tela enxerga o estado do Mestre */
  combat: { round: number; phase: string; foes: number } | null;
}

export function buildDisplayModel(state: CampaignState): DisplayModel {
  const pub = sanitizeCampaignForPlayer(state);
  const enc = state.dm?.encounter;
  const phase = enc ? COMBAT_PHASES.find((p) => p.id === enc.currentPhase)?.label : undefined;
  return {
    title: pub.meta.title,
    atmosphere: pub.hexcrawl.atmosphere,
    atmosphereLabel: ATMOSPHERE_LABEL[pub.hexcrawl.atmosphere] ?? '',
    map: pub.hexcrawl,
    party: pub.sheets.map((s) => ({
      id: s.id,
      name: s.name,
      pv: s.pv.current,
      pvMax: s.pv.max,
      pd: s.pd.current,
      pdMax: s.pd.max,
    })),
    combat:
      enc?.active
        ? { round: enc.round, phase: phase ?? '', foes: enc.combatants.filter((c) => c.kind === 'threat').length }
        : null,
  };
}
