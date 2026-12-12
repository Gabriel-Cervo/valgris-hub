import React from 'react';
import { CheckSquare, Square } from 'lucide-react';
import type { PointOfInterestEntry } from '../../../types';

interface PoiInteractionsResourcesProps {
  poi: PointOfInterestEntry;
  onToggleResourceTaken: (poi: PointOfInterestEntry, resourceIndex: number) => void;
}

/** Interações e ferramentas + recursos coletáveis do ponto de interesse. */
export const PoiInteractionsResources: React.FC<PoiInteractionsResourcesProps> = ({
  poi: selectedPoi,
  onToggleResourceTaken: toggleResourceTaken,
}) => (
    <div className="grid grid-cols-1 divide-y-2 divide-z-rule md:grid-cols-2 md:divide-x-2 md:divide-y-0">
      {selectedPoi.interactions.length > 0 ? (
        <div className="px-5 py-4">
          <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
            Interações e ferramentas
          </h3>
          <ul className="space-y-2.5 text-[14px] leading-relaxed">
            {selectedPoi.interactions.map((it, idx) => (
              <li key={idx}>
                <span className="font-medium text-z-paper">{it.name}: </span>
                <span className="text-z-ink2">{it.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {selectedPoi.resources.length > 0 ? (
        <div className="px-5 py-4">
          <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
            Recursos coletáveis
          </h3>
          <div className="divide-y divide-z-rule border-y-2 border-z-rule">
            {selectedPoi.resources.map((res, idx) => {
              const taken = Boolean(res.taken);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleResourceTaken(selectedPoi, idx)}
                  className="flex w-full items-start gap-2.5 py-2.5 text-left text-[14px] hover:bg-[#14110f]"
                >
                  {taken ? (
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
                  <div className="min-w-0 flex-1">
                    <span
                      className={`font-medium ${
                        taken ? 'line-through text-z-ink3' : 'text-z-paper'
                      }`}
                    >
                      {res.name}
                    </span>
                    {res.desc ? (
                      <p className="mt-0.5 text-z-ink2">{res.desc}</p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
);
