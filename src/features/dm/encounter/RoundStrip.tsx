import React from 'react';
import { ArrowRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { COMBAT_PHASES } from '../../../lib/op2-rules';
import type { EncounterState } from '../../../types';
import { advanceEncounterPhase } from '../dm-utils';

interface RoundStripProps {
  encounter: EncounterState;
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
}

export const RoundStrip: React.FC<RoundStripProps> = ({ encounter, onUpdateEncounter }) => {
  const currentPhaseObj =
    COMBAT_PHASES.find((p) => p.id === encounter.currentPhase) ?? COMBAT_PHASES[0];

  const handleResetEncounter = () => {
    if (
      encounter.combatants.length > 0 &&
      !window.confirm('Reiniciar rodada para 1 e limpar todos os oponentes do encontro?')
    ) {
      return;
    }
    onUpdateEncounter((prev) => ({
      ...prev,
      active: false,
      round: 1,
      currentPhase: 'geral',
      combatants: [],
      countdownCurrent: 0,
    }));
  };

  return (
  <section aria-label="Controle da rodada e fases" className="space-y-3 border-b-[3px] border-z-paper pb-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-[200px] flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2.5 w-2.5 shrink-0 ${
              encounter.active ? 'bg-z-app2' : 'bg-z-empty'
            }`}
            title={encounter.active ? 'Encontro ativo' : 'Preparando cena'}
            aria-hidden="true"
          />
          <span className="font-gothic text-[18px] leading-none text-z-ink3">cena atual</span>
        </div>
        <input
          type="text"
          aria-label="Nome do encontro"
          value={encounter.name}
          onChange={(e) =>
            onUpdateEncounter((prev) => ({ ...prev, name: e.target.value }))
          }
          className="mt-1 w-full min-w-[180px] border-b-2 border-z-rule bg-transparent pb-0.5 font-anton text-[26px] uppercase leading-tight tracking-[0.03em] text-z-paper hover:border-z-paper focus:border-z-app focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Rodada */}
        <div className="inline-flex items-center gap-2">
          <span className="font-typewriter text-[12px] uppercase tracking-[0.06em] text-z-ink3">
            Rodada
          </span>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                onUpdateEncounter((prev) => ({
                  ...prev,
                  round: Math.max(1, prev.round - 1),
                }))
              }
              className="z-btn flex h-9 w-9 items-center justify-center p-0"
              aria-label="Diminuir rodada"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-[44px] px-1 text-center font-anton text-[40px] leading-none tabular-nums text-z-app">
              {encounter.round}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateEncounter((prev) => ({ ...prev, round: prev.round + 1 }))
              }
              className="z-btn flex h-9 w-9 items-center justify-center p-0"
              aria-label="Aumentar rodada"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3 Fases em grupo Zine */}
        <div
          role="group"
          aria-label="Fases de combate OP2 Beta 1.2"
          className="inline-flex flex-wrap items-center gap-1"
        >
          {COMBAT_PHASES.map((phase) => {
            const active = encounter.currentPhase === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onUpdateEncounter((prev) => ({
                    ...prev,
                    active: true,
                    currentPhase: phase.id,
                  }))
                }
                className={`z-btn ctl-md ${active ? 'is-active' : ''}`}
              >
                {phase.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Único botão primário */}
        <button
          type="button"
          onClick={() => onUpdateEncounter((prev) => advanceEncounterPhase(prev))}
          className="z-btn-primary ctl-md gap-1.5"
        >
          <span>Avançar fase</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleResetEncounter}
          className="z-btn-ghost ctl-sm gap-1"
          title="Reiniciar rodada e limpar oponentes"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Limpar</span>
        </button>
      </div>
    </div>

    {/* Resumo discreto só da fase ativa */}
    <p className="font-typewriter text-[13px] text-z-ink3">
      <span className="text-z-paper">{currentPhaseObj.label}:</span>{' '}
      {currentPhaseObj.desc}
    </p>
  </section>
  );
};
