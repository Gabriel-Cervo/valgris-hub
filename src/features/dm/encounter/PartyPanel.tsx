import { clamp } from '../../../lib/math';
import React from 'react';
import type { CharacterSheet, PlayerSheetPatch } from '../../../types';
import { profileAccent } from '../../sheets/sheet-utils';
import { StatStepper } from './StatStepper';

interface PartyPanelProps {
  sheets: CharacterSheet[];
  onUpdateSheet: (sheetId: string, patch: PlayerSheetPatch) => void;
}

export const PartyPanel: React.FC<PartyPanelProps> = ({ sheets, onUpdateSheet }) => {
  const adjustSheetStat = (sheet: CharacterSheet, stat: 'pv' | 'pd' | 'pa', delta: number) => {
    const cur = sheet[stat];
    const nextVal = clamp(cur.current + delta, 0, cur.max);
    onUpdateSheet(sheet.id, {
      [stat]: { ...cur, current: nextVal },
    });
  };

  return (
    <section aria-labelledby="enc-party-heading">
      <div className="mb-4 flex min-h-9 items-center justify-between gap-2">
        <h2 id="enc-party-heading" className="z-tag text-[14px]">
          Grupo ({sheets.length})
        </h2>
        <span className="font-typewriter text-[12px] text-z-ink3">Ao vivo com Fichas</span>
      </div>

      <div className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
        {sheets.map((sheet) => {
          const allMarks = [...sheet.conditions, ...sheet.lesions, ...sheet.traumas];
          const accent = profileAccent(sheet.profile);

          return (
            <div key={sheet.id} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="inline-block h-3.5 w-3.5 shrink-0 rotate-45 border-2 border-z-black"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                  <span className="font-anton text-[20px] uppercase leading-none tracking-[0.04em] text-z-paper">
                    {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                  </span>
                  <span className="font-typewriter text-[12px] text-z-ink3">
                    {sheet.vocation}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2 text-[13px]">
                  {sheet.dreadDie ? (
                    <span className="z-tag--pink">Pavor {sheet.dreadDie}</span>
                  ) : null}

                  {sheet.pa.max > 0 ? (
                    <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-z-ink2">
                      <span>
                        PA {sheet.pa.current}/{sheet.pa.max}
                      </span>
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => adjustSheetStat(sheet, 'pa', -1)}
                          className="z-btn flex h-7 w-7 items-center justify-center p-0"
                          aria-label={`Diminuir PA de ${sheet.name}`}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustSheetStat(sheet, 'pa', 1)}
                          className="z-btn flex h-7 w-7 items-center justify-center p-0"
                          aria-label={`Aumentar PA de ${sheet.name}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* PV (rosa) e PD: só o número e um ajuste − valor + */}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <StatStepper
                  label="PV"
                  labelClass="text-z-app2"
                  sheetName={sheet.name}
                  current={sheet.pv.current}
                  max={sheet.pv.max}
                  onAdjust={(d) => adjustSheetStat(sheet, 'pv', d)}
                />
                <StatStepper
                  label="PD"
                  labelClass="text-z-paper"
                  sheetName={sheet.name}
                  current={sheet.pd.current}
                  max={sheet.pd.max}
                  onAdjust={(d) => adjustSheetStat(sheet, 'pd', d)}
                />
              </div>

              {allMarks.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {allMarks.map((m) => (
                    <span
                      key={m.id}
                      title={m.effect}
                      className="z-tag--outline"
                    >
                      {m.name}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};
