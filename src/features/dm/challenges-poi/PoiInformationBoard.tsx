import React from 'react';
import { CheckSquare, Square } from 'lucide-react';
import type { PointOfInterestEntry } from '../../../types';
import type { groupPoiInformationBySkill } from '../dm-utils';

interface PoiInformationBoardProps {
  poi: PointOfInterestEntry;
  groupedInfo: ReturnType<typeof groupPoiInformationBySkill>;
  onToggleRevealed: (poi: PointOfInterestEntry, infoIndex: number) => void;
  onSetAllRevealed: (poi: PointOfInterestEntry, revealed: boolean) => void;
}

/** Quadro de Informações agrupado por Perícia e DT. */
export const PoiInformationBoard: React.FC<PoiInformationBoardProps> = ({
  poi: selectedPoi,
  groupedInfo,
  onToggleRevealed: toggleInfoRevealed,
  onSetAllRevealed: setAllInfoRevealed,
}) => (
    <div className="px-5 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h3 className="font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
            Quadro de Informações
          </h3>
          <span className="font-mono text-[13px] tabular-nums text-z-ink3">
            {selectedPoi.information.filter((i) => i.revealed).length}/
            {selectedPoi.information.length} entregues
          </span>
        </div>
        {selectedPoi.information.length > 0 ? (
          <div className="flex items-center gap-2 text-[13px]">
            <button
              type="button"
              onClick={() => setAllInfoRevealed(selectedPoi, true)}
              className="z-btn ctl-sm"
            >
              Marcar todas
            </button>
            <button
              type="button"
              onClick={() => setAllInfoRevealed(selectedPoi, false)}
              className="z-btn-ghost ctl-sm"
            >
              Resetar
            </button>
          </div>
        ) : null}
      </div>

      {groupedInfo.length === 0 ? (
        <p className="text-[14px] text-z-ink3">
          Nenhuma pista cadastrada neste ponto.
        </p>
      ) : (
        <div className="space-y-4">
          {groupedInfo.map((group) => (
            <div key={group.skill}>
              <div className="mb-1.5 font-anton text-[13px] uppercase tracking-[0.05em] text-z-ink3">
                {group.skill}
              </div>
              <div className="divide-y divide-z-rule border-y-2 border-z-rule">
                {group.entries.map(({ entry, index, dt }) => {
                  const revealed = Boolean(entry.revealed);
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => toggleInfoRevealed(selectedPoi, index)}
                      className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-[#14110f]"
                    >
                      {revealed ? (
                        <CheckSquare
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="mt-0.5 h-4 w-4 shrink-0 text-z-ink3"
                          aria-hidden="true"
                        />
                      )}
                      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-2.5">
                        {dt !== null ? (
                          <span className="shrink-0 font-mono text-[13px] tabular-nums text-z-app">
                            DT {dt}
                          </span>
                        ) : null}
                        <span
                          className={`text-[14px] leading-relaxed ${
                            revealed ? 'line-through text-z-ink3' : 'text-z-paper'
                          }`}
                        >
                          {entry.desc}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-anton text-[12px] uppercase tracking-[0.04em] ${
                          revealed ? 'text-[#6bbd7a]' : 'text-z-ink3'
                        }`}
                      >
                        {revealed ? 'Entregue' : 'Oculta'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
);
