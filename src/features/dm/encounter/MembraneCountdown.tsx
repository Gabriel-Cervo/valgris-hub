import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { MEMBRANE_STATES } from '../../../lib/op2-rules';
import type { EncounterState, MembraneState } from '../../../types';

interface MembraneCountdownProps {
  encounter: EncounterState;
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
}

export const MembraneCountdown: React.FC<MembraneCountdownProps> = ({
  encounter,
  onUpdateEncounter,
}) => {
  const currentMembraneObj =
    MEMBRANE_STATES.find((m) => m.id === encounter.membraneState) ?? MEMBRANE_STATES[1];
  const countdownMax = Math.max(1, encounter.countdownMax ?? 5);
  const countdownCurrent = Math.max(0, Math.min(countdownMax, encounter.countdownCurrent ?? 0));

  return (
  <section
    aria-label="Membrana e contagem regressiva"
    className="grid gap-8 border-t-[3px] border-z-paper pt-6 lg:grid-cols-2"
  >
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="z-title text-[24px] leading-none text-z-paper">Membrana</h2>
        <div
          role="group"
          aria-label="Estado da Membrana"
          className="flex flex-wrap items-center gap-1.5"
        >
          {MEMBRANE_STATES.map((ms) => {
            const active = encounter.membraneState === ms.id;
            return (
              <button
                key={ms.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onUpdateEncounter((prev) => ({
                    ...prev,
                    membraneState: ms.id as MembraneState,
                  }))
                }
                className={`z-btn ctl-sm ${active ? 'is-active -rotate-1' : ''}`}
              >
                {ms.label}
              </button>
            );
          })}
        </div>
      </div>
      <p className="font-typewriter text-[13px] leading-relaxed text-z-ink2">
        {currentMembraneObj.ruleSummary}
      </p>
    </div>

    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-[160px] flex-1 items-center gap-3">
          <h2 className="z-title shrink-0 text-[24px] leading-none text-z-paper">Contagem</h2>
          <input
            type="text"
            aria-label="Nome da contagem regressiva"
            value={encounter.countdownName ?? 'Contagem Regressiva da Cena'}
            onChange={(e) =>
              onUpdateEncounter((prev) => ({
                ...prev,
                countdownName: e.target.value,
              }))
            }
            className="w-full min-w-0 border-b-2 border-z-rule bg-transparent font-typewriter text-[14px] text-z-paper hover:border-z-paper focus:border-z-app focus:outline-none"
          />
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onUpdateEncounter((prev) => ({
                ...prev,
                countdownCurrent: Math.max(0, (prev.countdownCurrent ?? 0) - 1),
              }))
            }
            className="z-btn flex h-7 w-7 items-center justify-center p-0"
            aria-label="Diminuir contagem"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="min-w-[44px] text-center font-anton text-[20px] leading-none tabular-nums text-z-app2">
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
          <select
            aria-label="Máximo da contagem regressiva"
            value={countdownMax}
            onChange={(e) => {
              const nextMax = Number(e.target.value);
              onUpdateEncounter((prev) => ({
                ...prev,
                countdownMax: nextMax,
                countdownCurrent: Math.min(prev.countdownCurrent ?? 0, nextMax),
              }));
            }}
            className="z-input h-7 px-2 text-[13px] tabular-nums"
          >
            {[3, 4, 5, 6, 8, 10].map((m) => (
              <option key={m} value={m}>
                máx {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {Array.from({ length: countdownMax }).map((_, i) => {
          const filled = i < countdownCurrent;
          return (
            <button
              key={i}
              type="button"
              onClick={() =>
                onUpdateEncounter((prev) => ({
                  ...prev,
                  countdownCurrent: i + 1 === countdownCurrent ? i : i + 1,
                }))
              }
              className={`h-9 flex-1 border-[3px] ${
                filled
                  ? 'border-z-app2 bg-z-app2'
                  : 'border-z-rule bg-z-black hover:border-z-paper'
              }`}
              aria-label={`Marco ${i + 1} de ${countdownMax}`}
            />
          );
        })}
      </div>
    </div>
  </section>
  );
};
