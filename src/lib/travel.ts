/** Viagem no hexcrawl (só Mestre): terreno do hex, eventos por região, vigílias, dias e clima. */
import { hexDistance } from '../features/hexcrawl/hexMath';
import { drawScene, hasLandmark } from './travel-scenes';
import { rollSupplyDieCheck, SUPPLY_DIE_LADDER } from '../features/sheets/utils/rest';
import type { DieStep } from '../types/sheet';
import { DIE_SIDES, rollSingleDie } from './op2-rules';
import type { CampaignState } from '../types/campaign';
import type { CampaignCalendar, DmState, RollTable, TravelState } from '../types/dm';
import type { AtmospherePreset, HexTile } from '../types/hexcrawl';
import {
  advanceCalendar,
  atmosphereForSeason,
  formatCalendarDate,
  normalizeCalendar,
  seasonFromAtmosphere,
  seasonOf,
  type Season,
} from './calendar';
import { rollDistinct, rollTable, tablesMatching, type DieRoller } from './roll-tables';
import { allTables } from './factory-tables';
import { appendLog, newId } from './session-log';

export const REGION_OPTIONS = [
  'estrada',
  'floresta',
  'montanha',
  'campo',
  'rio',
  'pântano de morte',
] as const;

export const WATCHES_PER_DAY = 4;
export const WATCH_LABELS = ['Manhã', 'Tarde', 'Noite', 'Madrugada'] as const;

export function hexKeyOf(q: number, r: number): string {
  return `${q},${r}`;
}

/** Terreno de viagem sugerido pelas peças do hex. */
export function deriveRegion(hex: Pick<HexTile, 'baseTile' | 'terrainFeature'>): string {
  const base = hex.baseTile ?? '';
  const feature = hex.terrainFeature ?? '';
  if (base.startsWith('water') || base.startsWith('river') || feature.startsWith('water')) return 'rio';
  if (base.startsWith('road')) return 'estrada';
  if (feature.startsWith('hills') && feature.includes('trees')) return 'floresta';
  if (feature.startsWith('mountain') || feature.startsWith('hills') || feature.startsWith('rock')) return 'montanha';
  if (feature.includes('trees')) return 'floresta';
  return 'campo';
}

/** Região do hex: a escolhida pelo Mestre ou a derivada do terreno. */
export function regionOfHex(hex: HexTile, hexRegions: Record<string, string> | undefined): string {
  return hexRegions?.[hexKeyOf(hex.q, hex.r)]?.trim() || deriveRegion(hex);
}

export interface TravelOption {
  id: string;
  tableName: string;
  text: string;
}

/** Sorteia 2 ou 3 eventos distintos das tabelas de viagem da região. */
export function rollTravelOptions(
  tables: readonly RollTable[],
  region: string,
  count: 2 | 3 = 3,
  roller?: DieRoller
): TravelOption[] {
  const matching = tablesMatching(tables, { category: 'viagem', region });
  if (matching.length === 0) return [];
  const options: TravelOption[] = [];
  const seen = new Set<string>();
  for (let attempt = 0; options.length < count && attempt < 24; attempt++) {
    const table = matching[attempt % matching.length];
    const [r] = rollDistinct(table, 1, roller);
    if (!r?.entry || seen.has(r.text)) continue;
    seen.add(r.text);
    options.push({ id: newId('evt'), tableName: table.name, text: r.text });
  }
  return options;
}

export function rollWeather(
  tables: readonly RollTable[],
  season: Season,
  roller?: DieRoller
): string | undefined {
  const [table] = tablesMatching(tables, { category: 'clima', region: season });
  if (!table) return undefined;
  const r = rollTable(table, roller);
  return r.text || undefined;
}

export const INITIAL_TRAVEL: TravelState = { days: 0, watch: 0 };

export function watchLabel(watch: number): string {
  return WATCH_LABELS[((watch % WATCHES_PER_DAY) + WATCHES_PER_DAY) % WATCHES_PER_DAY];
}

/** Avança `watches` vigílias (6 h cada). Devolve o novo estado e quantos dias viraram. */
export function advanceTravel(
  travel: TravelState | undefined,
  watches = 1
): { travel: TravelState; daysAdvanced: number } {
  const base = travel ?? INITIAL_TRAVEL;
  const total = base.watch + watches;
  const daysAdvanced = Math.floor(total / WATCHES_PER_DAY);
  const watch = ((total % WATCHES_PER_DAY) + WATCHES_PER_DAY) % WATCHES_PER_DAY;
  return { travel: { ...base, days: base.days + daysAdvanced, watch }, daysAdvanced };
}

export function currentSeason(dm: Pick<DmState, 'calendar'>, atmosphere: AtmospherePreset): Season {
  return dm.calendar ? seasonOf(normalizeCalendar(dm.calendar).dayOfYear) : seasonFromAtmosphere(atmosphere);
}

export interface MoveResult {
  dm: DmState;
  region: string;
  logText: string;
  daysAdvanced: number;
}

function encounterRisk(hex: HexTile) {
  return hasLandmark(hex) ? 0 : 2;
}

export function planTrip(from: { q: number; r: number }, hex: HexTile) {
  return { hexes: hexDistance(from, hex), risk: encounterRisk(hex) };
}

export function journeySupply(state: CampaignState): DieStep | null {
  const current = state.dm?.travel?.journeySupply;
  if (current !== undefined) return current;
  const die = state.castle.supplyDie;
  return SUPPLY_DIE_LADDER.includes(die) ? die : 'd6';
}

export function setJourneySupply(state: CampaignState, die: DieStep | null): CampaignState {
  if (!state.dm) return state;
  const travel = { ...(state.dm.travel ?? INITIAL_TRAVEL), journeySupply: die };
  return { ...state, dm: { ...state.dm, travel } };
}

function checkSupplies(state: CampaignState, hexes: number, roll: DieRoller) {
  let die = journeySupply(state);
  const results: string[] = [];
  for (let i = 0; i < hexes && die; i++) {
    const check = rollSupplyDieCheck(die, roll(DIE_SIDES[die]));
    results.push(check.die + ' = ' + check.rolled);
    die = check.nextDie;
  }
  const distance = hexes + (hexes === 1 ? ' hex' : ' hexes');
  const rolls = results.length ? results.join(', ') + ' → ' : '';
  return { die, text: distance + ' · Suprimento ' + rolls + (die ?? 'esgotado') };
}

export function applyPartyMove(
  dm: DmState,
  hex: HexTile,
  tables: readonly RollTable[],
  atmosphere: AtmospherePreset,
  roller: DieRoller = rollSingleDie,
  camping = false
): MoveResult {
  const region = regionOfHex(hex, dm.hexRegions);
  const watches = camping ? WATCHES_PER_DAY - (dm.travel?.watch ?? 0) : 0;
  const { travel, daysAdvanced } = advanceTravel(dm.travel, watches);
  const calendar = daysAdvanced ? advanceCalendar(dm.calendar, daysAdvanced) : dm.calendar;
  const season = currentSeason({ calendar }, atmosphere);
  const weather = daysAdvanced || !travel.weather ? rollWeather(tables, season, roller) : travel.weather;
  const risk = camping ? 1 : encounterRisk(hex);
  const die = risk ? roller(6) : 0;
  const scene = die && die <= risk ? drawScene(region, camping, roller) : undefined;
  const nextTravel: TravelState = {
    ...travel,
    weather,
    pendingOptions: scene ? [scene] : undefined,
    pendingHex: scene ? { q: hex.q, r: hex.r } : undefined,
  };
  const where = (hex.title.trim() + ' (' + hex.q + ', ' + hex.r + ')').trim();
  const outcome = die ? ' · d6 = ' + die + (scene ? ' (encontro sugerido)' : ' (sem incidente)') : '';
  const logText = (camping ? 'Acampamento em ' : 'Grupo em ') + where +
    ' · ' + region + ' · dia ' + (travel.days + 1) + ' · ' +
    watchLabel(nextTravel.watch) + (weather ? ' · ' + weather : '') + outcome;
  return { dm: { ...dm, travel: nextTravel, ...(calendar ? { calendar } : {}) }, region, logText, daysAdvanced };
}

// ── Operações sobre o estado inteiro (usadas pela UI do mapa e do Escudo) ──

/** Grava a data do mundo e, se pedido, ajusta a atmosfera do mapa à estação. */
export function setCalendarOnState(state: CampaignState, calendar: CampaignCalendar): CampaignState {
  if (!state.dm) return state;
  const normalized = normalizeCalendar(calendar);
  const hexcrawl =
    normalized.syncAtmosphere
      ? { ...state.hexcrawl, atmosphere: atmosphereForSeason(seasonOf(normalized.dayOfYear)) }
      : state.hexcrawl;
  return { ...state, hexcrawl, dm: { ...state.dm, calendar: normalized } };
}

/** Avança dias do mundo (descanso, espera) e registra no diário da sessão. */
export function advanceDaysOnState(state: CampaignState, days: number, reason: string): CampaignState {
  if (!state.dm || days === 0) return state;
  const calendar = advanceCalendar(state.dm.calendar, days);
  const next = setCalendarOnState(state, calendar);
  if (!next.dm) return next;
  const label = formatCalendarDate(calendar);
  return {
    ...next,
    dm: appendLog(next.dm, 'calendario', `${reason}: ${days > 0 ? '+' : ''}${days} dia${Math.abs(days) === 1 ? '' : 's'} → ${label}`),
  };
}

/**
 * A fila do Mestre reaplica cada ação na prévia, na gravação e após conflitos.
 * Reutiliza os dados e IDs da mesma escolha sem congelar o restante da campanha.
 */
export function travelAction(
  action: (state: CampaignState, roll: DieRoller) => CampaignState,
  roller: DieRoller = rollSingleDie
) {
  const rolls = new Map<string, number>();
  const ids = new Map<string, string>();
  return (state: CampaignState): CampaignState => {
    let index = 0;
    const next = action(state, (sides) => {
      const key = index++ + '/' + sides;
      const value = rolls.get(key) ?? roller(sides);
      rolls.set(key, value);
      return value;
    });
    const options = next.dm?.travel?.pendingOptions;
    if (!next.dm || !next.dm.travel || !options || options === state.dm?.travel?.pendingOptions) {
      return next;
    }
    const pendingOptions = options.map((option) => {
      const id = ids.get(option.text) ?? option.id;
      ids.set(option.text, id);
      return { ...option, id };
    });
    return { ...next, dm: { ...next.dm, travel: { ...next.dm.travel, pendingOptions } } };
  };
}

/** Mover o peão: muda o hex do grupo e aplica o efeito da viagem (só Mestre). */
export function moveParty(
  state: CampaignState,
  coord: { q: number; r: number },
  roller?: DieRoller
): CampaignState {
  if (!state.dm || !hexDistance(state.hexcrawl.partyHex, coord)) return state;
  const hex = state.hexcrawl.hexes.find((h) => h.q === coord.q && h.r === coord.r);
  if (!hex) return state;
  return finishTrip(state, hex, false, roller);
}

export function campOnState(state: CampaignState, roller?: DieRoller): CampaignState {
  const here = state.hexcrawl.hexes.find((h) => !hexDistance(h, state.hexcrawl.partyHex));
  if (!here || !state.dm) return state;
  return finishTrip(state, here, true, roller);
}

function finishTrip(state: CampaignState, hex: HexTile, camping: boolean, roller = rollSingleDie) {
  if (!state.dm || state.dm.travel?.pendingOptions?.length) return state;
  const result = applyPartyMove(
    state.dm, hex, allTables(state.dm.tables), state.hexcrawl.atmosphere, roller, camping
  );
  if (!camping && result.dm.travel) {
    const { hexes } = planTrip(state.hexcrawl.partyHex, hex);
    const supply = checkSupplies(state, hexes, roller);
    result.dm.travel.journeySupply = supply.die;
    result.logText += ' · ' + supply.text;
  }
  let nextTrail = state.hexcrawl.trail ? [...state.hexcrawl.trail] : [];
  if (!camping) {
    const prevHex = state.hexcrawl.partyHex;
    const dest = { q: hex.q, r: hex.r };
    const last = nextTrail[nextTrail.length - 1];
    if (!last || last.q !== prevHex.q || last.r !== prevHex.r) {
      nextTrail.push({ q: prevHex.q, r: prevHex.r });
    }
    if (dest.q !== prevHex.q || dest.r !== prevHex.r) {
      nextTrail.push(dest);
    }
    if (nextTrail.length > 12) nextTrail = nextTrail.slice(-12);
  }
  let next: CampaignState = {
    ...state,
    hexcrawl: {
      ...state.hexcrawl,
      partyHex: { q: hex.q, r: hex.r },
      ...(nextTrail.length > 0 ? { trail: nextTrail } : {}),
    },
    dm: appendLog(result.dm, 'viagem', result.logText),
  };
  if (result.daysAdvanced > 0 && next.dm?.calendar) {
    next = setCalendarOnState(next, next.dm.calendar);
  }
  return next;
}

/** Sorteia 2 ou 3 opções de evento para o hex em que o grupo está. */
export function rollEventOnState(state: CampaignState, count: 2 | 3 = 3, roller?: DieRoller): CampaignState {
  if (!state.dm) return state;
  const here = state.hexcrawl.hexes.find(
    (h) => h.q === state.hexcrawl.partyHex.q && h.r === state.hexcrawl.partyHex.r
  );
  if (!here) return state;
  const region = regionOfHex(here, state.dm.hexRegions);
  const options = rollTravelOptions(allTables(state.dm.tables), region, count, roller);
  return { ...state, dm: { ...state.dm, travel: { ...(state.dm.travel ?? INITIAL_TRAVEL), pendingOptions: options } } };
}

export function chooseEventOnState(state: CampaignState, optionId: string): CampaignState {
  if (!state.dm) return state;
  const option = state.dm.travel?.pendingOptions?.find((o) => o.id === optionId);
  if (!option) return state;
  const logged = appendLog(state.dm, 'viagem', `Evento: ${option.text}`);
  return { ...state, dm: { ...logged, travel: { ...(logged.travel ?? INITIAL_TRAVEL), pendingOptions: undefined, pendingHex: undefined } } };
}

export function dismissEventOnState(state: CampaignState): CampaignState {
  if (!state.dm) return state;
  return { ...state, dm: { ...state.dm, travel: { ...(state.dm.travel ?? INITIAL_TRAVEL), pendingOptions: undefined, pendingHex: undefined } } };
}
