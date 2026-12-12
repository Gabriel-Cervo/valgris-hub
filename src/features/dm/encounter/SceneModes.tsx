import { clamp } from '../../../lib/math';
import React from 'react';
import { Dices, Footprints, Swords, EyeOff } from 'lucide-react';
import type { CharacterSheet, EncounterState, SceneMode } from '../../../types';
import {
  CHASE_PRESETS,
  addProgress,
  createChase,
  createStealth,
  CREATURE_TABLE,
  isHidden,
  limitFor,
  nextChaseRound,
  nextStealthPhase,
  recoverBreath,
  rollHiding,
  runCreaturePhase,
  runnersBelowLimit,
  setHidingDice,
  setRunnerPa,
  spendBreath,
  toggleCaught,
} from '../../../lib/scenes';

type Update = (updater: (prev: EncounterState) => EncounterState) => void;

const MODES: Array<{ id: SceneMode; label: string; icon: typeof Swords }> = [
  { id: 'combate', label: 'Combate', icon: Swords },
  { id: 'perseguicao', label: 'Perseguição', icon: Footprints },
  { id: 'furtividade', label: 'Furtividade', icon: EyeOff },
];

export const modeOf = (e: EncounterState): SceneMode => e.scene?.mode ?? 'combate';

export const SceneModeSwitch: React.FC<{ encounter: EncounterState; sheets: CharacterSheet[]; onUpdateEncounter: Update }> = ({
  encounter,
  sheets,
  onUpdateEncounter,
}) => {
  const mode = modeOf(encounter);
  const choose = (next: SceneMode) =>
    onUpdateEncounter((prev) => {
      const scene = prev.scene ?? { mode: 'combate' as SceneMode };
      return {
        ...prev,
        scene: {
          ...scene,
          mode: next,
          chase: next === 'perseguicao' ? scene.chase ?? createChase(sheets) : scene.chase,
          stealth: next === 'furtividade' ? scene.stealth ?? createStealth(sheets) : scene.stealth,
        },
      };
    });
  return (
    <div role="group" aria-label="Tipo de cena" className="flex flex-wrap items-center gap-1.5">
      {MODES.map((m) => {
        const Icon = m.icon;
        return (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => choose(m.id)}
            className={`z-btn ctl-md gap-2 ${mode === m.id ? 'is-active' : ''}`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {m.label}
          </button>
        );
      })}
    </div>
  );
};

const nameOf = (sheets: CharacterSheet[], id: string) => sheets.find((s) => s.id === id)?.name ?? '—';

export const ChasePanel: React.FC<{ encounter: EncounterState; sheets: CharacterSheet[]; onUpdateEncounter: Update }> = ({
  encounter,
  sheets,
  onUpdateEncounter,
}) => {
  const chase = encounter.scene?.chase;
  const [lastRoll, setLastRoll] = React.useState('');
  if (!chase) return null;
  const patch = (fn: (c: NonNullable<typeof chase>) => NonNullable<typeof chase>) =>
    onUpdateEncounter((prev) =>
      prev.scene?.chase ? { ...prev, scene: { ...prev.scene, chase: fn(prev.scene.chase) } } : prev
    );
  const limit = limitFor(chase);
  const below = runnersBelowLimit(chase);

  return (
    <section aria-label="Perseguição" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <span className="font-anton text-[40px] leading-none tabular-nums text-z-app">
            {chase.round}/{chase.rounds}
          </span>
          <span className="font-typewriter text-[13px] uppercase tracking-[0.06em] text-z-ink3">rodada</span>
          {limit !== null ? <span className="z-tag--pink">limite {limit} PA</span> : <span className="z-tag--outline">sem limite</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="font-typewriter text-[13px] text-z-ink3">
            Modelo{' '}
            <select
              aria-label="Modelo de perseguição"
              className="z-input px-2 py-1.5 text-[16px] sm:text-[14px]"
              defaultValue=""
              onChange={(e) => {
                const preset = CHASE_PRESETS.find((p) => p.id === e.target.value);
                if (preset) patch((c) => ({ ...createChase(sheets, preset, c.name) }));
                e.target.value = '';
              }}
            >
              <option value="">Trocar…</option>
              {CHASE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => patch(nextChaseRound)} disabled={chase.round >= chase.rounds} className="z-btn-primary ctl-md">
            Próxima rodada
          </button>
        </div>
      </div>

      <p className="font-typewriter text-[14px] text-z-ink2">
        Limites: {chase.limits.map((l) => `${l.pa} PA na ${l.round}ª`).join(' · ')}. <span className="text-z-paper">Consequência:</span>{' '}
        {chase.consequence}
      </p>

      {below.length > 0 ? (
        <p role="status" className="z-panel border-l-[6px] border-l-z-app2 px-3 py-2 font-typewriter text-[14px] text-z-paper">
          Abaixo do limite: {below.map((r) => nameOf(sheets, r.sheetId)).join(', ')}.
        </p>
      ) : null}

      <ul className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
        {chase.runners.map((r) => {
          const name = nameOf(sheets, r.sheetId);
          return (
            <li key={r.sheetId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className={`font-anton text-[18px] uppercase tracking-[0.04em] ${r.caught ? 'text-z-ink3 line-through' : 'text-z-paper'}`}>
                {name}
              </span>
              <div className="flex flex-wrap items-center gap-2 font-typewriter text-[14px] text-z-ink2">
                <span className="inline-flex items-center gap-1">
                  PA
                  <button type="button" className="z-btn flex h-8 w-8 items-center justify-center p-0" aria-label={`Diminuir PA de ${name}`} onClick={() => patch((c) => setRunnerPa(c, r.sheetId, r.pa - 1))}>
                    −
                  </button>
                  <span className="min-w-8 text-center font-anton text-[22px] tabular-nums text-z-paper">{r.pa}</span>
                  <button type="button" className="z-btn flex h-8 w-8 items-center justify-center p-0" aria-label={`Aumentar PA de ${name}`} onClick={() => patch((c) => setRunnerPa(c, r.sheetId, r.pa + 1))}>
                    +
                  </button>
                </span>
                <span className="tabular-nums">{r.breath}d6 de fôlego</span>
                <button
                  type="button"
                  className="z-btn ctl-sm gap-1.5"
                  disabled={r.breath <= 0}
                  onClick={() => {
                    const out = spendBreath(chase, r.sheetId, 1);
                    patch(() => out.chase);
                    setLastRoll(`${name}: fôlego ${out.rolled.join(', ') || '—'}`);
                  }}
                >
                  <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                  Gastar fôlego
                </button>
                <button type="button" className="z-btn ctl-sm" onClick={() => patch((c) => recoverBreath(c, r.sheetId))}>
                  Recuperar
                </button>
                <button type="button" className="z-btn-ghost ctl-sm" aria-pressed={Boolean(r.caught)} onClick={() => patch((c) => toggleCaught(c, r.sheetId))}>
                  {r.caught ? 'Alcançado' : 'Marcar alcançado'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="min-h-5 font-typewriter text-[14px] text-z-ink2">
        {lastRoll}
      </p>
    </section>
  );
};

export const StealthPanel: React.FC<{ encounter: EncounterState; sheets: CharacterSheet[]; onUpdateEncounter: Update }> = ({
  encounter,
  sheets,
  onUpdateEncounter,
}) => {
  const st = encounter.scene?.stealth;
  if (!st) return null;
  const patch = (fn: (s: NonNullable<typeof st>) => NonNullable<typeof st>) =>
    onUpdateEncounter((prev) =>
      prev.scene?.stealth ? { ...prev, scene: { ...prev.scene, stealth: fn(prev.scene.stealth) } } : prev
    );

  return (
    <section aria-label="Furtividade" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-anton text-[40px] leading-none tabular-nums text-z-app">{st.round}</span>
          <span className="font-typewriter text-[13px] uppercase tracking-[0.06em] text-z-ink3">rodada</span>
          <span className="z-tag--pink">{st.phase === 'personagens' ? 'Fase dos personagens' : 'Fase das criaturas'}</span>
        </div>
        <button type="button" onClick={() => patch(nextStealthPhase)} className="z-btn-primary ctl-md">
          Próxima fase
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 font-typewriter text-[14px] text-z-ink2">
        <label>
          Área{' '}
          <input
            aria-label="Nome da área"
            value={st.areaName}
            onChange={(e) => patch((s) => ({ ...s, areaName: e.target.value }))}
            className="z-input w-56 px-2 py-1.5 text-[16px] sm:text-[14px]"
          />
        </label>
        <span className="inline-flex items-center gap-1">
          avanços
          <button type="button" className="z-btn flex h-8 w-8 items-center justify-center p-0" aria-label="Diminuir avanços da área" onClick={() => patch((s) => addProgress(s, -1))}>
            −
          </button>
          <span className="min-w-12 text-center font-anton text-[22px] tabular-nums text-z-paper">
            {st.areaProgress}/{st.areaNeed}
          </span>
          <button type="button" className="z-btn flex h-8 w-8 items-center justify-center p-0" aria-label="Aumentar avanços da área" onClick={() => patch((s) => addProgress(s, 1))}>
            +
          </button>
        </span>
        <label>
          exigidos{' '}
          <input
            type="number"
            min={1}
            max={12}
            aria-label="Avanços exigidos pela área"
            value={st.areaNeed}
            onChange={(e) => patch((s) => ({ ...s, areaNeed: clamp(Number(e.target.value) || 1, 1, 12) }))}
            className="z-input w-16 px-2 py-1.5 text-[16px] tabular-nums sm:text-[14px]"
          />
        </label>
      </div>

      <ul className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
        {sheets.map((sheet) => {
          const dice = st.hiding[sheet.id] ?? [];
          const hidden = isHidden(st, sheet.id);
          return (
            <li key={sheet.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="font-anton text-[18px] uppercase tracking-[0.04em] text-z-paper">{sheet.name}</span>
              <div className="flex flex-wrap items-center gap-2 font-typewriter text-[14px] text-z-ink2">
                <span className={hidden ? 'z-tag--outline' : 'z-tag--pink'}>{hidden ? 'escondido' : 'encontrado (d6 por rodada)'}</span>
                <span className="font-anton text-[20px] tabular-nums text-z-paper">{dice.length ? dice.join(' · ') : '—'}</span>
                <button
                  type="button"
                  className="z-btn ctl-sm gap-1.5"
                  onClick={() => patch((s) => rollHiding(s, sheet.id, [sheet.skills?.furtividade ?? 'd6', sheet.skills?.furtividade ?? 'd6']))}
                >
                  <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                  Teste de esconderijo
                </button>
                <button type="button" className="z-btn ctl-sm" disabled={dice.length === 0} onClick={() => patch((s) => setHidingDice(s, sheet.id, dice.slice(1)))}>
                  Descartar maior
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="space-y-2">
        <button
          type="button"
          className="z-btn-primary ctl-lg gap-2"
          onClick={() => patch((s) => runCreaturePhase(s).stealth)}
        >
          <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
          Rolar fase das criaturas (d10)
        </button>
        <p role="status" aria-live="polite" className="min-h-6 font-typewriter text-[15px] text-z-paper">
          {st.lastCreatureAction ?? 'Um jogador rola d10; resultados altos são melhores.'}
        </p>
        <details className="font-typewriter text-[13px] text-z-ink3">
          <summary className="cursor-pointer text-z-ink2">Tabela das criaturas</summary>
          <ol className="mt-2 space-y-1">
            {CREATURE_TABLE.map((row) => (
              <li key={row.d10}>
                <span className="tabular-nums text-z-paper">{row.d10}.</span> {row.text}
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
};
