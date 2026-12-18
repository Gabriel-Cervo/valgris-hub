/** Modo TV (?view=display): só leitura, só o que a mesa toda pode ver. */
import type { AtmospherePreset, CampaignState, CastleState, HexMapData } from '../types';
import type { TableCombat, TableDisplayState } from '../types/campaign';
import type { EncounterState } from '../types/dm';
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

/** O único recorte do encontro que sai do estado do Mestre: nada de nomes, PV ou notas. */
function tableCombatOf(enc: EncounterState | undefined): TableCombat | undefined {
  if (!enc?.active) return undefined;
  return {
    round: enc.round,
    phase: COMBAT_PHASES.find((p) => p.id === enc.currentPhase)?.label ?? '',
    foes: enc.combatants.filter((c) => c.kind === 'threat').length,
  };
}

/**
 * Publica a faixa de combate em `meta` (parte pública do estado) a cada gravação do Mestre,
 * para a TV em outro aparelho, que recebe `dm = null`.
 */
export function withTableCombat(state: CampaignState): CampaignState {
  if (!state.dm) return state;
  const { tableCombat: _previous, ...meta } = state.meta;
  const tableCombat = tableCombatOf(state.dm.encounter);
  return { ...state, meta: tableCombat ? { ...meta, tableCombat } : meta };
}

export const DEFAULT_TABLE_DISPLAY: TableDisplayState = {
  curtain: false,
  scene: 'map',
  showCurtainQr: false,
  overscan: false,
};

export interface DisplayModel {
  title: string;
  atmosphere: AtmospherePreset;
  atmosphereLabel: string;
  /** Mapa já sanitizado (hexes ocultos e segredos fora) */
  map: HexMapData;
  /** Castelo já sanitizado (sem notas do Mestre nem alas ocultas) */
  castle: CastleState;
  party: Array<{ id: string; name: string; pv: number; pvMax: number; pd: number; pdMax: number }>;
  /** Presente só enquanto há um encontro ativo */
  combat: TableCombat | null;
  /** Estado remoto da TV (cortina, cena, cartão de local e overscan) */
  display: TableDisplayState;
}

export function buildDisplayModel(state: CampaignState): DisplayModel {
  const pub = sanitizeCampaignForPlayer(state);
  const rawDisplay = pub.meta.tableDisplay;
  const scene =
    rawDisplay?.scene === 'castle' || rawDisplay?.scene === 'card' ? rawDisplay.scene : 'map';
  return {
    title: pub.meta.title,
    atmosphere: pub.hexcrawl.atmosphere,
    atmosphereLabel: ATMOSPHERE_LABEL[pub.hexcrawl.atmosphere] ?? '',
    map: pub.hexcrawl,
    castle: pub.castle,
    party: pub.sheets.map((s) => ({
      id: s.id,
      name: s.name,
      pv: s.pv.current,
      pvMax: s.pv.max,
      pd: s.pd.current,
      pdMax: s.pd.max,
    })),
    // Com o estado do Mestre, vale o encontro ao vivo; sem ele, o que foi publicado em `meta`
    combat: (state.dm ? tableCombatOf(state.dm.encounter) : pub.meta.tableCombat) ?? null,
    display: {
      curtain: Boolean(rawDisplay?.curtain),
      scene,
      cardTitle: rawDisplay?.cardTitle,
      cardSubtitle: rawDisplay?.cardSubtitle,
      showCurtainQr: Boolean(rawDisplay?.showCurtainQr),
      overscan: Boolean(rawDisplay?.overscan),
    },
  };
}
