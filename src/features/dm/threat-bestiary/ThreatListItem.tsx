import React from 'react';
import { ELEMENTS } from '../../../lib/op2-rules';
import type { ThreatEntry } from '../../../types';
import { ELEMENT_STYLE_MAP, THREAT_ROLE_LABELS } from '../dm-utils';

interface ThreatListItemProps {
  threat: ThreatEntry;
  active: boolean;
  onSelect: (id: string) => void;
}

/** Item do índice do bestiário: elemento, nome, PV, papel/nível e caso. */
export const ThreatListItem: React.FC<ThreatListItemProps> = ({ threat, active, onSelect }) => {
  const style = ELEMENT_STYLE_MAP[threat.element];
  return (
    <button
      type="button"
      onClick={() => onSelect(threat.id)}
      className={`flex w-full items-start gap-2.5 border-l-4 px-3 py-2.5 text-left ${
        active
          ? 'border-l-z-app bg-z-black text-z-paper'
          : 'border-l-transparent text-z-ink2 hover:bg-z-black/60 hover:text-z-paper'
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
  );
};
