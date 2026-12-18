import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ESSENTIAL_CONDITIONS } from '../../lib/op2-rules';
import { normalizeSearchText } from '../../lib/text';
import type { CharacterSheet, PlayerSheetPatch } from '../../types';
import { restoreAt, useUndoToast } from '../../components/UndoToast';

function resolveConditionRule(name: string, effect?: string): string {
  if (effect?.trim()) return effect.trim();
  const norm = normalizeSearchText(name);
  const found = ESSENTIAL_CONDITIONS.find((c) => normalizeSearchText(c.name) === norm);
  return found?.effect ?? 'Sem efeito detalhado registrado nesta marca.';
}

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
  const [inspectedMark, setInspectedMark] = useState<{
    kind: 'condition' | 'lesion' | 'trauma';
    id: string;
    name: string;
    effect: string;
    permanent?: boolean;
  } | null>(null);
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
      {sheet.conditions.map((item) => {
        const active = inspectedMark?.id === item.id;
        return (
          <span key={item.id} className="z-tag inline-flex items-center gap-1.5 text-[15px]">
            <button
              type="button"
              aria-expanded={active}
              onClick={() =>
                setInspectedMark(
                  active
                    ? null
                    : {
                        kind: 'condition',
                        id: item.id,
                        name: item.name,
                        effect: resolveConditionRule(item.name, item.effect),
                      }
                )
              }
              title={item.effect || item.name}
              className="bg-transparent p-0 text-inherit underline-offset-2 hover:underline"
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
        );
      })}

      {/* Lesões ativas: etiqueta branca */}
      {sheet.lesions.map((item) => {
        const active = inspectedMark?.id === item.id;
        return (
          <span key={item.id} className="z-tag z-tag--paper inline-flex items-center gap-1.5 text-[15px]">
            <button
              type="button"
              aria-expanded={active}
              onClick={() =>
                setInspectedMark(
                  active
                    ? null
                    : {
                        kind: 'lesion',
                        id: item.id,
                        name: item.name,
                        effect: resolveConditionRule(item.name, item.effect),
                        permanent: item.permanent,
                      }
                )
              }
              title={item.effect || item.name}
              className="bg-transparent p-0 text-inherit underline-offset-2 hover:underline"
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
        );
      })}

      {/* Traumas ativos: etiqueta só com borda */}
      {sheet.traumas.map((item) => {
        const active = inspectedMark?.id === item.id;
        return (
          <span key={item.id} className="z-tag z-tag--outline inline-flex items-center gap-1.5 text-[15px]">
            <button
              type="button"
              aria-expanded={active}
              onClick={() =>
                setInspectedMark(
                  active
                    ? null
                    : {
                        kind: 'trauma',
                        id: item.id,
                        name: item.name,
                        effect: resolveConditionRule(item.name, item.effect),
                      }
                )
              }
              title={item.effect || item.name}
              className="bg-transparent p-0 text-inherit underline-offset-2 hover:underline"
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
        );
      })}

      {inspectedMark ? (
        <div
          role="region"
          aria-label={`Detalhes de ${inspectedMark.name}`}
          className="w-full border-[2px] border-[var(--main)] bg-surface p-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-anton text-[15px] uppercase text-z-paper">
                {MARK_NOUN[inspectedMark.kind]} · {inspectedMark.name}
                {inspectedMark.permanent ? ' (permanente)' : ''}
              </p>
              <p className="mt-1 font-typewriter text-[14px] leading-snug text-z-ink2">
                {inspectedMark.effect}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const kind = inspectedMark.kind;
                  setInspectedMark(null);
                  onOpenOp2Modal(kind);
                }}
                className="z-btn ctl-sm"
              >
                Gerenciar
              </button>
              <button
                type="button"
                onClick={() => setInspectedMark(null)}
                aria-label="Fechar detalhes da marca"
                className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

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
