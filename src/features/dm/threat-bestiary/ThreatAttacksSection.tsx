import React from 'react';
import { Dices, Eye, EyeOff } from 'lucide-react';
import type { NamedDescription, ThreatEntry } from '../../../types';
import { parseThreatAttackDice } from '../dm-utils';

interface ThreatAttacksSectionProps {
  threat: ThreatEntry;
  onRollAttack: (threat: ThreatEntry, attack: NamedDescription, secret: boolean) => void;
}

/** Ataques com rolagem de 1 clique (Secreto / Público). */
export const ThreatAttacksSection: React.FC<ThreatAttacksSectionProps> = ({
  threat: selectedThreat,
  onRollAttack,
}) => (
    <div className="px-5 py-4">
      <h3 className="mb-3 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
        Ataques
      </h3>
      {selectedThreat.attacks.length === 0 ? (
        <p className="text-[14px] text-z-ink3">Nenhum ataque listado.</p>
      ) : (
        <div className="divide-y divide-z-rule border-y-2 border-z-rule">
          {selectedThreat.attacks.map((atk, idx) => {
            const parsed = parseThreatAttackDice(atk, selectedThreat);
            return (
              <div
                key={`${atk.name}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-[200px] flex-1">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="font-anton text-[16px] uppercase tracking-[0.03em] text-z-paper">
                      {atk.name}
                    </span>
                    <span className="font-mono text-[13px] text-z-app">
                      {parsed.dice.join(' + ')}
                    </span>
                    {parsed.damageFormula ? (
                      <span className="font-mono text-[13px] text-z-app2">
                        · Dano {parsed.damageFormula}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[14px] leading-relaxed text-z-ink2">
                    {atk.desc}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRollAttack(selectedThreat, atk, true)}
                    className="z-btn ctl-md gap-1.5"
                    title="Rolar ataque em segredo (visível apenas no Escudo do DM)"
                  >
                    <EyeOff className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
                    <Dices className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Secreto
                  </button>
                  <button
                    type="button"
                    onClick={() => onRollAttack(selectedThreat, atk, false)}
                    className="z-btn ctl-md gap-1.5"
                    title="Rolar ataque abertamente no histórico público"
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0 text-z-app2" aria-hidden="true" />
                    Público
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
);
