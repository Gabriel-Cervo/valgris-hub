import React from 'react';
import { ATTRIBUTES } from '../../../lib/op2-rules';
import type { ThreatEntry } from '../../../types';

/** Faixa de PV/RD/atributos e linhas de presença, perícias, imunidades e opressão. */
export const ThreatVitalStats: React.FC<{ threat: ThreatEntry }> = ({ threat: selectedThreat }) => (
  <>
    <div className="grid grid-cols-1 divide-y-2 divide-z-rule md:grid-cols-4 md:divide-x-2 md:divide-y-0">
      <div className="px-5 py-3.5">
        <div className="font-typewriter text-[12px] uppercase text-z-ink3">PV</div>
        <div className="mt-0.5 font-anton text-[34px] leading-none tabular-nums text-z-app2">
          {selectedThreat.pv}
        </div>
      </div>
      <div className="px-5 py-3.5">
        <div className="font-typewriter text-[12px] uppercase text-z-ink3">RD</div>
        <div className="mt-1 font-anton text-[20px] leading-none text-z-paper">
          {selectedThreat.rd || '—'}
        </div>
      </div>
      <div className="px-5 py-3.5 md:col-span-2">
        <div className="font-typewriter text-[12px] uppercase text-z-ink3">
          Atributos (FÍS · MEN · EMO)
        </div>
        <div className="mt-0.5 flex items-baseline gap-3 font-anton text-[28px] leading-none tabular-nums text-z-app">
          <span title={ATTRIBUTES.fisico.label}>{selectedThreat.attributes.fisico}</span>
          <span className="text-z-ink3">/</span>
          <span title={ATTRIBUTES.mente.label}>{selectedThreat.attributes.mente}</span>
          <span className="text-z-ink3">/</span>
          <span title={ATTRIBUTES.emocao.label}>{selectedThreat.attributes.emocao}</span>
        </div>
      </div>
    </div>

    {/* Presença, Perícias, Imunidades e Opressão */}
    <div className="space-y-2 px-5 py-4 text-[14px] leading-relaxed">
      <div>
        <span className="font-typewriter text-z-ink3">Presença Perturbadora: </span>
        <span className="text-z-paper">{selectedThreat.presence || '—'}</span>
      </div>
      <div>
        <span className="font-typewriter text-z-ink3">Perícias: </span>
        <span className="text-z-paper">{selectedThreat.skillsText || '—'}</span>
      </div>
      {selectedThreat.immunities && selectedThreat.immunities !== '—' ? (
        <div>
          <span className="font-typewriter text-z-ink3">Imunidades: </span>
          <span className="text-z-paper">{selectedThreat.immunities}</span>
        </div>
      ) : null}
      {selectedThreat.oppression && selectedThreat.oppression !== '—' ? (
        <div>
          <span className="font-typewriter text-z-app">Opressão elemental: </span>
          <span className="text-z-paper">{selectedThreat.oppression}</span>
        </div>
      ) : null}
    </div>
  </>
);
