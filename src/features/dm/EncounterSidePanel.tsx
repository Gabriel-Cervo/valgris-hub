import { clamp } from '../../lib/math';
import React from 'react';
import { ArrowRight, Minus, Plus, Swords, Timer, Trash2 } from 'lucide-react';
import { COMBAT_PHASES, MEMBRANE_STATES } from '../../lib/op2-rules';
import type { CharacterSheet, EncounterState, PointOfInterestEntry } from '../../types';
import { adjustCombatantHp, advanceEncounterPhase } from './dm-utils';

interface EncounterSidePanelProps {
  encounter: EncounterState;
  sheets: CharacterSheet[];
  challenges: PointOfInterestEntry[];
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
  onOpenFullEncounter: () => void;
}

export const EncounterSidePanel: React.FC<EncounterSidePanelProps> = ({
  encounter,
  sheets,
  challenges,
  onUpdateEncounter,
  onOpenFullEncounter,
}) => {
  const scenePois = (encounter.poiIds ?? [])
    .map((id) => challenges.find((c) => c.id === id))
    .filter((c): c is PointOfInterestEntry => !!c);
  const phaseObj =
    COMBAT_PHASES.find((p) => p.id === encounter.currentPhase) ?? COMBAT_PHASES[0];
  const membraneObj =
    MEMBRANE_STATES.find((m) => m.id === encounter.membraneState) ?? MEMBRANE_STATES[1];
  const countdownMax = Math.max(1, encounter.countdownMax ?? 5);
  const countdownCurrent = clamp(encounter.countdownCurrent ?? 0, 0, countdownMax);

  return (
    <aside className="z-panel flex flex-col divide-y-2 divide-z-rule xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6.5rem)] xl:overflow-y-auto">
      {/* Cabeçalho Zine */}
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Swords className="h-4 w-4 shrink-0 text-z-app2" aria-hidden="true" />
          <h2 className="z-title text-[22px] leading-none text-z-paper">Encontro</h2>
        </div>
        <button
          type="button"
          onClick={onOpenFullEncounter}
          className="z-btn ctl-sm"
        >
          Expandir
        </button>
      </div>

      {/* Rodada + Fase + Membrana */}
      <div className="space-y-2.5 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-anton text-[13px] uppercase tracking-[0.06em] tabular-nums text-z-app">
              Rodada {encounter.round}
            </div>
            <div className="truncate font-anton text-[16px] uppercase tracking-[0.03em] text-z-paper">
              {phaseObj.label}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateEncounter((prev) => advanceEncounterPhase(prev))}
            className="z-btn-primary ctl-md shrink-0 gap-1"
          >
            Avançar
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="font-typewriter text-[13px] text-z-ink3">
          Membrana: <span className="text-z-paper">{membraneObj.label}</span>
        </div>
      </div>

      {/* Contagem regressiva */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 text-[13px]">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-typewriter text-z-ink2">
          <Timer className="h-3.5 w-3.5 shrink-0 text-z-app2" aria-hidden="true" />
          <span className="truncate">{encounter.countdownName || 'Contagem'}</span>
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onUpdateEncounter((prev) => ({
                ...prev,
                countdownCurrent: Math.max(0, (prev.countdownCurrent ?? 0) - 1),
              }))
            }
            className="z-btn flex h-7 w-7 items-center justify-center p-0"
            aria-label="Reduzir contagem"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="min-w-[40px] text-center font-anton text-[15px] tabular-nums text-z-app2">
            {countdownCurrent}/{countdownMax}
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateEncounter((prev) => ({
                ...prev,
                countdownCurrent: Math.min(countdownMax, (prev.countdownCurrent ?? 0) + 1),
              }))
            }
            className="z-btn flex h-7 w-7 items-center justify-center p-0"
            aria-label="Avançar contagem"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Oponentes ativos */}
      <div className="px-4 py-3">
        <div className="mb-2">
          <span className="z-tag--pink">Oponentes ({encounter.combatants.length})</span>
        </div>
        {encounter.combatants.length === 0 ? (
          <p className="text-[13px] text-z-ink3">
            Use “+ Encontro” nas ameaças para adicionar à cena.
          </p>
        ) : (
          <div className="divide-y divide-z-rule">
            {encounter.combatants.map((cmb) => (
              <div
                key={cmb.id}
                className={`py-2.5 first:pt-0 last:pb-0 ${cmb.pvCurrent <= 0 ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="min-w-0 truncate font-anton text-[15px] uppercase tracking-[0.03em] text-z-paper">
                    {cmb.name}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono tabular-nums text-z-app2">
                      {cmb.pvCurrent}/{cmb.pvMax}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateEncounter((prev) => ({
                          ...prev,
                          combatants: prev.combatants.filter((item) => item.id !== cmb.id),
                        }))
                      }
                      className="flex h-6 w-6 items-center justify-center text-z-ink3 hover:text-z-app2"
                      aria-label={`Remover ${cmb.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="mt-1.5 grid grid-cols-4 divide-x-2 divide-z-rule border-2 border-z-rule bg-z-black">
                  {[-5, -1, +1, +5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        onUpdateEncounter((prev) => adjustCombatantHp(prev, cmb.id, d))
                      }
                      className={`py-1 font-anton text-[13px] tabular-nums ${
                        d < 0
                          ? 'text-z-app2 hover:bg-z-app2 hover:text-z-black'
                          : 'text-z-paper hover:bg-z-paper hover:text-z-black'
                      }`}
                    >
                      {d > 0 ? `+${d}` : d}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Desafios na cena */}
      {scenePois.length > 0 ? (
        <div className="px-4 py-3">
          <div className="mb-2">
            <span className="z-tag">Desafios ({scenePois.length})</span>
          </div>
          <ul className="divide-y divide-z-rule">
            {scenePois.map((poi) => (
              <li
                key={poi.id}
                className="flex items-baseline justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
              >
                <span className="min-w-0 truncate font-anton text-[14px] uppercase tracking-[0.03em] text-z-paper">
                  {poi.name}
                </span>
                <span className="shrink-0 font-mono text-[12px] tabular-nums text-z-ink2">
                  {poi.information.filter((i) => i.revealed).length}/{poi.information.length}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Grupo compacto */}
      <div className="px-4 py-3">
        <div className="mb-2">
          <span className="z-tag">Grupo (PV · PD)</span>
        </div>
        <div className="divide-y divide-z-rule">
          {sheets.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 py-1.5 text-[13px] first:pt-0 last:pb-0"
            >
              <span className="min-w-0 truncate font-anton text-[14px] uppercase tracking-[0.03em] text-z-paper">
                {s.alias || s.name}
              </span>
              <span className="inline-flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                <span className="text-z-app2">
                  PV {s.pv.current}/{s.pv.max}
                </span>
                <span className="text-z-paper">
                  PD {s.pd.current}/{s.pd.max}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
