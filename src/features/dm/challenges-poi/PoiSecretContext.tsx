import React from 'react';
import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import type { PointOfInterestEntry } from '../../../types';

interface PoiSecretContextProps {
  poi: PointOfInterestEntry;
  open: boolean;
  onToggle: () => void;
}

/** Callout recolhido de Contexto Secreto do Mestre. */
export const PoiSecretContext: React.FC<PoiSecretContextProps> = ({
  poi: selectedPoi,
  open: contextOpen,
  onToggle,
}) => (
    <div className="border-l-[6px] border-l-z-app2 bg-[#140a10]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={contextOpen}
        className="flex w-full items-center justify-between gap-2 px-5 py-3 text-left font-anton text-[14px] uppercase tracking-[0.04em] text-z-app2 hover:bg-[#1c0e17]"
      >
        <span className="inline-flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Contexto secreto do Mestre (recolhido por padrão)
        </span>
        {contextOpen ? (
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
      </button>
      {contextOpen ? (
        <div className="border-t-2 border-z-app2/40 px-5 py-3.5 text-[14px] leading-relaxed text-z-paper">
          <p className="whitespace-pre-wrap">{selectedPoi.context}</p>
          {selectedPoi.persistentState ? (
            <div className="mt-3 border-t border-z-rule pt-2.5 text-z-ink2">
              <span className="font-medium text-z-paper">Estado persistente: </span>
              {selectedPoi.persistentState}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
);
