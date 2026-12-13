import React from 'react';
import { CheckSquare, Square } from 'lucide-react';
import type { PoiInfoEntry } from '../../../types';

interface PoiInfoRowProps {
  entry: PoiInfoEntry;
  dt: number | null;
  /** Perícia escrita na linha (quando a lista não vem agrupada por perícia) */
  skill?: string;
  onToggle: () => void;
}

/** Uma pista: marca entregue/oculta com um clique. */
export const PoiInfoRow: React.FC<PoiInfoRowProps> = ({ entry, dt, skill, onToggle }) => {
  const revealed = Boolean(entry.revealed);
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-[#14110f]"
    >
      {revealed ? (
        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]" aria-hidden="true" />
      ) : (
        <Square className="mt-0.5 h-4 w-4 shrink-0 text-z-ink3" aria-hidden="true" />
      )}
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-2.5">
        {skill ? (
          <span className="shrink-0 font-anton text-[12px] uppercase tracking-[0.05em] text-z-ink3">
            {skill}
          </span>
        ) : null}
        {dt !== null ? (
          <span className="shrink-0 font-mono text-[13px] tabular-nums text-z-app">DT {dt}</span>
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
};
