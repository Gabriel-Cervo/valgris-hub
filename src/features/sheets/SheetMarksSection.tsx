import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { CharacterSheet, PlayerSheetPatch } from '../../types';
import { restoreAt, useUndoToast } from '../../components/UndoToast';

interface SheetMarksSectionProps {
  sheet: CharacterSheet;
  canEditOperational: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onOpenOp2Modal: (mode: 'lesion' | 'trauma' | 'condition') => void;
  onCycleDread: () => void;
}

/**
 * Etiquetas abaixo do retrato no computador e no rodapé no celular (§3.1 / §8.4):
 * condição em --main, lesão em branco, trauma só com borda, seguidos por + Pavor / + Lesão / + Trauma / + Condição.
 */
export const SheetMarksSection: React.FC<SheetMarksSectionProps> = ({
  sheet,
  canEditOperational,
  onUpdateOperational,
  onOpenOp2Modal,
  onCycleDread,
}) => {
  const offerUndo = useUndoToast();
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
        {MARK_NOUN[kind]} <strong>{removed.name}</strong> removida.
      </>,
      () => onUpdateOperational({ [key]: restoreAt(latestSheet.current[key], index, removed) })
    );
  };

  return (
    <section
      aria-label="Condições, lesões, traumas e pavor"
      className="flex flex-wrap items-center gap-2.5 border-t-[3px] border-z-rule pt-4"
    >
      {/* Condições ativas: etiqueta --main */}
      {sheet.conditions.map((item) => (
        <span key={item.id} className="z-tag inline-flex items-center gap-1.5 text-[15px]">
          <button
            type="button"
            onClick={() => onOpenOp2Modal('condition')}
            title={item.effect || item.name}
            className="bg-transparent p-0 text-inherit"
          >
            {item.name}
          </button>
          {canEditOperational ? (
            <button
              type="button"
              onClick={() => handleRemoveMark('condition', item.id)}
              aria-label={`Remover condição ${item.name}`}
              className="no-hit inline-flex h-6 w-6 items-center justify-center bg-transparent p-0 text-inherit hover:opacity-70"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </span>
      ))}

      {/* Lesões ativas: etiqueta branca */}
      {sheet.lesions.map((item) => (
        <span key={item.id} className="z-tag z-tag--paper inline-flex items-center gap-1.5 text-[15px]">
          <button
            type="button"
            onClick={() => onOpenOp2Modal('lesion')}
            title={item.effect || item.name}
            className="bg-transparent p-0 text-inherit"
          >
            {item.name}
            {item.permanent ? ' (perm.)' : ''}
          </button>
          {canEditOperational ? (
            <button
              type="button"
              onClick={() => handleRemoveMark('lesion', item.id)}
              aria-label={`Remover lesão ${item.name}`}
              className="no-hit inline-flex h-6 w-6 items-center justify-center bg-transparent p-0 text-inherit hover:opacity-70"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </span>
      ))}

      {/* Traumas ativos: etiqueta só com borda */}
      {sheet.traumas.map((item) => (
        <span key={item.id} className="z-tag z-tag--outline inline-flex items-center gap-1.5 text-[15px]">
          <button
            type="button"
            onClick={() => onOpenOp2Modal('trauma')}
            title={item.effect || item.name}
            className="bg-transparent p-0 text-inherit"
          >
            {item.name}
          </button>
          {canEditOperational ? (
            <button
              type="button"
              onClick={() => handleRemoveMark('trauma', item.id)}
              aria-label={`Remover trauma ${item.name}`}
              className="no-hit inline-flex h-6 w-6 items-center justify-center bg-transparent p-0 text-inherit hover:opacity-70"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </span>
      ))}

      {[...sheet.conditions, ...sheet.lesions, ...sheet.traumas].map((mark) =>
        mark.effect ? (
          <p key={mark.id} className="hidden w-full break-words text-[14px] text-z-ink2 md:block">
            <span className="font-anton text-z-paper">{mark.name}</span> · {mark.effect}
          </p>
        ) : null
      )}

      {/* Ações no fim da fileira */}
      <div
        role="group"
        aria-label="Ações de pavor, lesões, traumas e condições"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          disabled={!canEditOperational}
          onClick={onCycleDread}
          title={
            canEditOperational
              ? 'Alternar Dado de Pavor (desligado → d6 → d8 → d10 → d12)'
              : 'Dado de Pavor atual'
          }
          className={`z-btn ctl-sm tabular-nums ${sheet.dreadDie ? 'is-active' : ''}`}
        >
          {sheet.dreadDie ? `Pavor: ${sheet.dreadDie}` : '+ Pavor'}
        </button>

        <button
          type="button"
          onClick={() => onOpenOp2Modal('lesion')}
          className="z-btn ctl-sm tabular-nums"
        >
          + Lesão{sheet.lesions.length > 0 ? ` (${sheet.lesions.length})` : ''}
        </button>

        <button
          type="button"
          onClick={() => onOpenOp2Modal('trauma')}
          className="z-btn ctl-sm tabular-nums"
        >
          + Trauma{sheet.traumas.length > 0 ? ` (${sheet.traumas.length})` : ''}
        </button>

        {sheet.conditions.length > 0 || canEditOperational ? (
          <button
            type="button"
            onClick={() => onOpenOp2Modal('condition')}
            className="z-btn ctl-sm tabular-nums"
          >
            + Condição{sheet.conditions.length > 0 ? ` (${sheet.conditions.length})` : ''}
          </button>
        ) : null}
      </div>
    </section>
  );
};
