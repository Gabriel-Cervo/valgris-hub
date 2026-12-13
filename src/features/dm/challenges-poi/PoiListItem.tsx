import React from 'react';
import { Check, Clapperboard } from 'lucide-react';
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
  /** Está na cena de destino escolhida */
  inScene: boolean;
  /** Nome da cena de destino (para o rótulo do atalho) */
  sceneName: string;
  onSelect: (id: string) => void;
  /** Põe ou tira da cena de destino sem abrir o desafio, como o atalho das ameaças */
  onToggleScene: (poi: PointOfInterestEntry) => void;
}

/** Item do índice de desafios: nome, estado, progresso das pistas e atalho para a cena. */
export const PoiListItem: React.FC<PoiListItemProps> = ({
  poi,
  active,
  inScene,
  sceneName,
  onSelect,
  onToggleScene,
}) => {
  const normState = normalizePoiState(poi.state);
  const revealedCount = poi.information.filter((i) => i.revealed).length;
  const totalInfo = poi.information.length;
  return (
    <div className={`flex items-stretch ${active ? 'bg-z-black' : 'hover:bg-z-black/60'}`}>
      <button
        type="button"
        onClick={() => onSelect(poi.id)}
        aria-current={active ? 'true' : undefined}
        className={`min-w-0 flex-1 border-l-4 py-2 pl-3 pr-2 text-left ${
          active
            ? 'border-l-z-app text-z-paper'
            : 'border-l-transparent text-z-ink2 hover:text-z-paper'
        }`}
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="min-w-0 truncate py-0.5 font-anton text-[15px] uppercase leading-[1.35] tracking-[0.03em] text-z-paper">
            {poi.name}
          </span>
          <span className="flex shrink-0 items-baseline gap-2 font-typewriter text-[12px]">
            {totalInfo > 0 ? (
              <span className="font-mono tabular-nums text-z-ink3">
                {revealedCount}/{totalInfo}
              </span>
            ) : null}
            <span className={STATE_TEXT_CLASS[normState] ?? 'text-z-ink3'}>{normState}</span>
          </span>
        </div>
      </button>
      <button
        type="button"
        onClick={() => onToggleScene(poi)}
        aria-pressed={inScene}
        className={`z-btn my-1.5 mr-2 w-8 shrink-0 p-0 ${inScene ? 'is-active' : ''}`}
        aria-label={
          inScene ? `Tirar ${poi.name} de ${sceneName}` : `Pôr ${poi.name} em ${sceneName}`
        }
        title={inScene ? `Na cena “${sceneName}” (tirar)` : `Pôr em “${sceneName}”`}
      >
        {inScene ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Clapperboard className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
