import React from 'react';
import { Lock, Unlock } from 'lucide-react';
import type { PointOfInterestEntry } from '../../../types';
import { poiInfoLockedBy } from '../dm-utils';
import { PoiInfoRow } from './PoiInfoRow';

interface PoiAccessChallengesProps {
  poi: PointOfInterestEntry;
  resolvedAccess: Record<string, boolean>;
  onToggle: (poiId: string, idx: number) => void;
  onToggleInfoRevealed: (poi: PointOfInterestEntry, infoIndex: number) => void;
}

/**
 * Desafios de Acesso: bloqueios que o Mestre marca como resolvidos.
 * As pistas que cada um tranca aparecem logo abaixo dele.
 */
export const PoiAccessChallenges: React.FC<PoiAccessChallengesProps> = ({
  poi: selectedPoi,
  resolvedAccess,
  onToggle: toggleAccessChallenge,
  onToggleInfoRevealed,
}) => (
  <div className="px-5 py-4">
    <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
      Desafios de Acesso
    </h3>
    <div className="divide-y divide-z-rule border-y-2 border-z-rule">
      {selectedPoi.challenges.map((ch, idx) => {
        const solved = Boolean(resolvedAccess[`${selectedPoi.id}::${idx}`]);
        const locked = poiInfoLockedBy(selectedPoi, ch.name).flatMap((group) =>
          group.entries.map((e) => ({ ...e, skill: group.skill }))
        );
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={() => toggleAccessChallenge(selectedPoi.id, idx)}
              className="flex w-full items-start justify-between gap-3 py-2.5 text-left hover:bg-[#14110f]"
            >
              <div className="flex min-w-0 items-start gap-3">
                {solved ? (
                  <Unlock className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]" aria-hidden="true" />
                ) : (
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div
                    className={`text-[14px] font-medium ${
                      solved ? 'line-through text-z-ink3' : 'text-z-paper'
                    }`}
                  >
                    {ch.name}
                  </div>
                  {ch.desc ? <p className="mt-0.5 text-[14px] text-z-ink2">{ch.desc}</p> : null}
                </div>
              </div>
              <span
                className={`shrink-0 font-anton text-[12px] uppercase tracking-[0.04em] ${
                  solved ? 'text-[#6bbd7a]' : 'text-z-app'
                }`}
              >
                {solved ? 'Resolvido' : 'Bloqueado'}
              </span>
            </button>
            {locked.length > 0 ? (
              <div
                role="group"
                aria-label={`Pistas atrás de ${ch.name}`}
                className="mb-2.5 ml-[7px] border-l-2 border-z-rule pl-5"
              >
                <div className="font-typewriter text-[12px] uppercase text-z-ink3">
                  {solved ? 'Pistas liberadas' : 'Pistas atrás deste bloqueio'}
                </div>
                <div className="divide-y divide-z-rule">
                  {locked.map(({ entry, index, dt, skill }) => (
                    <PoiInfoRow
                      key={index}
                      entry={entry}
                      dt={dt}
                      skill={skill}
                      onToggle={() => onToggleInfoRevealed(selectedPoi, index)}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  </div>
);
