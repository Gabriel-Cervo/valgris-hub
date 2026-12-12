import React from 'react';
import { Swords } from 'lucide-react';
import { ELEMENTS } from '../../../lib/op2-rules';
import type { ThreatEntry } from '../../../types';
import { ELEMENT_STYLE_MAP, THREAT_ROLE_LABELS } from '../dm-utils';

interface ThreatListItemProps {
  threat: ThreatEntry;
  active: boolean;
  onSelect: (id: string) => void;
  /** Adiciona 1 instância ao encontro atual sem abrir a ficha. */
  onQuickAdd?: (threat: ThreatEntry) => void;
}

/** Item do índice do bestiário: elemento, nome, PV, papel/nível e caso, com atalho para o encontro. */
export const ThreatListItem: React.FC<ThreatListItemProps> = ({
  threat,
  active,
  onSelect,
  onQuickAdd,
}) => {
  const style = ELEMENT_STYLE_MAP[threat.element];
  return (
    <div className={`flex items-stretch ${active ? 'bg-z-black' : 'hover:bg-z-black/60'}`}>
      <button
        type="button"
        onClick={() => onSelect(threat.id)}
        className={`flex min-w-0 flex-1 items-start gap-2.5 border-l-4 px-3 py-2.5 text-left ${
          active ? 'border-l-z-app text-z-paper' : 'border-l-transparent text-z-ink2 hover:text-z-paper'
        }`}
      >
        <span
          className="mt-1.5 h-2 w-2 shrink-0"
          style={{ backgroundColor: style.accent }}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate font-anton text-[15px] uppercase tracking-[0.03em] text-z-paper">
              {threat.name}
            </span>
            <span className="shrink-0 font-mono text-[13px] tabular-nums text-z-app2">
              PV {threat.pv}
            </span>
          </div>
          <div className="mt-0.5 truncate font-typewriter text-[12px] text-z-ink3">
            {ELEMENTS[threat.element].label} · {THREAT_ROLE_LABELS[threat.role]} · Nv.{' '}
            {threat.level}
          </div>
          {threat.caseName ? (
            <div className="mt-0.5 truncate text-[12px] text-z-ink3">
              {threat.caseName}
            </div>
          ) : null}
        </div>
      </button>
      {onQuickAdd ? (
        <button
          type="button"
          onClick={() => onQuickAdd(threat)}
          className="z-btn my-2 mr-2 w-9 shrink-0 p-0"
          aria-label={`Adicionar ${threat.name} ao encontro`}
          title="Adicionar ao encontro"
        >
          <Swords className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
};
