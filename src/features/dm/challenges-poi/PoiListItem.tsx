import React from 'react';
import type { PointOfInterestEntry } from '../../../types';
import { normalizePoiState } from '../dm-utils';

const STATE_TEXT_CLASS: Record<string, string> = {
  Intacto: 'text-z-ink2',
  Investigado: 'text-z-app',
  Esgotado: 'text-[#6bbd7a]',
};

interface PoiListItemProps {
  poi: PointOfInterestEntry;
  active: boolean;
  onSelect: (id: string) => void;
}

/** Item do índice de desafios: nome, estado, caso/cena e progresso das pistas. */
export const PoiListItem: React.FC<PoiListItemProps> = ({ poi, active, onSelect }) => {
  const normState = normalizePoiState(poi.state);
  const revealedCount = poi.information.filter((i) => i.revealed).length;
  const totalInfo = poi.information.length;
  return (
    <button
      type="button"
      onClick={() => onSelect(poi.id)}
      className={`w-full border-l-4 px-3 py-2.5 text-left ${
        active
          ? 'border-l-z-app bg-z-black text-z-paper'
          : 'border-l-transparent text-z-ink2 hover:bg-z-black/60 hover:text-z-paper'
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate font-anton text-[15px] uppercase tracking-[0.03em] text-z-paper">
          {poi.name}
        </span>
        <span
          className={`shrink-0 font-typewriter text-[12px] ${
            STATE_TEXT_CLASS[normState] ?? 'text-z-ink3'
          }`}
        >
          {normState}
        </span>
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-2 text-[12px] text-z-ink3">
        <span className="min-w-0 truncate">
          {[poi.caseName, poi.scene].filter(Boolean).join(' · ') || 'Avulso'}
        </span>
        {totalInfo > 0 ? (
          <span className="shrink-0 font-mono tabular-nums text-z-ink2">
            {revealedCount}/{totalInfo}
          </span>
        ) : null}
      </div>
    </button>
  );
};
