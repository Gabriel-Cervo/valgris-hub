import React from 'react';
import { CheckSquare, Square } from 'lucide-react';
import type { ThreatEntry } from '../../../types';

interface ThreatLegendAnchorsProps {
  threat: ThreatEntry;
  resolvedAnchors: Record<string, boolean>;
  onToggleAnchor: (threatId: string, anchorIdx: number) => void;
}

/** Lenda e Âncoras / Enigma de Medo. */
export const ThreatLegendAnchors: React.FC<ThreatLegendAnchorsProps> = ({
  threat: selectedThreat,
  resolvedAnchors,
  onToggleAnchor: toggleAnchor,
}) => (
    <div className="border-l-[6px] border-l-z-app px-5 py-4">
      <h3 className="font-anton text-[16px] uppercase tracking-[0.05em] text-z-app">
        Lenda e Âncoras / Enigma de Medo
      </h3>

      {selectedThreat.legend ? (
        <p className="mt-2 font-typewriter text-[15px] italic leading-relaxed text-z-ink2">
          “{selectedThreat.legend}”
        </p>
      ) : null}

      {selectedThreat.anchors.length > 0 ? (
        <div className="mt-3 divide-y divide-z-rule border-y-2 border-z-rule">
          {selectedThreat.anchors.map((anc, idx) => {
            const checked = Boolean(resolvedAnchors[`${selectedThreat.id}::${idx}`]);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleAnchor(selectedThreat.id, idx)}
                className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-[#14110f]"
              >
                {checked ? (
                  <CheckSquare
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="mt-0.5 h-4 w-4 shrink-0 text-z-app"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 flex-1 text-[14px]">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className={`font-medium ${
                        checked ? 'line-through text-z-ink3' : 'text-z-paper'
                      }`}
                    >
                      {anc.name}
                    </span>
                    <span
                      className={`font-anton text-[12px] uppercase tracking-[0.05em] ${
                        checked ? 'text-[#6bbd7a]' : 'text-z-app'
                      }`}
                    >
                      {checked ? 'Destruída' : 'Ativa'}
                    </span>
                  </div>
                  {anc.desc ? (
                    <p className="mt-0.5 text-z-ink2">{anc.desc}</p>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
);
