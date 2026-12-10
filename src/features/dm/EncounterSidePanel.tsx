import React from 'react';
import { ArrowRight, Minus, Plus, Swords, Timer, Trash2 } from 'lucide-react';
import { COMBAT_PHASES, MEMBRANE_STATES } from '../../lib/op2-rules';
import type { CharacterSheet, EncounterState } from '../../types';
import { adjustCombatantHp, advanceEncounterPhase } from './dm-utils';

interface EncounterSidePanelProps {
  encounter: EncounterState;
  sheets: CharacterSheet[];
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
  onOpenFullEncounter: () => void;
}

export const EncounterSidePanel: React.FC<EncounterSidePanelProps> = ({
  encounter,
  sheets,
  onUpdateEncounter,
  onOpenFullEncounter,
}) => {
  const phaseObj =
    COMBAT_PHASES.find((p) => p.id === encounter.currentPhase) ?? COMBAT_PHASES[0];
  const membraneObj =
    MEMBRANE_STATES.find((m) => m.id === encounter.membraneState) ?? MEMBRANE_STATES[1];
  const countdownMax = Math.max(1, encounter.countdownMax ?? 5);
  const countdownCurrent = Math.max(0, Math.min(countdownMax, encounter.countdownCurrent ?? 0));

  return (
    <aside className="dossier-frame flex flex-col divide-y divide-line xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6.5rem)] xl:overflow-y-auto">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <Swords className="h-4 w-4 shrink-0 text-crimson-text" aria-hidden="true" />
          <h2 className="font-display text-[18px] font-semibold text-ink">Encontro ao vivo</h2>
        </div>
        <button
          type="button"
          onClick={onOpenFullEncounter}
          className="btn-ghost px-2 py-1 text-[13px] font-medium text-ink-secondary"
        >
          Expandir
        </button>
      </div>

      {/* Rodada + Fase + Membrana */}
      <div className="space-y-2.5 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[13px] tabular-nums text-ink-muted">
              Rodada {encounter.round}
            </div>
            <div className="truncate text-[14px] font-medium text-ink">{phaseObj.label}</div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateEncounter((prev) => advanceEncounterPhase(prev))}
            className="btn-secondary inline-flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium"
          >
            Avançar
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="text-[13px] text-ink-muted">Membrana: {membraneObj.label}</div>
      </div>

      {/* Contagem regressiva */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 text-[13px]">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink-secondary">
          <Timer className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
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
            className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink"
            aria-label="Reduzir contagem"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="min-w-[40px] text-center font-mono text-[13px] font-medium tabular-nums text-ink">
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
            className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink"
            aria-label="Avançar contagem"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Oponentes ativos */}
      <div className="px-4 py-3">
        <div className="mb-2 text-[13px] font-medium text-ink-muted">
          Oponentes ({encounter.combatants.length})
        </div>
        {encounter.combatants.length === 0 ? (
          <p className="text-[13px] text-ink-muted">
            Use “+ Encontro” nas ameaças para adicionar à cena.
          </p>
        ) : (
          <div className="divide-y divide-line-subtle">
            {encounter.combatants.map((cmb) => (
              <div
                key={cmb.id}
                className={`py-2.5 first:pt-0 last:pb-0 ${cmb.pvCurrent <= 0 ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="min-w-0 truncate font-medium text-ink">{cmb.name}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono font-medium tabular-nums text-crimson-text">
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
                      className="text-ink-muted hover:text-crimson-text"
                      aria-label={`Remover ${cmb.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="mt-1.5 grid grid-cols-4 divide-x divide-line border border-line rounded-[2px] bg-canvas">
                  {[-5, -1, +1, +5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        onUpdateEncounter((prev) => adjustCombatantHp(prev, cmb.id, d))
                      }
                      className={`py-1 font-mono text-[13px] font-medium tabular-nums ${
                        d < 0
                          ? 'text-crimson-text hover:bg-crimson-wash'
                          : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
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

      {/* Grupo compacto */}
      <div className="px-4 py-3">
        <div className="mb-2 text-[13px] font-medium text-ink-muted">Grupo (PV · PD)</div>
        <div className="divide-y divide-line-subtle">
          {sheets.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 py-1.5 text-[13px] first:pt-0 last:pb-0"
            >
              <span className="min-w-0 truncate font-medium text-ink">
                {s.alias || s.name}
              </span>
              <span className="inline-flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                <span className="text-crimson-text">
                  PV {s.pv.current}/{s.pv.max}
                </span>
                <span className="text-valgris-bright">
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
