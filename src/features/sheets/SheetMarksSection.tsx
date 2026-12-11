import React, { useEffect, useRef } from 'react';
import { Activity, Brain, Flame, X } from 'lucide-react';
import type { CharacterSheet, PlayerSheetPatch } from '../../types';
import { restoreAt, useUndoToast } from '../../components/UndoToast';

/** Lesões, traumas e condições ativas, com remoção e os atalhos para registrar novas marcas. */
interface SheetMarksSectionProps {
  sheet: CharacterSheet;
  canEditOperational: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
}

export const SheetMarksSection: React.FC<SheetMarksSectionProps> = ({ sheet, canEditOperational, onUpdateOperational }) => {
  const offerUndo = useUndoToast();
  // O "Desfazer" chega segundos depois: devolve a marca à lista mais recente, não à da hora da remoção
  const latestSheet = useRef(sheet);
  useEffect(() => {
    latestSheet.current = sheet;
  }, [sheet]);

  const MARK_LISTS = { condition: 'conditions', lesion: 'lesions', trauma: 'traumas' } as const;
  const MARK_NOUN = { condition: 'Condição', lesion: 'Lesão', trauma: 'Trauma' } as const;

  const handleRemoveMark = (kind: 'condition' | 'lesion' | 'trauma', id: string) => {
    if (!canEditOperational) return;
    const key = MARK_LISTS[kind];
    const list = sheet[key];
    const index = list.findIndex((c) => c.id === id);
    const removed = list[index];
    if (!removed) return;
    onUpdateOperational({ [key]: list.filter((c) => c.id !== id) });
    offerUndo(
      <>
        {MARK_NOUN[kind]} <strong className="font-medium">{removed.name}</strong> removida.
      </>,
      () => onUpdateOperational({ [key]: restoreAt(latestSheet.current[key], index, removed) })
    );
  };
  const totalActiveMarks = sheet.lesions.length + sheet.traumas.length + sheet.conditions.length;

  return (
    <>
      {totalActiveMarks > 0 ? (
        <section
          aria-labelledby="section-marks"
          className="border-t border-crimson-line pt-5"
        >
          <h2
            id="section-marks"
            className="font-display text-[22px] font-semibold leading-tight text-crimson-text"
          >
            Sequelas e condições ({totalActiveMarks})
          </h2>

          <div className="mt-3 divide-y divide-line-subtle">
            {sheet.lesions.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 border-l-2 border-l-crimson py-2.5 pl-3 text-[13px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-medium text-crimson-text">
                    <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.name}</span>
                    {item.permanent ? (
                      <span className="text-ink-muted">(Permanente)</span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[14px] text-ink-secondary">{item.effect}</p>
                </div>
                {canEditOperational ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveMark('lesion', item.id)}
                    aria-label={`Remover lesão ${item.name}`}
                    className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}

            {sheet.traumas.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 border-l-2 border-l-valgris py-2.5 pl-3 text-[13px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-medium text-valgris-bright">
                    <Brain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.name}</span>
                  </div>
                  <p className="mt-0.5 text-[14px] text-ink-secondary">{item.effect}</p>
                </div>
                {canEditOperational ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveMark('trauma', item.id)}
                    aria-label={`Remover trauma ${item.name}`}
                    className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}

            {sheet.conditions.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 border-l-2 border-l-brass py-2.5 pl-3 text-[13px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-medium text-brass">
                    <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.name}</span>
                  </div>
                  <p className="mt-0.5 text-[14px] text-ink-secondary">{item.effect}</p>
                </div>
                {canEditOperational ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveMark('condition', item.id)}
                    aria-label={`Remover condição ${item.name}`}
                    className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
};
