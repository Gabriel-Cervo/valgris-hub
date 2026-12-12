import React from 'react';
import type { ThreatEntry } from '../../../types';

/** Habilidades e Estratégia lado a lado. */
export const ThreatAbilitiesStrategy: React.FC<{ threat: ThreatEntry }> = ({
  threat: selectedThreat,
}) => (
    <div className="grid grid-cols-1 divide-y-2 divide-z-rule md:grid-cols-2 md:divide-x-2 md:divide-y-0">
      <div className="px-5 py-4">
        <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
          Habilidades
        </h3>
        {selectedThreat.abilities.length === 0 ? (
          <p className="text-[14px] text-z-ink3">Sem habilidades especiais.</p>
        ) : (
          <ul className="space-y-2.5 text-[14px] leading-relaxed">
            {selectedThreat.abilities.map((hab, idx) => (
              <li key={idx}>
                <span className="font-medium text-z-paper">{hab.name}: </span>
                <span className="text-z-ink2">{hab.desc}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="px-5 py-4">
        <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
          Estratégia e roteiro por rodada
        </h3>
        {selectedThreat.strategy.length === 0 ? (
          <p className="text-[14px] text-z-ink3">Sem roteiro definido.</p>
        ) : (
          <ul className="space-y-2.5 text-[14px] leading-relaxed">
            {selectedThreat.strategy.map((st, idx) => (
              <li key={idx}>
                <span className="font-medium text-z-paper">{st.name}: </span>
                <span className="text-z-ink2">{st.desc}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
);
