import { describe, expect, it } from 'vitest';
import {
  advanceCalendar,
  atmosphereForSeason,
  calendarDate,
  dayOfYearOf,
  formatCalendarDate,
  nextFestival,
  seasonOf,
} from '../lib/calendar';
import { FACTORY_TABLES } from '../lib/factory-tables';
import { createInitialCampaignState } from '../lib/seed-campaign';
import {
  advanceTravel,
  chooseEventOnState,
  dismissEventOnState,
  moveParty,
  campOnState,
  planTrip,
  setJourneySupply,
  travelAction,
  applyPartyMove,
  deriveRegion,
  regionOfHex,
  rollTravelOptions,
  rollWeather,
  watchLabel,
} from '../lib/travel';
import type { DmState, HexTile } from '../types';

const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length];
};

function hex(partial: Partial<HexTile> = {}): HexTile {
  return {
    q: 1,
    r: 0,
    elevationMeters: 300,
    heightLevel: 2,
    baseTile: 'grass',
    baseRotation: 0,
    terrainFeature: null,
    terrainRotation: 0,
    poiModel: null,
    poiRotation: 0,
    visibility: 'terrain',
    title: '',
    description: '',
    ...partial,
  };
}

describe('calendário do mundo (C2)', () => {
  it('converte dia do ano em data, estação e festa', () => {
    const yule = calendarDate({ year: 1243, dayOfYear: dayOfYearOf(12, 21) });
    expect(yule).toMatchObject({ day: 21, monthName: 'dezembro', season: 'inverno', festival: 'Yule (solstício de inverno)' });
    expect(formatCalendarDate({ year: 1243, dayOfYear: 0 })).toBe('1 de janeiro de 1243');
    expect(seasonOf(dayOfYearOf(3, 19))).toBe('inverno');
    expect(seasonOf(dayOfYearOf(3, 20))).toBe('primavera');
    expect(seasonOf(dayOfYearOf(6, 21))).toBe('verão');
    expect(seasonOf(dayOfYearOf(9, 22))).toBe('outono');
  });

  it('avança dias e vira o ano', () => {
    const next = advanceCalendar({ year: 1243, dayOfYear: dayOfYearOf(12, 31) }, 2);
    expect(next).toMatchObject({ year: 1244, dayOfYear: 1 });
    expect(advanceCalendar(undefined, 1).dayOfYear).toBeGreaterThan(0);
    expect(nextFestival({ year: 1243, dayOfYear: dayOfYearOf(12, 20) })).toEqual({
      name: 'Yule (solstício de inverno)',
      inDays: 1,
    });
  });

  it('a estação define a atmosfera do mapa', () => {
    expect(atmosphereForSeason('inverno')).toBe('yule');
    expect(atmosphereForSeason('outono')).toBe('twilight');
    expect(atmosphereForSeason('verão')).toBe('sunny');
  });
});

describe('viagem no hexcrawl (B1)', () => {
  it('deriva o terreno do hex e respeita a escolha do Mestre', () => {
    expect(deriveRegion(hex({ baseTile: 'road_m' }))).toBe('estrada');
    expect(deriveRegion(hex({ baseTile: 'water' }))).toBe('rio');
    expect(deriveRegion(hex({ terrainFeature: 'trees_a_large' }))).toBe('floresta');
    expect(deriveRegion(hex({ terrainFeature: 'hills_a' }))).toBe('montanha');
    expect(deriveRegion(hex())).toBe('campo');
    const h = hex({ terrainFeature: 'trees_a_large' });
    expect(regionOfHex(h, { '1,0': 'pântano de morte' })).toBe('pântano de morte');
  });

  it('vigílias viram dias a cada 4', () => {
    expect(watchLabel(0)).toBe('Manhã');
    expect(watchLabel(3)).toBe('Madrugada');
    expect(advanceTravel({ days: 0, watch: 2 }, 1)).toEqual({ travel: { days: 0, watch: 3 }, daysAdvanced: 0 });
    expect(advanceTravel({ days: 0, watch: 3 }, 1)).toEqual({ travel: { days: 1, watch: 0 }, daysAdvanced: 1 });
    expect(advanceTravel(undefined, 9).travel).toEqual({ days: 2, watch: 1 });
  });

  it('oferece 3 opções distintas da tabela da região e mostra só a região pedida', () => {
    const opts = rollTravelOptions(FACTORY_TABLES, 'pântano de morte', 3);
    expect(opts).toHaveLength(3);
    expect(new Set(opts.map((o) => o.text)).size).toBe(3);
    expect(opts.every((o) => o.tableName.includes('pântano de morte'))).toBe(true);
    expect(rollTravelOptions(FACTORY_TABLES, 'deserto', 3)).toEqual([]);
    expect(rollTravelOptions(FACTORY_TABLES, 'estrada', 2)).toHaveLength(2);
  });

  it('sorteia o clima da estação', () => {
    expect(rollWeather(FACTORY_TABLES, 'inverno', seq(1))).toMatch(/Nevasca/);
    expect(rollWeather(FACTORY_TABLES, 'verão', seq(6))).toMatch(/Granizo/);
  });

  it('acampar na madrugada renova o clima e vira o calendário no dia novo', () => {
    const dm = {
      ...(createInitialCampaignState().dm as DmState),
      travel: { days: 0, watch: 3 },
      calendar: { year: 1243, dayOfYear: dayOfYearOf(12, 20) },
    };
    const result = applyPartyMove(dm, hex({ title: 'Ponte Velha' }), FACTORY_TABLES, 'yule', seq(2), true);
    expect(result.daysAdvanced).toBe(1);
    expect(result.dm.travel).toMatchObject({ days: 1, watch: 0, pendingHex: undefined });
    expect(result.dm.travel?.weather).toBeTruthy();
    expect(calendarDate(result.dm.calendar!)).toMatchObject({ day: 21, festival: 'Yule (solstício de inverno)' });
    expect(result.logText).toContain('Ponte Velha (1, 0)');
    // não mexe no dm original
    expect(dm.travel).toEqual({ days: 0, watch: 3 });
  });
});

describe('travessias e acampamento', () => {
  const start = () => {
    const state = createInitialCampaignState();
    state.hexcrawl.hexes.push(hex({ q: 5, terrainFeature: 'trees_a_large' }));
    return state;
  };
  const dest = { q: 5, r: 0 };

  it('calcula o percurso direto e reconhece pontos mesmo sem miniatura', () => {
    const from = { q: 0, r: 0 };
    expect(planTrip(from, hex(dest)).hexes).toBe(5);
    expect(planTrip(from, hex({ q: -2, r: 3 })).hexes).toBe(3);
    for (const point of [{ title: 'Mina' }, { poiModel: 'tower' }, { rumorTitle: 'Sino' }]) {
      expect(planTrip(from, hex(point)).risk).toBe(0);
    }
  });

  it('testa cada hex sem cobrar a origem e aplica a queda antes do próximo dado', () => {
    const state = start();
    state.hexcrawl.hexScaleKm = 100;
    state.castle.supplyDie = 'd8';
    state.dm!.travel = { days: 1, watch: 2, weather: 'Sol' };
    state.hexcrawl.hexes.at(-1)!.title = 'Destino marcado';
    const sides: number[] = [];
    const rolls = seq(2, 6, 1, 4, 3);
    const moved = moveParty(state, dest, (n) => {
      sides.push(n);
      return rolls();
    });
    expect(sides).toEqual([8, 6, 6, 4, 4]);
    expect(moved.dm?.travel).toMatchObject({ days: 1, watch: 2, journeySupply: 'd4' });
    expect(moved.dm?.sessionLog?.at(-1)?.text).toContain('5 hexes');
    expect(moved.castle.supplyDie).toBe('d8');
    expect(campOnState(moved, seq(1)).dm?.travel?.journeySupply).toBe('d4');
  });

  it('mantém o esgotamento até o Mestre repor as provisões', () => {
    const moved = moveParty(setJourneySupply(start(), 'd4'), dest, seq(2));
    expect(moved.dm?.travel?.journeySupply).toBeNull();
    const back = moveParty(dismissEventOnState(moved), { q: 0, r: 0 }, seq(4));
    expect(back.dm?.travel?.journeySupply).toBeNull();
    expect(setJourneySupply(back, 'd6').dm?.travel?.journeySupply).toBe('d6');
  });

  it('oferece uma cena de floresta e protege a escolha até registrar ou dispensar', () => {
    const state = start();
    const moved = moveParty(state, dest, seq(1));
    expect(moved.dm?.travel?.watch).toBe(0);
    const scene = moved.dm!.travel!.pendingOptions![0];
    expect(scene.text).toContain('filhotes');
    expect(JSON.stringify(moved.dm?.sessionLog)).not.toContain(scene.text);
    expect(campOnState(moved)).toBe(moved);
    expect(moveParty(moved, state.hexcrawl.partyHex)).toBe(moved);
    expect(dismissEventOnState(moved).dm?.travel?.pendingOptions).toBeUndefined();
    const chosen = chooseEventOnState(moved, scene.id);
    expect(chosen.dm?.sessionLog?.at(-1)?.text).toContain(scene.text);
    expect(chooseEventOnState(chosen, scene.id)).toBe(chosen);
  });

  it('mantém o encontro escolhido quando a fila reaplica o movimento sobre outra revisão', () => {
    const state = start();
    const move = travelAction((prev, roll) => moveParty(prev, dest, roll), seq(1, 1, 1, 5));
    const preview = move(state);
    const saved = move(structuredClone(state));
    expect(saved.dm?.travel).toEqual(preview.dm?.travel);
    const id = preview.dm!.travel!.pendingOptions![0].id;
    expect(chooseEventOnState(saved, id).dm?.travel?.pendingOptions).toBeUndefined();
  });

  it('permite uma passagem tranquila e acampa até a manhã seguinte sem mover o grupo', () => {
    const moved = moveParty(start(), dest, seq(3));
    expect(moved.dm?.travel?.pendingOptions).toBeUndefined();
    expect(moveParty(moved, dest)).toBe(moved);
    const camp = campOnState(moved, seq(1));
    expect(camp.hexcrawl.partyHex).toEqual(dest);
    expect(camp.dm?.travel).toMatchObject({ days: 1, watch: 0, journeySupply: moved.dm?.travel?.journeySupply });
    expect(camp.dm?.travel?.pendingOptions?.[0].tableName).toContain('Acampamento');
    expect(campOnState(moved, seq(2)).dm?.travel?.pendingOptions).toBeUndefined();
  });
});
