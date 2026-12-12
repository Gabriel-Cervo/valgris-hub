import React, { useState } from 'react';
import { COMBAT_PHASES } from '../../../lib/op2-rules';
import type { EncounterState, RollResult } from '../../../types';

interface NotesAndRollsProps {
  encounter: EncounterState;
  rollHistory: RollResult[];
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
}

export const NotesAndRolls: React.FC<NotesAndRollsProps> = ({
  encounter,
  rollHistory,
  onUpdateEncounter,
}) => {
  const [extrasOpen, setExtrasOpen] = useState<boolean>(
    () => Boolean(encounter.dmNotes?.trim()) || rollHistory.some((roll) => roll.kind !== 'rest')
  );
  const currentPhaseObj =
    COMBAT_PHASES.find((p) => p.id === encounter.currentPhase) ?? COMBAT_PHASES[0];
  const recentRolls = rollHistory.filter((roll) => roll.kind !== 'rest').slice(0, 8);

  return (
  <section className="border-t-2 border-z-rule pt-3">
    <button
      type="button"
      onClick={() => setExtrasOpen((v) => !v)}
      aria-expanded={extrasOpen}
      className="z-btn-ghost flex w-full items-center justify-between px-1 py-2 text-left"
    >
      <span className="font-anton text-[15px] uppercase tracking-[0.06em] text-z-paper">
        Notas do encontro e últimas rolagens ({recentRolls.length})
      </span>
      <span
        aria-hidden="true"
        className="inline-block text-z-ink3"
        style={{ transform: extrasOpen ? 'rotate(90deg)' : 'none' }}
      >
        ▸
      </span>
    </button>

    {extrasOpen ? (
      <div className="mt-3 grid gap-6 pb-2 lg:grid-cols-2">
        <div>
          <label className="block font-typewriter text-[13px] text-z-ink2">
            Notas da cena ({currentPhaseObj.shortLabel})
            <textarea
              rows={3}
              value={encounter.dmNotes}
              onChange={(e) =>
                onUpdateEncounter((prev) => ({ ...prev, dmNotes: e.target.value }))
              }
              placeholder="Zonas da cena, reforços na rodada 3, condições ambientais…"
              className="z-input mt-2 w-full px-3 py-2 font-typewriter text-[14px] leading-relaxed"
            />
          </label>
        </div>

        <div>
          <div className="mb-2 font-typewriter text-[13px] text-z-ink2">
            Últimas rolagens ({recentRolls.length})
          </div>
          {recentRolls.length === 0 ? (
            <p className="text-[13px] text-z-ink3">
              Nenhuma rolagem registrada ainda.
            </p>
          ) : (
            <div className="max-h-36 divide-y divide-z-rule overflow-y-auto border-y-2 border-z-rule">
              {recentRolls.map((roll) => (
                <div
                  key={roll.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    {roll.secret ? (
                      <span className="z-tag shrink-0">Secreta</span>
                    ) : null}
                    <span className="truncate font-anton uppercase tracking-[0.03em] text-z-paper">
                      {roll.actorName}
                    </span>
                    <span className="truncate text-z-ink3">{roll.label}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                    <span className="text-z-ink3">
                      [{roll.dice.map((d) => `${d.value}`).join(', ')}]
                    </span>
                    <span
                      className={
                        roll.isCritSuccess
                          ? 'text-[#6bbd7a]'
                          : roll.isCritFailure
                            ? 'text-z-app2'
                            : 'text-z-paper'
                      }
                    >
                      {roll.total}
                    </span>
                    <span className="text-z-ink2">RA {roll.ra}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    ) : null}
  </section>
  );
};
