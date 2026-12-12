import { clamp } from '../../../lib/math';
import React from 'react';
import type { CharacterSheet, PlayerSheetPatch } from '../../../types';
import { profileAccent } from '../../sheets/sheet-utils';
import { SquarePipBar } from './SquarePipBar';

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

              {/* PV (rosa) e PD (branco) lado a lado */}
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="font-anton text-[13px] uppercase tracking-[0.06em] text-z-app2">
                      PV
                    </span>
                    <span className="font-mono text-[13px] tabular-nums text-z-paper">
                      {sheet.pv.current}/{sheet.pv.max}
                    </span>
                  </div>
                  <SquarePipBar
                    current={sheet.pv.current}
                    max={sheet.pv.max}
                    fillColor="#d65a6e"
                  />
                  <div className="grid grid-cols-4 divide-x-2 divide-z-rule border-2 border-z-rule bg-z-black">
                    {[-5, -1, +1, +5].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => adjustSheetStat(sheet, 'pv', d)}
                        className={`py-1 font-anton text-[13px] tabular-nums ${
                          d < 0
                            ? 'text-z-app2 hover:bg-z-app2 hover:text-z-black'
                            : 'text-z-paper hover:bg-z-paper hover:text-z-black'
                        }`}
                      >
                        {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="font-anton text-[13px] uppercase tracking-[0.06em] text-z-paper">
                      PD
                    </span>
                    <span className="font-mono text-[13px] tabular-nums text-z-paper">
                      {sheet.pd.current}/{sheet.pd.max}
                    </span>
                  </div>
                  <SquarePipBar
                    current={sheet.pd.current}
                    max={sheet.pd.max}
                    fillColor="#eee4d2"
                  />
                  <div className="grid grid-cols-4 divide-x-2 divide-z-rule border-2 border-z-rule bg-z-black">
                    {[-2, -1, +1, +2].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => adjustSheetStat(sheet, 'pd', d)}
                        className={`py-1 font-anton text-[13px] tabular-nums ${
                          d < 0
                            ? 'text-z-ink2 hover:bg-z-paper hover:text-z-black'
                            : 'text-z-paper hover:bg-z-paper hover:text-z-black'
                        }`}
                      >
                        {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                      </button>
                    ))}
                  </div>
                </div>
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
