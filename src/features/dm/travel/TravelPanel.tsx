import { clamp } from '../../../lib/math';
import React from 'react';
import { CalendarDays, Dices, Minus, Moon, Plus, RefreshCw, Sunrise, X } from 'lucide-react';
import {
  atmosphereForSeason,
  calendarDate,
  formatCalendarDate,
  nextFestival,
  normalizeCalendar,
} from '../../../lib/calendar';
import {
  advanceDaysOnState,
  advanceTravel,
  chooseEventOnState,
  deriveRegion,
  dismissEventOnState,
  INITIAL_TRAVEL,
  regionOfHex,
  rollEventOnState,
  rollWeather,
  setCalendarOnState,
  watchLabel,
  journeySupply,
  setJourneySupply,
  travelAction,
  campOnState,
} from '../../../lib/travel';
import { SUPPLY_DIE_LADDER } from '../../sheets/utils/rest';
import { allTables } from '../../../lib/factory-tables';
import type { CampaignState } from '../../../types';

type UpdateState = (updater: (prev: CampaignState) => CampaignState) => void;

interface TravelPanelProps {
  state: CampaignState;
  onUpdateState: UpdateState;
  /** Versão compacta para o mapa (sem o editor de data) */
  compact?: boolean;
}

/** Calendário do mundo e viagem: só Mestre. Jogadores nunca recebem este painel. */
export const TravelPanel: React.FC<TravelPanelProps> = ({ state, onUpdateState, compact = false }) => {
  const dm = state.dm;
  if (!dm) return null;
  const supply = journeySupply(state);
  const travel = dm.travel ?? INITIAL_TRAVEL;
  const calendar = normalizeCalendar(dm.calendar);
  const date = calendarDate(calendar);
  const festivalSoon = nextFestival(calendar);
  const here = state.hexcrawl.hexes.find(
    (h) => h.q === state.hexcrawl.partyHex.q && h.r === state.hexcrawl.partyHex.r
  );
  const region = here ? regionOfHex(here, dm.hexRegions) : null;
  const last = dm.sessionLog?.slice().reverse().find((entry) => entry.kind === 'viagem');
  const options = travel.pendingOptions ?? [];

  const setWatches = (delta: number) =>
    onUpdateState((prev) => {
      if (!prev.dm) return prev;
      const { travel: nextTravel, daysAdvanced } = advanceTravel(prev.dm.travel, delta);
      let next: CampaignState = { ...prev, dm: { ...prev.dm, travel: { ...nextTravel, days: Math.max(0, nextTravel.days) } } };
      if (daysAdvanced !== 0) next = advanceDaysOnState(next, daysAdvanced, 'Viagem');
      return next;
    });

  const rollEvent = () =>
    onUpdateState(travelAction((prev, roll) => rollEventOnState(prev, 3, roll)));

  const rollNewWeather = () =>
    onUpdateState(travelAction((prev, roll) => {
      if (!prev.dm) return prev;
      const season = calendarDate(normalizeCalendar(prev.dm.calendar)).season;
      const weather = rollWeather(allTables(prev.dm.tables), season, roll);
      return { ...prev, dm: { ...prev.dm, travel: { ...(prev.dm.travel ?? INITIAL_TRAVEL), weather } } };
    }));

  return (
    <section aria-label="Viagem e calendário" className={compact ? 'flex flex-col gap-4' : 'grid items-start gap-8 lg:grid-cols-2'}>
      <div className={compact ? 'order-last space-y-3 border-t-2 border-z-rule pt-3' : 'space-y-3'}>
        <h2 className="z-tag text-[14px]">Calendário</h2>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-anton text-[26px] uppercase leading-none tracking-[0.03em] text-z-paper tabular-nums">
            {formatCalendarDate(calendar)}
          </span>
          <span className="z-tag--outline">{date.season}</span>
          {date.festival ? <span className="z-tag--pink">{date.festival}</span> : null}
        </div>
        <p className="font-typewriter text-[13px] text-z-ink3">
          {date.festival
            ? 'Hoje é dia de festa.'
            : `Próxima festa: ${festivalSoon.name}, em ${festivalSoon.inDays} dia${festivalSoon.inDays === 1 ? '' : 's'}.`}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => onUpdateState((p) => advanceDaysOnState(p, 1, 'Descanso'))} className="z-btn ctl-md gap-1.5" title="Descanso em abrigo, sem encontro">
            Descanso (+1 dia)
          </button>
          <button type="button" onClick={() => onUpdateState((p) => advanceDaysOnState(p, 1, 'Dia passado'))} className="z-btn ctl-md gap-1.5">
            <Sunrise className="h-4 w-4 shrink-0" aria-hidden="true" />
            +1 dia
          </button>
          <button type="button" onClick={() => onUpdateState((p) => advanceDaysOnState(p, -1, 'Ajuste'))} className="z-btn ctl-md" title="Voltar um dia">
            −1 dia
          </button>
        </div>
        {!compact ? (
          <div className="space-y-2 border-t-2 border-z-rule pt-3">
            <div className="flex flex-wrap items-end gap-2">
              <label className="font-typewriter text-[13px] text-z-ink3">
                Dia
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={date.day}
                  onChange={(e) =>
                    onUpdateState((p) =>
                      setCalendarOnState(p, {
                        ...calendar,
                        dayOfYear: calendar.dayOfYear - date.day + 1 + clamp(Number(e.target.value) - 1, 0, 30),
                      })
                    )
                  }
                  className="z-input mt-1 block w-20 px-2 py-1.5 text-[15px] tabular-nums"
                />
              </label>
              <label className="font-typewriter text-[13px] text-z-ink3">
                Ano
                <input
                  type="number"
                  value={calendar.year}
                  onChange={(e) => onUpdateState((p) => setCalendarOnState(p, { ...calendar, year: Number(e.target.value) || calendar.year }))}
                  className="z-input mt-1 block w-24 px-2 py-1.5 text-[15px] tabular-nums"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 font-typewriter text-[13px] text-z-ink2">
              <input
                type="checkbox"
                checked={Boolean(calendar.syncAtmosphere)}
                onChange={(e) => onUpdateState((p) => setCalendarOnState(p, { ...calendar, syncAtmosphere: e.target.checked }))}
                className="h-4 w-4 accent-[var(--z-app)]"
              />
              Ajustar a atmosfera do mapa à estação ({atmosphereForSeason(date.season) === 'yule' ? 'Yule' : atmosphereForSeason(date.season) === 'twilight' ? 'crepúsculo' : 'sol'})
            </label>
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        <h2 className="z-tag--pink w-fit text-[14px]">Viagem</h2>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-anton text-[22px] uppercase leading-none tracking-[0.03em] text-z-paper tabular-nums">
            Dia {travel.days + 1} · {watchLabel(travel.watch)}
          </span>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setWatches(-1)} className="z-btn flex h-8 w-8 items-center justify-center p-0" aria-label="Voltar uma vigília">
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setWatches(1)} className="z-btn flex h-8 items-center justify-center gap-1 px-2" title="Avançar uma vigília">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-[13px]">vigília</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-typewriter text-[14px] text-z-ink2">
          <span>
            Clima: <span className="text-z-paper">{travel.weather ?? 'não sorteado'}</span>
          </span>
          <button type="button" onClick={rollNewWeather} className="z-btn ctl-sm gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Sortear clima
          </button>
        </div>

        <p className="font-typewriter text-[13px] text-z-ink3">
          {here
            ? `Grupo em ${here.title?.trim() || `hex (${here.q}, ${here.r})`} · terreno: ${region}${region === deriveRegion(here) ? '' : ' (definido por você)'}`
            : 'Grupo fora do mapa.'}
        </p>

        <div className="space-y-1 border-t-2 border-z-rule pt-3">
          <label className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-z-paper">
            Suprimento da viagem
            <select
              className="z-input min-h-[40px] px-2 text-[16px]"
              value={supply ?? ''}
              onChange={(event) => {
                const die = SUPPLY_DIE_LADDER.find((d) => d === event.target.value);
                onUpdateState((prev) => setJourneySupply(prev, die ?? null));
              }}
            >
              {SUPPLY_DIE_LADDER.map((die) => <option key={die}>{die}</option>)}
              <option value="">Esgotado</option>
            </select>
          </label>
          <p className="text-[13px] text-z-ink2">
            {supply
              ? '1 teste automático por hex. Com 1 ou 2, o dado cai um passo. No d4, as provisões acabam.'
              : 'Sem provisões. Ajuste o dado ao reabastecer para retomar os testes.'}
          </p>
        </div>
        {last && <p role="status" className="border-l-4 border-z-app pl-3 text-[14px] text-z-paper">{last.text}</p>}
        {!options.length && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onUpdateState(travelAction(campOnState))} className="z-btn-primary ctl-md gap-2" disabled={!here}>
                <Moon className="h-4 w-4" aria-hidden="true" /> Acampar até amanhã
              </button>
              <button type="button" onClick={rollEvent} className="z-btn ctl-md gap-2" disabled={!here}>
                <Dices className="h-4 w-4" aria-hidden="true" /> Rolar evento
              </button>
            </div>
            <p className="text-[13px] text-z-ink2">
              O grupo acorda na próxima manhã. Um resultado de 1 no d6 traz um encontro.
              Acampar não gasta Suprimento.
            </p>
          </div>
        )}
        {options.length > 0 ? (
          <div role="status" aria-live="polite" className="space-y-2">
            <p className="font-typewriter text-[13px] text-z-ink3">Só o Mestre vê. Escolha uma cena para o diário.</p>
            <ul className="space-y-2">
              {options.map((o) => (
                <li key={o.id} className="z-panel flex items-start justify-between gap-3 border-l-[6px] border-l-z-app px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-typewriter text-[15px] leading-snug text-z-paper">{o.text}</p>
                    <p className="mt-0.5 font-typewriter text-[13px] text-z-ink3">{o.tableName}</p>
                  </div>
                  <button type="button" onClick={() => onUpdateState((p) => chooseEventOnState(p, o.id))} className="z-btn ctl-sm shrink-0">
                    Usar
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => onUpdateState(dismissEventOnState)} className="z-btn-ghost ctl-sm gap-1.5">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Seguir sem encontro
            </button>
            <button type="button" onClick={rollEvent} className="z-btn ctl-sm">
              Outras cenas do terreno
            </button>
          </div>
        ) : null}
        <details className="border-t-2 border-z-rule pt-2 text-[14px] text-z-ink2">
          <summary className="cursor-pointer py-1 text-z-app">Como conduzir um trecho longo</summary>
          <p>Distribuam Caminho, Vigia, Provisões e Moral, Sinais e Contato. Peça um teste pelo papel em risco. DT 7 na estrada com bom tempo ou 10 na mata, montanha ou inverno.</p>
          <p className="mt-2">Na falha, escolha uma consequência. Use um encontro, some 1 ponto às contagens ativas ou desconte 1d4 PV ou PD, até o mínimo de 1. O Vigia pode evitar um encontro uma vez por viagem.</p>
        </details>
      </div>
      {compact ? null : (
        <p className="col-span-full max-w-3xl font-typewriter text-[13px] text-z-ink3">
          <CalendarDays className="mr-1.5 inline h-3.5 w-3.5 align-text-bottom" aria-hidden="true" />
          Só o Mestre vê o calendário e a viagem. Os jogadores não recebem contador, régua nem painel.
        </p>
      )}
    </section>
  );
};
